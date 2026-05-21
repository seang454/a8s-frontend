"use client";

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
  const repositoryQuery = deferredSearchValue.trim();
  const providerRequestLimit = repositoryQuery.length > 0 ? null : visibleLimit;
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
          console.log(`[DEBUG] Microservice auto-connecting provider ${provider}, redirecting to: ${data.redirectUrl}`);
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
        toast.success("Successfully linked private repositories.", {
          description: "Refreshing your GitHub repository list...",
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

      if (provider === "github" && redirectUrl.includes("github.com/apps/")) {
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

  const handleRefreshProvider = useCallback(() => {
    handleConnectProvider("private");
  }, [handleConnectProvider]);

  const handleDisconnectProvider = useCallback(async () => {
    try {
      const confirmMessage = `Are you sure you want to disconnect ${getRepositoryProviderLabel(provider)}? This will remove your access to these repositories until you connect again.`;
      if (!window.confirm(confirmMessage)) {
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

      toast.success(`Successfully disconnected ${getRepositoryProviderLabel(provider)}.`);
      setSelectedRepositories([]);
      setActiveState(emptyProviderState);
      setVisibleLimit(initialRepositoryLimit);
      setActiveInstallationId(null);
    } catch (err) {
      console.error("Disconnect error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to disconnect provider.");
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
          <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-(--dashboard-accent)">
            Preparing Setup
          </span>
          <span className="text-[16px] text-(--dashboard-muted)">
            Loading your repository selection flow...
          </span>
        </div>
      </section>
    );
  }

  return (
    <section className="grid w-full gap-2.5">
      {isRouting && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/10 backdrop-blur-sm">
          <div className="grid place-items-center gap-4 rounded-2xl p-8">
            <LoaderCircle
              size={40}
              className="animate-spin text-(--dashboard-accent)"
            />
            <span className="text-lg font-semibold text-(--dashboard-text)">
              Preparing your import...
            </span>
          </div>
        </div>
      )}
      <article className="grid w-full gap-4">
        <div className="grid gap-4 border-b border-(--dashboard-border-soft) pb-1.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/project/new"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[18px] border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong) no-underline"
              >
                <ArrowLeft size={16} />
              </Link>

              <div className="grid gap-1">
                <h1 className="m-0 text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.05] tracking-[-0.04em] text-(--dashboard-text)">
                  Import Repositories
                </h1>
                <p className="m-0 text-[14px] leading-6 text-(--dashboard-muted)">
                  Start the microservice workspace with either one mono repo or
                  a selected set of repos.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/project/new/import?source=local"
                className="inline-flex min-h-8.5 items-center justify-center gap-2 rounded-[18px] border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-text) no-underline"
              >
                Import Zip
              </Link>
              <span className="inline-flex min-h-8.5 w-fit items-center justify-center gap-2 rounded-[18px] border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
                <Sparkles size={14} />
                Step 2 of 4
              </span>
            </div>
          </div>

          <MicroserviceImportModeCards
            importMode={importMode}
            onModeChange={handleModeChange}
          />
        </div>

        <div className="grid gap-3 w-full">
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
            loadMoreSummary={loadMoreSummary}
            pendingImportRepositoryKey={pendingImportRepositoryKey}
            provider={provider}
            selectedRepositoryKeys={selectedRepositoryKeys}
            repositoryLimitStep={repositoryLimitStep}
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
              className="grid gap-3.5"
              style={{
                padding: "20px 18px",
                borderRadius: 24,
                border: "1px solid var(--dashboard-border)",
                background:
                  "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
              }}
            >
              <div className="grid gap-2">
                <span
                  className="inline-flex h-10.5 w-10.5 items-center justify-center"
                  style={{
                    borderRadius: 18,
                    border: "1px solid var(--dashboard-border)",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <Link2 size={18} />
                </span>

                <div className="grid gap-1.25">
                  <strong className="text-[16px] font-semibold text-(--dashboard-text)">
                    Connect {getRepositoryProviderLabel(provider)}
                  </strong>
                  <span className="text-[14px] leading-6 text-(--dashboard-muted)">
                    {activeState.message ||
                      `Connect ${getRepositoryProviderLabel(provider)} first, then we’ll load repositories here automatically.`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleConnectProvider("private");
                }}
                disabled={isProviderConnecting}
                className="inline-flex min-h-10.5 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-80"
                style={{
                  border: "none",
                  backgroundImage:
                    "linear-gradient(135deg, var(--primary), var(--secondary))",
                  boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                }}
              >
                Connect {getRepositoryProviderLabel(provider)}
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
          >
            {loadMoreSummary && canLoadMoreRepositories && (
              <button
                type="button"
                disabled={isLoadingMoreRepositories}
                onClick={() => {
                  setIsLoadingMoreRepositories(true);
                  startTransition(() => {
                    setVisibleLimit((current) => current + repositoryLimitStep);
                  });
                }}
                className="min-h-10.5 inline-flex items-center justify-center gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-6 text-sm font-bold text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) transition-all active:scale-95 disabled:opacity-50"
              >
                {isLoadingMoreRepositories ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  "Show more repositories"
                )}
              </button>
            )}
          </MicroserviceRepositorySelectionSummary>
        </div>
      </article>
    </section>
  );
}
