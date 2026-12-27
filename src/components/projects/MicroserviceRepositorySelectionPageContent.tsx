"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Link2, LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import useSWR from "swr";
// ... (rest of imports)
import { getRepositoryProviderLabel } from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  emptyProjectCanvasDraftStorage,
  loadProjectCanvasDraftStorage,
  saveProjectCanvasDraftStorage,
} from "@/lib/project-canvas-storage";
import {
  fetchRepositoryProviderPreference,
  persistRepositoryProviderPreference,
  readStoredRepositoryProviderPreference,
} from "@/lib/repository-provider-preference";
import { openGitProviderOAuthPopup } from "@/lib/git-provider-oauth-popup";
import { selectProjectCanvasState } from "@/store/selectors/project-canvas-selectors";
import { setProjectSetupRepository } from "@/store/slices/project-setup-slice";
import {
  setProjectCanvasDraft,
  setProjectCanvasRepositoryPlan,
} from "@/store/slices/project-canvas-slice";
import {
  setRepoImportSelectedRepository,
  type ProviderKey,
} from "@/store/slices/repo-import-slice";
import type {
  CanvasImportMode,
  CanvasSelectedRepository,
} from "@/types/project-canvas";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";
import { MicroserviceImportModeCards } from "@/components/projects/microservice-repository-selection/MicroserviceImportModeCards";
import { RepositoryBrowser } from "@/components/projects/repository-selection/RepositoryBrowser";
import { MicroserviceRepositorySelectionSummary } from "@/components/projects/microservice-repository-selection/MicroserviceRepositorySelectionSummary";
import { MicroserviceRepositoryToolbar } from "@/components/projects/microservice-repository-selection/MicroserviceRepositoryToolbar";
import {
  buildLoadMoreSummary,
  buildRepositoryCountLabel,
  deriveInitialImportMode,
  emptyProviderState,
  extractErrorMessage,
  initialRepositoryLimit,
  repositoryKey,
  repositoryLimitStep,
  toCanvasSelectedRepository,
  type ActiveProviderState,
} from "@/components/projects/microservice-repository-selection/selection-helpers";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

function isProviderKey(value: string | null | undefined): value is ProviderKey {
  return value === "github" || value === "gitlab";
}

async function loadProviderState(
  provider: ProviderKey,
  options: {
    force?: boolean;
    installationId?: string | null;
    limit: number | null;
    query: string;
  },
): Promise<ActiveProviderState> {
  const params = new URLSearchParams();
  if (options.limit !== null) {
    params.set("limit", String(options.limit));
  }

  if (options.query.trim().length > 0) {
    params.set("query", options.query.trim());
  }

  if (provider === "github" && options.installationId) {
    params.set("installation_id", options.installationId);
  }

  if (options.force) {
    params.set("refresh", "true");
  }

  params.set("_t", String(Date.now()));

  const response = await fetch(
    `/api/git-integrations/${provider}?${params.toString()}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );
  const payload = (await response
    .json()
    .catch(() => null)) as RepositoryImportRouteResponse | null;

  if (response.ok && payload && Array.isArray(payload.repositories)) {
    return {
      hasMore: Boolean(payload.hasMore),
      message: payload.message || null,
      redirectUrl: payload.redirectUrl || null,
      repositories: payload.repositories,
      status: payload.status,
      totalCount:
        typeof payload.totalCount === "number"
          ? payload.totalCount
          : payload.repositories.length,
      accessLevel: payload.accessLevel === "private" ? "private" : "public",
      privateAccessAvailable: Boolean(payload.privateAccessAvailable),
    };
  }

  return {
    ...emptyProviderState,
    message: extractErrorMessage(
      payload,
      `Could not load ${getRepositoryProviderLabel(provider)} repositories right now.`,
    ),
    status: "error",
  };
}

export function MicroserviceRepositorySelectionPageContent() {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [isRouting, startRoutingTransition] = useTransition();
  const canvasState = useAppSelector(selectProjectCanvasState);
  const [hydrated, setHydrated] = useState(false);
  const [provider, setProvider] = useState<ProviderKey>("github");
  const [hasResolvedPreferredProvider, setHasResolvedPreferredProvider] =
    useState(false);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] =
    useState<ProviderKey | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(initialRepositoryLimit);
  const [isLoadingMoreRepositories, setIsLoadingMoreRepositories] =
    useState(false);
  const [activeState, setActiveState] =
    useState<ActiveProviderState>(emptyProviderState);
  const [importMode, setImportMode] = useState<CanvasImportMode>("mono-repo");
  const [pendingImportRepositoryKey, setPendingImportRepositoryKey] = useState<
    string | null
  >(null);
  const [selectedRepositories, setSelectedRepositories] = useState<
    CanvasSelectedRepository[]
  >([]);
  const [persistedDraft, setPersistedDraft] = useState(
    emptyProjectCanvasDraftStorage,
  );
  const providerMenuRef = useRef<HTMLLabelElement | null>(null);
  const hasInitializedStateRef = useRef(false);
  const deferredSearchValue = useDeferredValue(searchValue);
  const [activeInstallationId, setActiveInstallationId] = useState<string | null>(
    searchParams.get("installation_id")
  );

  useEffect(() => {
    const urlInstallationId = searchParams.get("installation_id");
    if (urlInstallationId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveInstallationId(urlInstallationId);
    }
  }, [searchParams]);

  const installationIdFromUrl = provider === "github" ? activeInstallationId : null;
  const providerSyncedFromUrl = searchParams.get("provider_synced") === "true";
  const forceRefreshFromUrl = searchParams.get("refresh") === "true";
  const repositoryQuery = "";
  const providerRequestLimit = null;
  const repositorySWRKey = hasResolvedPreferredProvider
    ? [
      "microservice-repositories",
      provider,
      providerRequestLimit,
      repositoryQuery,
      provider === "github" ? installationIdFromUrl : null,
      providerSyncedFromUrl || forceRefreshFromUrl,
    ] as const
    : null;
  const {
    mutate: mutateProviderState,
  } = useSWR(
    repositorySWRKey,
    ([, currentProvider, currentLimit, currentQuery, currentInstallationId, forceRefresh]) =>
      loadProviderState(currentProvider, {
        force: forceRefresh || Boolean(currentInstallationId),
        installationId: currentInstallationId,
        limit: currentLimit,
        query: currentQuery,
      }),
    {
      dedupingInterval: 0,
      keepPreviousData: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      refreshInterval: (latestState) => {
        const status = latestState?.status ?? activeState.status;

        return (
          status === "loading" ||
          status === "connecting" ||
          status === "auto-connect"
        ) && repositoryQuery.length === 0
          ? 1500
          : 0;
      },
      onSuccess: (data) => {
        setActiveState(data);
        setIsLoadingMoreRepositories(false);
        if (data.status === "auto-connect" && data.redirectUrl) {
          if (provider === "gitlab" && openGitProviderOAuthPopup(data.redirectUrl)) {
            return;
          }
          window.location.assign(data.redirectUrl);
        }
      },
      onError: () => {
        setActiveState({
          ...emptyProviderState,
          message: `Could not reach ${getRepositoryProviderLabel(provider)} right now.`,
          status: "error",
        });
        setIsLoadingMoreRepositories(false);
      },
      onLoadingSlow: () => {
        setActiveState((current) => ({
          ...current,
          status: "loading",
          message: null,
        }));
      },
    },
  );

  useEffect(() => {
    if (hasInitializedStateRef.current) {
      return;
    }

    const nextDraft = loadProjectCanvasDraftStorage();
    const stateRepositories = canvasState.repositories;
    const nextRepositories =
      stateRepositories.length > 0 ? stateRepositories : nextDraft.repositories;

    hasInitializedStateRef.current = true;
    startTransition(() => {
      setPersistedDraft(nextDraft);
      setSelectedRepositories(nextRepositories);
      setImportMode(
        deriveInitialImportMode(nextRepositories, nextDraft.importMode),
      );
      setHydrated(true);
    });
  }, [canvasState.repositories]);

  useEffect(() => {
    let cancelled = false;

    async function resolvePreferredProvider() {
      const queryProvider = searchParams.get("provider");
      const sessionPreference = await fetchRepositoryProviderPreference().catch(
        () => null,
      );

      if (cancelled) {
        return;
      }

      const nextProvider =
        (isProviderKey(queryProvider) ? queryProvider : null) ??
        sessionPreference?.preferredProvider ??
        readStoredRepositoryProviderPreference() ??
        "github";

      if (isProviderKey(nextProvider)) {
        persistRepositoryProviderPreference(nextProvider);
      }

      startTransition(() => {
        setProvider(nextProvider);
        setHasResolvedPreferredProvider(true);
      });
    }

    void resolvePreferredProvider();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  useEffect(() => {
    if (!providerMenuOpen) {
      return undefined;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (!providerMenuRef.current?.contains(event.target as Node)) {
        setProviderMenuOpen(false);
        setHoveredProviderOption(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [providerMenuOpen]);

  useEffect(() => {
    router.prefetch("/project/new/import");
  }, [router]);

  useEffect(() => {
    if (!hasResolvedPreferredProvider) {
      return;
    }

    const providerSynced = searchParams.get("provider_synced") === "true";
    const forceRefresh = searchParams.get("refresh") === "true";
    const queryProvider = searchParams.get("provider");

    if (!providerSynced && !forceRefresh) {
      return;
    }

    let cancelled = false;
    const providerToRefresh = isProviderKey(queryProvider)
      ? queryProvider
      : provider;

    async function refreshProviderAfterSync() {
      persistRepositoryProviderPreference(providerToRefresh);
      setProvider(providerToRefresh);
      setSearchValue("");
      setVisibleLimit(initialRepositoryLimit);
      setActiveState((current) => ({
        ...current,
        status: "loading",
        message: `Refreshing ${getRepositoryProviderLabel(providerToRefresh)} repositories.`,
      }));

      const nextSearchParams = new URLSearchParams(searchParams.toString());
      nextSearchParams.delete("provider_synced");
      nextSearchParams.delete("refresh");
      nextSearchParams.delete("error");
      nextSearchParams.delete("message");
      nextSearchParams.set("provider", providerToRefresh);

      const nextUrl = nextSearchParams.toString()
        ? `${pathname}?${nextSearchParams.toString()}`
        : pathname;
      router.replace(nextUrl, { scroll: false });

      const nextState = await loadProviderState(providerToRefresh, {
        force: true,
        installationId:
          providerToRefresh === "github"
            ? activeInstallationId
            : null,
        limit: initialRepositoryLimit,
        query: "",
      });

      if (cancelled) {
        return;
      }

      setActiveState(nextState);
      void mutateProviderState(nextState, {
        revalidate: false,
      });
    }

    void refreshProviderAfterSync();

    return () => {
      cancelled = true;
    };
  }, [
    hasResolvedPreferredProvider,
    pathname,
    provider,
    router,
    searchParams,
    mutateProviderState,
    activeInstallationId,
  ]);

  useEffect(() => {
    if (!hasResolvedPreferredProvider) {
      return;
    }

    const installationId = searchParams.get("installation_id");
    const setupAction = searchParams.get("setup_action");

    if (!installationId) {
      return;
    }

    let cancelled = false;
    const providerToRefresh: ProviderKey = "github";

    async function refreshAfterGithubInstall() {
      if (setupAction === "install" || setupAction === "update") {
        toast.success(translateNow("Connected repository successfully."), {
          description: translateNow("Refreshing your GitHub repository list..."),
        });
      }

      persistRepositoryProviderPreference(providerToRefresh);
      setProvider(providerToRefresh);
      setSearchValue("");
      setVisibleLimit(initialRepositoryLimit);
      setActiveState((current) => ({
        ...current,
        status: "loading",
        message: "Refreshing GitHub repositories.",
      }));

      const nextSearchParams = new URLSearchParams(searchParams.toString());
      nextSearchParams.delete("installation_id");
      nextSearchParams.delete("setup_action");
      nextSearchParams.set("provider", providerToRefresh);

      const nextUrl = nextSearchParams.toString()
        ? `${pathname}?${nextSearchParams.toString()}`
        : pathname;
      router.replace(nextUrl, { scroll: false });

      const nextState = await loadProviderState(providerToRefresh, {
        force: true,
        installationId,
        limit: initialRepositoryLimit,
        query: "",
      });

      if (cancelled) {
        return;
      }

      setActiveState(nextState);
      void mutateProviderState(nextState, {
        revalidate: false,
      });
    }

    void refreshAfterGithubInstall();

    return () => {
      cancelled = true;
    };
  }, [
    hasResolvedPreferredProvider,
    pathname,
    router,
    searchParams,
    mutateProviderState,
  ]);

  const handleConnectProvider = useCallback(async (
    accessLevel: "public" | "private" = "public",
  ) => {
    persistRepositoryProviderPreference(provider);
    setActiveState((current) => ({
      ...current,
      message: null,
      status: "connecting",
    }));

    try {
      const returnSearchParams = new URLSearchParams(searchParams.toString());
      returnSearchParams.set("architecture", "microservice");
      returnSearchParams.set("provider", provider);
      const redirectTo = returnSearchParams.toString()
        ? `${pathname}?${returnSearchParams.toString()}`
        : pathname;

      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accessLevel,
          popup: provider === "gitlab",
          redirectTo,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        message?: string;
        url?: string;
      } | null;

      if (!response.ok) {
        setActiveState((current) => ({
          ...current,
          message: extractErrorMessage(
            payload,
            `Failed to connect ${getRepositoryProviderLabel(provider)}.`,
          ),
          status: "error",
        }));
        return;
      }

      const redirectUrl =
        payload?.url && typeof payload.url === "string"
          ? payload.url.trim()
          : "";

      if (!redirectUrl) {
        setActiveState((current) => ({
          ...current,
          message: `A ${getRepositoryProviderLabel(provider)} redirect URL was not returned.`,
          status: "error",
        }));
        return;
      }

      if (provider === "github") {
        window.sessionStorage.setItem("a8s:github-app-return-url", redirectTo);
      }

      if (provider === "gitlab" && openGitProviderOAuthPopup(redirectUrl)) {
        return;
      }
      window.location.assign(redirectUrl);
    } catch {
      setActiveState((current) => ({
        ...current,
        message: `Could not connect ${getRepositoryProviderLabel(provider)} right now.`,
        status: "error",
      }));
    }
  }, [pathname, provider, searchParams]);

  const [isSyncingRepositories, setIsSyncingRepositories] = useState(false);

  const handleRefreshProvider = useCallback(() => {
    handleConnectProvider("private");
  }, [handleConnectProvider]);

  const handleSyncRepositories = useCallback(async () => {
    if (isSyncingRepositories) return;
    setIsSyncingRepositories(true);
    try {
      const nextState = await loadProviderState(provider, {
        force: true,
        installationId: provider === "github" ? activeInstallationId : null,
        limit: null,
        query: "",
      });
      setActiveState(nextState);
      void mutateProviderState(nextState, { revalidate: false });
      if (nextState.status === "ready") {
        toast.success(
          translateNow("Synced {0} {1} repositories.", [nextState.repositories.length, getRepositoryProviderLabel(provider)]),
        );
      }
    } catch {
      toast.error(translateNow("Failed to refresh {0} repositories.", [getRepositoryProviderLabel(provider)]));
    } finally {
      setIsSyncingRepositories(false);
    }
  }, [activeInstallationId, isSyncingRepositories, mutateProviderState, provider]);

  const handleDisconnectProvider = useCallback(async () => {
    try {
      const confirmMessage = `Are you sure you want to disconnect ${getRepositoryProviderLabel(provider)}? This will remove your access to these repositories until you connect again.`;
      if (!window.confirm(translateNow(confirmMessage))) {
        return;
      }

      setActiveState((current) => ({ ...current, status: "loading" }));
      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.message || `Failed to disconnect ${getRepositoryProviderLabel(provider)}.`);
      }

      toast.success(translateNow("Successfully disconnected {0}.", [getRepositoryProviderLabel(provider)]));
      setSelectedRepositories([]);
      setActiveState(emptyProviderState);
      setVisibleLimit(initialRepositoryLimit);
      setActiveInstallationId(null);
    } catch (err) {
      console.error("Disconnect error:", err);
      toast.error(err instanceof Error ? err.message : translateNow("Failed to disconnect provider."));
      setActiveState((current) => ({ ...current, status: "ready" }));
    }
  }, [provider, setActiveInstallationId]);

  const selectedRepositoryKeys = useMemo(
    () =>
      new Set(
        selectedRepositories.map((repository) => repositoryKey(repository)),
      ),
    [selectedRepositories],
  );
  const activeRepositories = activeState.repositories;
  const visibleRepositoryCount = activeRepositories.length;
  const canLoadMoreRepositories =
    activeState.status === "ready" &&
    activeState.totalCount > visibleRepositoryCount;
  const repositoryCountLabel = useMemo(() => {
    return buildRepositoryCountLabel({
      provider,
      visibleRepositoryCount,
      totalCount: activeState.totalCount,
      status: activeState.status,
      canLoadMoreRepositories,
      searchValue: deferredSearchValue,
    });
  }, [
    activeState.status,
    activeState.totalCount,
    canLoadMoreRepositories,
    deferredSearchValue,
    provider,
    visibleRepositoryCount,
  ]);
  const loadMoreSummary = useMemo(() => {
    return buildLoadMoreSummary({
      visibleRepositoryCount,
      totalCount: activeState.totalCount,
      canLoadMoreRepositories,
      searchValue: deferredSearchValue,
    });
  }, [
    activeState.totalCount,
    canLoadMoreRepositories,
    deferredSearchValue,
    visibleRepositoryCount,
  ]);
  const localDraftServices =
    canvasState.services.length > 0
      ? canvasState.services
      : persistedDraft.services;
  const localDraftSourceUrl = (
    canvasState.repoUrl ||
    persistedDraft.repoUrl ||
    ""
  ).trim();
  const localSourceDraft = useMemo(() => {
    if (selectedRepositories.length > 0) {
      return null;
    }

    const hasUploadedSource =
      /^local:\/\//i.test(localDraftSourceUrl) ||
      localDraftServices.some((service) => {
        const provider = (service.repoProvider || "").trim().toLowerCase();
        const repoUrl = (service.repoUrl || "").trim().toLowerCase();
        return (
          provider === "upload" ||
          provider === "local" ||
          repoUrl.startsWith("local://")
        );
      });

    if (!hasUploadedSource) {
      return null;
    }

    return {
      detectedServices: localDraftServices.length,
      sourceLabel:
        (canvasState.repoFullName || persistedDraft.repoFullName || "").trim() ||
        "Uploaded zip",
    };
  }, [
    canvasState.repoFullName,
    localDraftServices,
    localDraftSourceUrl,
    persistedDraft.repoFullName,
    selectedRepositories.length,
  ]);
  const canContinue =
    selectedRepositories.length > 0 || Boolean(localSourceDraft);
  const isProviderConnecting =
    activeState.status === "connecting" || activeState.status === "auto-connect";
  const statusMessage = useMemo(() => {
    if (activeState.status === "loading") {
      return `Checking your ${getRepositoryProviderLabel(provider)} connection.`;
    }

    if (activeState.status === "connecting") {
      return `Connecting ${getRepositoryProviderLabel(provider)}...`;
    }

    if (activeState.status === "ready") {
      return repositoryCountLabel;
    }

    return (
      activeState.message ||
      `Pick a ${getRepositoryProviderLabel(provider)} repository to continue.`
    );
  }, [activeState.message, activeState.status, provider, repositoryCountLabel]);

  const persistRepositoryPlan = useCallback(
    (
      nextMode: CanvasImportMode,
      nextRepositories: CanvasSelectedRepository[],
      options?: { resetScan?: boolean },
    ) => {
      const resetScan = options?.resetScan ?? true;
      const plannedRepositories =
        nextMode === "mono-repo"
          ? nextRepositories.slice(0, 1)
          : nextRepositories;
      const leadRepository = plannedRepositories[0] ?? null;
      const nextBranch =
        leadRepository?.defaultBranch ||
        canvasState.branch ||
        persistedDraft.branch ||
        "main";
      const nextProjectName =
        canvasState.projectName || persistedDraft.projectName;
      const nextUserId = canvasState.userId || persistedDraft.userId;
      const nextDraft = {
        branch: nextBranch,
        importMode: nextMode,
        projectName: nextProjectName,
        repoFullName: leadRepository?.fullName || "",
        repoUrl: leadRepository?.htmlUrl || "",
        repositories: plannedRepositories,
        scannedAt: resetScan
          ? null
          : (canvasState.scannedAt ?? persistedDraft.scannedAt),
        services: resetScan
          ? []
          : canvasState.services.length > 0
            ? canvasState.services
            : persistedDraft.services,
        userId: nextUserId,
      };

      if (resetScan) {
        dispatch(
          setProjectCanvasRepositoryPlan({
            importMode: nextMode,
            repositories: plannedRepositories,
          }),
        );
      }

      dispatch(
        setProjectCanvasDraft({
          branch: nextBranch,
          importMode: nextMode,
          projectName: nextProjectName,
          repoFullName: leadRepository?.fullName || "",
          repoUrl: leadRepository?.htmlUrl || "",
          repositories: plannedRepositories,
          userId: nextUserId,
        }),
      );
      dispatch(setProjectSetupRepository(leadRepository?.htmlUrl || ""));
      dispatch(setRepoImportSelectedRepository(null));
      saveProjectCanvasDraftStorage(nextDraft);
      setPersistedDraft(nextDraft);

      return plannedRepositories;
    },
    [
      canvasState.branch,
      canvasState.projectName,
      canvasState.scannedAt,
      canvasState.services,
      canvasState.userId,
      dispatch,
      persistedDraft,
    ],
  );

  const applySelectionPlan = useCallback(
    (
      nextMode: CanvasImportMode,
      nextRepositories: CanvasSelectedRepository[],
      options?: { resetScan?: boolean },
    ) => {
      const normalizedRepositories = persistRepositoryPlan(
        nextMode,
        nextRepositories,
        options,
      );

      setImportMode(nextMode);
      setSelectedRepositories(normalizedRepositories);
    },
    [persistRepositoryPlan],
  );

  const handleModeChange = (nextMode: CanvasImportMode) => {
    const nextRepositories =
      nextMode === "mono-repo"
        ? selectedRepositories.slice(0, 1)
        : selectedRepositories;

    applySelectionPlan(nextMode, nextRepositories);
  };

  const handleProviderChange = (nextProvider: ProviderKey) => {
    if (nextProvider === provider) {
      return;
    }

    persistRepositoryProviderPreference(nextProvider);
    setPendingImportRepositoryKey(null);
    setProvider(nextProvider);
    setSearchValue("");
    setVisibleLimit(initialRepositoryLimit);
    setActiveState(emptyProviderState);
    dispatch(setRepoImportSelectedRepository(null));
  };

  const handleRepositoryAction = (
    repository: ActiveProviderState["repositories"][number],
  ) => {
    const nextRepository = toCanvasSelectedRepository(repository);
    const key = repositoryKey(nextRepository);
    const exists = selectedRepositories.some(
      (entry) => repositoryKey(entry) === key,
    );

    if (importMode === "mono-repo") {
      const nextSelections = exists ? [] : [nextRepository];
      setPendingImportRepositoryKey(null);
      applySelectionPlan("mono-repo", nextSelections);
      return;
    }

    setPendingImportRepositoryKey(null);
    const nextSelections = exists
      ? selectedRepositories.filter((entry) => repositoryKey(entry) !== key)
      : [...selectedRepositories, nextRepository];
    applySelectionPlan(importMode, nextSelections);
  };

  const handleRemoveRepository = (repository: CanvasSelectedRepository) => {
    const nextSelections =
      importMode === "mono-repo"
        ? []
        : selectedRepositories.filter(
            (entry) => repositoryKey(entry) !== repositoryKey(repository),
          );

    applySelectionPlan(importMode, nextSelections);
  };

  const handleClearSelection = () => {
    applySelectionPlan(importMode, []);
  };

  const handleContinue = () => {
    if (!canContinue) {
      return;
    }

    if (localSourceDraft) {
      startRoutingTransition(() => {
        router.push("/project/new/import?source=local");
      });
      return;
    }

    persistRepositoryPlan(importMode, selectedRepositories, {
      resetScan: false,
    });
    startRoutingTransition(() => {
      router.push("/project/new/import");
    });
  };

  if (!hydrated) {
    return (
      <section className="grid min-h-[calc(100vh-220px)] w-full place-items-center">
        <div className="grid gap-3 text-center">
          <span className="text-sm font-semibold text-(--dashboard-accent)">
            {t("Preparing Setup")}
          </span>
          <span className="text-sm text-(--dashboard-muted)">
            {t("Loading your repository selection flow...")}
          </span>
        </div>
      </section>
    );
  }

  return (
    <section className="grid w-full gap-2.5">
      {isRouting && (
        <ViewportPortal>
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/35">
          <div className="a8s-glass-panel grid place-items-center gap-4 rounded-2xl p-8">
            <LoaderCircle
              size={40}
              className="animate-spin text-(--dashboard-accent)"
            />
            <span className="text-lg font-semibold text-(--dashboard-text)">
              {t("Preparing your import...")}
            </span>
          </div>
        </div>
        </ViewportPortal>
      )}
      <article className="grid w-full gap-5">
        <div className="a8s-glass-card rounded-2xl p-6 grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/project/new"
                className="a8s-btn-glass h-9 w-9 no-underline rounded-full"
              >
                <ArrowLeft size={16} />
              </Link>

              <div className="grid gap-1">
                <h1
                  className="type-title m-0 text-content"
                  style={{
                    fontSize: "var(--type-size-title)",
                    lineHeight: 1.18,
                    letterSpacing: "-0.025em",
                  }}
                >
                  {t("Import Repositories")}
                </h1>
                <p className="m-0 mt-1 text-[13px] text-muted">
                  {t("Start the microservice workspace with either one mono repo or a selected set of repos.")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/project/new/import?source=local"
                className="a8s-btn-glass h-9 px-4 text-xs font-semibold no-underline"
              >
                {t("Import Zip")}
              </Link>
              <span className="a8s-glass-elevated inline-flex h-9 w-fit items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-primary">
                <Sparkles size={13} />
                {t("Step 2 of 4")}
              </span>
            </div>
          </div>

          <MicroserviceImportModeCards
            importMode={importMode}
            onModeChange={handleModeChange}
          />
        </div>

        <div className="a8s-glass-card rounded-2xl p-5 grid gap-4 w-full">
          <MicroserviceRepositoryToolbar
            importMode={importMode}
            provider={provider}
            providerMenuOpen={providerMenuOpen}
            hoveredProviderOption={hoveredProviderOption}
            providerMenuRef={providerMenuRef}
            searchValue={searchValue}
            selectedCount={selectedRepositories.length}
            statusMessage={statusMessage}
            onHoverProviderOption={setHoveredProviderOption}
            onProviderChange={(nextProvider) => {
              setProviderMenuOpen(false);
              setHoveredProviderOption(null);
              handleProviderChange(nextProvider);
            }}
            onSearchChange={(nextValue) => {
              setSearchValue(nextValue);
              startTransition(() => {
                setVisibleLimit(initialRepositoryLimit);
              });
            }}
            onToggleProviderMenu={() =>
              setProviderMenuOpen((current) => !current)
            }
          />

          <RepositoryBrowser
            activeState={activeState}
            canLoadMoreRepositories={canLoadMoreRepositories}
            deferredSearchValue={deferredSearchValue}
            isLoadingMoreRepositories={isLoadingMoreRepositories}
            isSearching={deferredSearchValue.length > 0 && activeState.status === "loading"}
            listClassName="max-h-[380px] overflow-y-auto pr-1.5"
            loadMoreSummary={loadMoreSummary}
            pendingImportRepositoryKey={pendingImportRepositoryKey}
            provider={provider}
            selectedRepositoryKeys={selectedRepositoryKeys}
            repositoryLimitStep={repositoryLimitStep}
            isSyncingRepositories={isSyncingRepositories}
            onSyncRepositories={handleSyncRepositories}
            onRefresh={handleRefreshProvider}
            onDisconnect={handleDisconnectProvider}
            onConnectProvider={handleConnectProvider}
            onLoadMore={() => {
              setIsLoadingMoreRepositories(true);
              startTransition(() => {
                setVisibleLimit((current) => current + repositoryLimitStep);
              });
            }}
            onRepositoryAction={handleRepositoryAction}
            hideFooterActions={true}
            importModeLabel={
              importMode === "mono-repo"
                ? { added: "Imported", add: "Import" }
                : { added: "Added", add: "Add" }
            }
          />

          {activeState.status === "connect-required" && (
            <div
              className="a8s-glass-card grid gap-3.5 rounded-2xl"
              style={{
                padding: "20px 18px",
              }}
            >
              <div className="grid gap-2">
                <span
                  className="a8s-glass-elevated inline-flex h-10.5 w-10.5 items-center justify-center rounded-xl"
                  style={{
                    color: "var(--dashboard-accent)",
                  }}
                >
                  <Link2 size={18} />
                </span>

                <div className="grid gap-1.25">
                  <strong className="text-sm font-semibold text-(--dashboard-text)">
                    {t("Connect")}{" "}{t(getRepositoryProviderLabel(provider))}
                  </strong>
                  <span className="text-sm leading-6 text-(--dashboard-muted)">
                    {t(activeState.message) ||
                      t("Connect {0} first, then we’ll load repositories here automatically.", [getRepositoryProviderLabel(provider)])}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleConnectProvider("private");
                }}
                disabled={isProviderConnecting}
                className="a8s-btn-primary min-h-9 px-4 text-[13px] disabled:cursor-wait disabled:opacity-80"
              >
                {t("Connect")}{" "}{t(getRepositoryProviderLabel(provider))}
              </button>
            </div>
          )}
          

          <MicroserviceRepositorySelectionSummary
            canContinue={canContinue}
            importMode={importMode}
            localSourceDraft={localSourceDraft}
            selectedRepositories={selectedRepositories}
            onClearSelection={handleClearSelection}
            onContinue={handleContinue}
            onImportLocal={() => {
              startRoutingTransition(() => {
                router.push("/project/new/import?source=local");
              });
            }}
            onRemoveRepository={handleRemoveRepository}
          />
        </div>
      </article>
    </section>
  );
}
