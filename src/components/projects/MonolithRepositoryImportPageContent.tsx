"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileArchive,
  Link2,
  LoaderCircle,
  Search,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { toast } from "sonner";
import useSWR from "swr";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { isGitProviderNotConfiguredMessage } from "@/lib/git-provider-sync";
import { openGitProviderOAuthPopup } from "@/lib/git-provider-oauth-popup";
import { putMonolithZipFile } from "@/lib/monolith-zip-file-cache";
import { MAX_ZIP_BYTES, ZIP_TOO_LARGE_MESSAGE } from "@/lib/monolith-zip-limits";
import { suggestProjectName } from "@/lib/monolith-deployment";
import { toProjectName } from "@/lib/project-name";
import {
  fetchRepositoryProviderPreference,
  persistRepositoryProviderPreference as persistPreferredProvider,
  readStoredRepositoryProviderPreference as readPreferredProvider,
  repositoryProviderPreferenceStorageKey as providerPreferenceStorageKey,
} from "@/lib/repository-provider-preference";
import {
  selectRepoImportHasResolvedInitialProvider,
  selectRepoImportIsRefreshingProvider,
  selectRepoImportPendingAction,
  selectRepoImportProvider,
  selectRepoImportRequestCache,
  selectRepoImportProviderStates,
  selectRepoImportSearchValue,
  selectRepoImportSelectedRepository,
  selectRepoImportVisibleLimit,
} from "@/store/selectors/repo-import-selectors";
import {
  buildRepoImportRequestCacheKey,
  cacheRepoImportProviderState,
  clearRepoImportProviderCache,
  cloneProviderState,
  cloneProviderStates,
  createLoadingProviderStates,
  incrementRepoImportVisibleLimit,
  normalizeRepoImportQuery,
  pruneRepoImportRequestCache,
  setRepoImportHasResolvedInitialProvider,
  setRepoImportIsRefreshingProvider,
  setRepoImportPendingAction,
  setRepoImportProvider,
  setRepoImportProviderStates,
  setRepoImportSearchValue,
  setRepoImportSelectedRepository,
  setRepoImportVisibleLimit,
  updateRepoImportProviderState,
  type ProviderImportState,
  type ProviderKey,
  type RepoImportRequestCacheEntry,
  type RepositoryListItem,
} from "@/store/slices/repo-import-slice";
import { PublicRepositoryField } from "@/components/projects/repository-selection/PublicRepositoryField";
import { RepositoryBrowser } from "@/components/projects/repository-selection/RepositoryBrowser";
import {
  buildLoadMoreSummary as buildSummary,
} from "@/components/projects/microservice-repository-selection/selection-helpers";
import {
  resetProjectSetupMonolithDeployment,
  setProjectSetupArchitecture,
  setProjectSetupMonolithBranch,
  setProjectSetupMonolithGitSource,
  setProjectSetupMonolithZipSource,
  suggestProjectSetupProjectName,
  setProjectSetupRepository,
} from "@/store/slices/project-setup-slice";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { borderRadius } from "@/styles/border";
import { fontWeights, typography } from "@/styles/typography";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";

import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";
const providers: ProviderKey[] = ["github", "gitlab"];
const initialRepositoryLimit = 500;
const frontendRepoCacheTtlMs = 1000 * 60 * 2;
const inFlightProviderStateLoads = new Map<
  string,
  Promise<ProviderImportState>
>();
const monolithFlowSteps = [
  { number: 1, label: "Import" },
  { number: 2, label: "Configure" },
  { number: 3, label: "Deploy" },
];

function buildProviderStateLoadKey(
  provider: ProviderKey,
  limit: number | null,
  query: string,
  installationId?: string | null,
) {
  const baseKey = buildRepoImportRequestCacheKey(provider, limit, query);
  return installationId ? `${baseKey}:${installationId}` : baseKey;
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  return fallback;
}

async function loadProviderState(
  provider: ProviderKey,
  {
    limit,
    query,
    installationId,
    force = false,
  }: {
    limit: number | null;
    query: string;
    installationId?: string | null;
    force?: boolean;
  },
): Promise<ProviderImportState> {
  const requestKey = buildProviderStateLoadKey(provider, limit, query, installationId);
  const normalizedQuery = normalizeRepoImportQuery(query);
  const existingLoad = inFlightProviderStateLoads.get(requestKey);
  if (existingLoad && !force) {
    return existingLoad;
  }

  let loadPromise: Promise<ProviderImportState> | null = null;
  loadPromise = (async () => {
    try {
      const params = new URLSearchParams();
      if (limit !== null) {
        params.set("limit", String(limit));
      }

      if (query.trim().length > 0) {
        params.set("query", query.trim());
      }

      if (installationId) {
        params.set("installation_id", installationId);
      } else {
      }

      params.set("_t", String(Date.now()));
      const finalUrl = `/api/git-integrations/${provider}?${params.toString()}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(
        finalUrl,
        {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        },
      ).finally(() => clearTimeout(timeoutId));
      const payload = await response.json().catch(() => null);

      if (
        response.ok &&
        payload &&
        typeof payload === "object" &&
        "status" in payload &&
        "repositories" in payload &&
        Array.isArray(payload.repositories)
      ) {
        const normalizedPayload = payload as RepositoryImportRouteResponse;

        return {
          status: normalizedPayload.status,
          repositories: normalizedPayload.repositories,
          message: normalizedPayload.message || null,
          redirectUrl: normalizedPayload.redirectUrl || null,
          totalCount:
            typeof normalizedPayload.totalCount === "number"
              ? normalizedPayload.totalCount
              : normalizedPayload.repositories.length,
          hasMore: Boolean(normalizedPayload.hasMore),
          accessLevel: normalizedPayload.accessLevel === "private" ? "private" : "public",
          privateAccessAvailable: Boolean(normalizedPayload.privateAccessAvailable),
          requestQuery: normalizedQuery,
          requestLimit: limit,
          resolvedAt: Date.now(),
        };
      }

      const message = extractErrorMessage(
        payload,
        `Failed to load ${getRepositoryProviderLabel(provider)} repositories.`,
      );

      return {
        status: "error",
        repositories: [],
        message,
        redirectUrl: null,
        totalCount: 0,
        hasMore: false,
        accessLevel: "public",
        privateAccessAvailable: false,
        requestQuery: normalizedQuery,
        requestLimit: limit,
        resolvedAt: Date.now(),
      };
    } catch {
      return {
        status: "error",
        repositories: [],
        message: `Could not reach ${getRepositoryProviderLabel(provider)} right now.`,
        redirectUrl: null,
        totalCount: 0,
        hasMore: false,
        accessLevel: "public",
        privateAccessAvailable: false,
        requestQuery: normalizedQuery,
        requestLimit: limit,
        resolvedAt: Date.now(),
      };
    } finally {
      if (
        loadPromise &&
        inFlightProviderStateLoads.get(requestKey) === loadPromise
      ) {
        inFlightProviderStateLoads.delete(requestKey);
      }
    }
  })();

  inFlightProviderStateLoads.set(requestKey, loadPromise);
  return loadPromise;
}

function createProviderOrder(preferredProvider: ProviderKey | null) {
  if (!preferredProvider || !providers.includes(preferredProvider)) {
    return providers;
  }

  return [
    preferredProvider,
    ...providers.filter((provider) => provider !== preferredProvider),
  ];
}

function clearProviderImportRedirectCache(provider: ProviderKey) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(
    `${providerPreferenceStorageKey}:monolith-auto-connect:${provider}`,
  );
  window.sessionStorage.removeItem(
    `${providerPreferenceStorageKey}:auto-connect:${provider}`,
  );
}

function resolveVisibleProvider(
  states: Record<ProviderKey, ProviderImportState>,
  fallbackProvider: ProviderKey,
) {
  if (
    states[fallbackProvider].status === "ready" ||
    states[fallbackProvider].status === "auto-connect"
  ) {
    return fallbackProvider;
  }

  const readyProvider = providers.find(
    (candidateProvider) =>
      states[candidateProvider].status === "ready" ||
      states[candidateProvider].status === "auto-connect",
  );
  if (readyProvider) {
    return readyProvider;
  }

  if (states[fallbackProvider].status === "connect-required") {
    return fallbackProvider;
  }

  const connectRequiredProvider = providers.find(
    (candidateProvider) =>
      states[candidateProvider].status === "connect-required",
  );
  if (connectRequiredProvider) {
    return connectRequiredProvider;
  }

  return fallbackProvider;
}

function resolveFreshCachedProviderState(
  cacheEntries: Record<string, RepoImportRequestCacheEntry>,
  provider: ProviderKey,
  {
    limit,
    query,
  }: {
    limit: number | null;
    query: string;
  },
) {
  const cacheKey = buildRepoImportRequestCacheKey(provider, limit, query);
  const cacheEntry = cacheEntries[cacheKey];

  if (!cacheEntry) {
    return null;
  }

  if (Date.now() - cacheEntry.cachedAt > frontendRepoCacheTtlMs) {
    return null;
  }

  return cloneProviderState(cacheEntry.state);
}

function buildSelectionLabel(repository: RepositoryListItem) {
  return repository.fullName || repository.name;
}

function suggestZipSourceName(value: string) {
  return (value.split(/[/?#]/).filter(Boolean).at(-1) || "zip-source")
    .replace(/\.zip$/i, "")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function formatZipFileSize(size: number | null) {
  if (!size || size <= 0) {
    return "ZIP source";
  }

  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function buildProviderCallbackErrorMessage(
  provider: ProviderKey,
  errorCode: string | null,
  errorDescription: string | null,
) {
  const providerLabel = getRepositoryProviderLabel(provider);
  const normalizedCode = errorCode?.trim().toLowerCase() || "";
  const normalizedDescription = errorDescription?.trim();

  if (!normalizedCode) {
    return null;
  }

  switch (normalizedCode) {
    case "unable_to_link_account":
      return `${providerLabel} could not be linked to this app session. Please try connecting ${providerLabel} again.`;
    case "email_doesn't_match":
      return `${providerLabel} returned a different email than the current app session, so the account could not be linked.`;
    case "account_already_linked_to_different_user":
      return `${providerLabel} is already linked to a different app user in this local auth store.`;
    case "email_not_found":
      return `${providerLabel} did not return an email address for this account, so linking could not finish.`;
    case "unable_to_get_user_info":
      return `${providerLabel} authorization succeeded, but we could not load your provider profile to finish linking.`;
    case "invalid_code":
      return `${providerLabel} returned an authorization code that could not be validated. Please try connecting again.`;
    default:
      return normalizedDescription
        ? `${providerLabel} could not be connected: ${normalizedDescription}`
        : `${providerLabel} could not be connected right now.`;
  }
}

const compactFieldStyle = {
  minHeight: 40,
  width: "100%",
  borderRadius: 16,
  border: "1px solid var(--form-input-border)",
  background: "var(--form-input-bg)",
  color: "var(--app-text)",
  outline: "none",
  boxSizing: "border-box" as const,
  ...typography.bodySm,
};

const providerFieldStyle = {
  ...compactFieldStyle,
  minHeight: 42,
  padding: "0 44px 0 56px",
  fontWeight: fontWeights.semibold,
  letterSpacing: "-0.01em",
  cursor: "pointer",
};

const providerMenuStyle = {
  position: "absolute" as const,
  top: "calc(100% + 10px)",
  left: 0,
  right: 0,
  padding: 12,
  borderRadius: 16,
  border: "1px solid var(--glass-panel-border)",
  background: "var(--frost-panel-bg)",
  backdropFilter: "var(--frost-panel-blur)",
  WebkitBackdropFilter: "var(--frost-panel-blur)",
  boxShadow: "var(--glass-panel-shadow)",
  display: "grid",
  gap: 8,
  zIndex: 50,
  boxSizing: "border-box" as const,
  overflow: "hidden",
};

export function MonolithRepositoryImportPageContent() {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const provider = useAppSelector(selectRepoImportProvider);
  const providerStates = useAppSelector(selectRepoImportProviderStates);
  const requestCache = useAppSelector(selectRepoImportRequestCache);
  const hasResolvedInitialProvider = useAppSelector(
    selectRepoImportHasResolvedInitialProvider,
  );
  const isRefreshingProvider = useAppSelector(
    selectRepoImportIsRefreshingProvider,
  );
  const pendingAction = useAppSelector(selectRepoImportPendingAction);
  const searchValue = useAppSelector(selectRepoImportSearchValue);
  const visibleLimit = useAppSelector(selectRepoImportVisibleLimit);
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const selectedRepositoryKeys = useMemo(
    () =>
      new Set(
        selectedRepository
          ? [
              `${selectedRepository.provider}:${selectedRepository.id ?? buildSelectionLabel(selectedRepository)}`,
            ]
          : [],
      ),
    [selectedRepository],
  );
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] = useState<ProviderKey | null>(null);
  const deferredSearchValue = useDeferredValue(searchValue.trim());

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
  const providerMenuRef = useRef<HTMLLabelElement | null>(null);
  const providerStatesRef = useRef(providerStates);
  const requestCacheRef = useRef(requestCache);
  const hasRecoveredAutoConnectAttemptRef = useRef(false);
  const handledProviderSyncRef = useRef<string | null>(null);

  const [pendingRepositoryKey, setPendingRepositoryKey] = useState<string | null>(null);
  const [zipImportOpen, setZipImportOpen] = useState(false);
  const [zipDragActive, setZipDragActive] = useState(false);
  const [zipDraftFile, setZipDraftFile] = useState<File | null>(null);
  const [zipDraftFileName, setZipDraftFileName] = useState<string | null>(null);
  const [zipDraftFileSize, setZipDraftFileSize] = useState<number | null>(null);
  const [zipDraftName, setZipDraftName] = useState("");
  const [selectedZipSource, setSelectedZipSource] = useState<{
    fileId: string | null;
    fileName: string | null;
    fileSize: number | null;
    sourceName: string;
    zipUrl: string;
  } | null>(null);
  const zipFileInputRef = useRef<HTMLInputElement | null>(null);

  useWebSocketNotifications((notification) => {
    if (notification.type === "GITHUB_INSTALLATION_UPDATED" && provider === "github") {
      toast.success(translateNow("GitHub repository access updated!"));
      dispatch(clearRepoImportProviderCache("github"));
      dispatch(setRepoImportIsRefreshingProvider(true));
    }
  });

  const selectedRepositoryLabel = selectedRepository
    ? buildSelectionLabel(selectedRepository)
    : "";
  const selectedRepositoryUrl = selectedRepository
    ? selectedRepository.htmlUrl ||
      buildRepositoryUrl(selectedRepository.provider, selectedRepositoryLabel)
    : "";
  const selectedRepositoryDefaultBranch =
    selectedRepository?.defaultBranch?.trim() || "main";

  useEffect(() => {
    providerStatesRef.current = providerStates;
  }, [providerStates]);

  useEffect(() => {
    requestCacheRef.current = requestCache;
  }, [requestCache]);

  useEffect(() => {
    dispatch(setProjectSetupArchitecture("monolith"));
  }, [dispatch]);

  useEffect(() => {
    router.prefetch("/project/new/setup?architecture=monolith");
  }, [router]);

  useEffect(() => {
    dispatch(
      pruneRepoImportRequestCache({
        maxAgeMs: frontendRepoCacheTtlMs,
      }),
    );
  }, [dispatch]);

  useEffect(() => {
    if (!selectedRepository) {
      return;
    }

    dispatch(setProjectSetupRepository(selectedRepositoryUrl));
    dispatch(setProjectSetupMonolithBranch(selectedRepositoryDefaultBranch));

    dispatch(suggestProjectSetupProjectName(suggestProjectName(selectedRepository)));
  }, [
    dispatch,
    selectedRepository,
    selectedRepositoryDefaultBranch,
    selectedRepositoryUrl,
  ]);

  const activeState = providerStates[provider];
  const activeRepositories = activeState.repositories;
  const isProviderNotConfigured = isGitProviderNotConfiguredMessage(
    activeState.message,
  );
  const visibleRepositories = useMemo(() => {
    if (activeState.status !== "ready") return [];
    return activeRepositories;
  }, [activeRepositories, activeState.status]);
  const autoConnectProvider = providers.find(
    (candidateProvider) =>
      providerStates[candidateProvider].status === "auto-connect",
  );
  const isInitialLoading =
    activeState.status === "loading" &&
    activeRepositories.length === 0 &&
    !hasResolvedInitialProvider;
  const isProviderConnecting =
    activeState.status === "connecting" ||
    activeState.status === "auto-connect";
  const isSearchingAllRepositories =
    pendingAction === "search" && isRefreshingProvider;
  const isLoadingMoreRepositories =
    pendingAction === "more" && isRefreshingProvider;
  const visibleRepositoryCount =
    activeState.status === "ready" ? visibleRepositories.length : 0;
  const canLoadMoreRepositories =
    activeState.status === "ready" &&
    activeState.totalCount > visibleRepositoryCount;
  const loadMoreSummary = buildSummary({
    visibleRepositoryCount,
    totalCount: activeState.totalCount,
    canLoadMoreRepositories,
    searchValue: deferredSearchValue,
  });
  const providerCallbackErrorMessage = useMemo(
    () =>
      buildProviderCallbackErrorMessage(
        provider,
        searchParams.get("error"),
        searchParams.get("error_description"),
      ),
    [provider, searchParams],
  );
  const selectedProviderRequest = useMemo(
    () => ({
      force:
        searchParams.get("refresh") === "true" ||
        searchParams.get("provider_synced") === "true" ||
        Boolean(provider === "github" && activeInstallationId),
      installationId:
        provider === "github" ? activeInstallationId : null,
      limit: null,
      query: "",
    }),
    [
      deferredSearchValue,
      provider,
      searchParams,
      visibleLimit,
      activeInstallationId,
    ],
  );
  const selectedProviderSWRKey = hasResolvedInitialProvider && !providerCallbackErrorMessage
    ? [
      "monolith-repositories",
      provider,
      selectedProviderRequest.limit,
      selectedProviderRequest.query,
      selectedProviderRequest.installationId,
      selectedProviderRequest.force,
    ] as const
    : null;
  const {
    data: swrProviderState,
    isValidating: isProviderStateValidating,
    mutate: mutateProviderState,
  } = useSWR(
    selectedProviderSWRKey,
    ([, currentProvider, currentLimit, currentQuery, currentInstallationId, forceRefresh]) =>
      loadProviderState(currentProvider, {
        force: forceRefresh,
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
        const state = latestState ?? providerStatesRef.current[provider];

        return (
          state.repositories.length === 0 &&
          (
            state.status === "loading" ||
            state.status === "connecting" ||
            state.status === "auto-connect"
          )
        )
          ? 1500
          : 0;
      },
    },
  );

  useEffect(() => {
    if (!providerMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!providerMenuRef.current?.contains(event.target as Node)) {
        setProviderMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProviderMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [providerMenuOpen]);


  useEffect(() => {
    if (hasResolvedInitialProvider) {
      return;
    }

    let cancelled = false;

    async function resolveInitialProvider() {
      try {
        dispatch(setRepoImportPendingAction("initial"));
        dispatch(setRepoImportIsRefreshingProvider(true));

        const sessionPreference = await fetchRepositoryProviderPreference().catch(
          () => null,
        );

        if (cancelled) {
          return;
        }

        const preferredProvider =
          sessionPreference?.preferredProvider ?? readPreferredProvider() ?? provider;

        if (sessionPreference?.preferredProvider) {
          persistPreferredProvider(sessionPreference.preferredProvider);
        }

        let nextStates = cloneProviderStates(createLoadingProviderStates());

        dispatch(setRepoImportProviderStates(nextStates));

        for (const candidateProvider of createProviderOrder(preferredProvider)) {
          const request = {
            limit: initialRepositoryLimit,
            query: "",
          };
          const installationId = candidateProvider === "github" ? activeInstallationId : null;
          const forceRefresh = searchParams.get("refresh") === "true" || searchParams.get("provider_synced") === "true";
          const cachedState = (installationId || forceRefresh)
            ? null 
            : resolveFreshCachedProviderState(
                requestCacheRef.current,
                candidateProvider,
                request,
              );
          const nextState =
            cachedState ?? (await loadProviderState(candidateProvider, { ...request, installationId }));

          if (cancelled) {
            return;
          }

          if (!cachedState) {
            dispatch(
              cacheRepoImportProviderState({
                provider: candidateProvider,
                limit: request.limit,
                query: request.query,
                nextState,
              }),
            );
          }

          nextStates = {
            ...nextStates,
            [candidateProvider]: nextState,
          };
          dispatch(
            updateRepoImportProviderState({
              provider: candidateProvider,
              nextState,
            }),
          );

          if (
            nextState.status === "ready" ||
            nextState.status === "auto-connect"
          ) {
            break;
          }
        }

        if (cancelled) {
          return;
        }

        const nextProvider = resolveVisibleProvider(
          nextStates,
          preferredProvider,
        );

        if (nextStates[nextProvider].status === "ready") {
          persistPreferredProvider(nextProvider);
        }

        dispatch(setRepoImportProvider(nextProvider));
        dispatch(setRepoImportProviderStates(nextStates));
      } catch (error) {
        console.error("Failed to resolve initial provider:", error);
      } finally {
        if (!cancelled) {
          dispatch(setRepoImportHasResolvedInitialProvider(true));
          dispatch(setRepoImportIsRefreshingProvider(false));
          dispatch(setRepoImportPendingAction(null));
        }
      }
    }

    void resolveInitialProvider();

    return () => {
      cancelled = true;
    };
  }, [dispatch, hasResolvedInitialProvider, searchParams, provider, activeInstallationId]);

  useEffect(() => {
    if (!providerCallbackErrorMessage) {
      return;
    }

    dispatch(
      updateRepoImportProviderState({
        provider,
        nextState: {
          ...providerStatesRef.current[provider],
          status: "error",
          message: providerCallbackErrorMessage,
          redirectUrl: null,
        },
      }),
    );

    const nextSearchParams = new URLSearchParams(searchParams.toString());
    nextSearchParams.delete("error");
    nextSearchParams.delete("error_description");
    nextSearchParams.delete("code");
    nextSearchParams.delete("state");
    nextSearchParams.delete("session_state");
    nextSearchParams.delete("iss");

    const nextUrl = nextSearchParams.toString()
      ? `${pathname}?${nextSearchParams.toString()}`
      : pathname;

    router.replace(nextUrl, { scroll: false });
  }, [
    dispatch,
    pathname,
    provider,
    providerCallbackErrorMessage,
    router,
    searchParams,
  ]);

  useEffect(() => {
    if (!hasResolvedInitialProvider) {
      return;
    }

    if (isProviderStateValidating) {
      dispatch(setRepoImportIsRefreshingProvider(true));
      return;
    }

    if (!swrProviderState) {
      return;
    }

    dispatch(
      cacheRepoImportProviderState({
        provider,
        limit: selectedProviderRequest.limit,
        query: selectedProviderRequest.query,
        nextState: swrProviderState,
      }),
    );

    dispatch(
      updateRepoImportProviderState({
        provider,
        nextState: swrProviderState,
      }),
    );

    if (swrProviderState.status === "ready") {
      persistPreferredProvider(provider);
    }

    dispatch(setRepoImportIsRefreshingProvider(false));
    dispatch(setRepoImportPendingAction(null));
  }, [
    dispatch,
    hasResolvedInitialProvider,
    isProviderStateValidating,
    provider,
    selectedProviderRequest.limit,
    selectedProviderRequest.query,
    swrProviderState,
  ]);

  useEffect(() => {
    const providerSynced = searchParams.get("provider_synced") === "true";
    const forceRefresh = searchParams.get("refresh") === "true";

    if (!hasResolvedInitialProvider || (!providerSynced && !forceRefresh)) {
      return;
    }

    const providerToRefresh = readPreferredProvider() ?? provider;
    const syncKey = `${providerToRefresh}:${searchParams.toString()}`;

    if (handledProviderSyncRef.current === syncKey) {
      return;
    }

    handledProviderSyncRef.current = syncKey;
    let cancelled = false;

    async function refreshProviderAfterSync() {
      const request = {
        limit: initialRepositoryLimit,
        query: "",
      };

      dispatch(setRepoImportProvider(providerToRefresh));
      dispatch(setRepoImportVisibleLimit(initialRepositoryLimit));
      dispatch(setRepoImportSearchValue(""));
      dispatch(clearRepoImportProviderCache(providerToRefresh));
      dispatch(setRepoImportPendingAction("provider"));
      dispatch(setRepoImportIsRefreshingProvider(true));

      const nextSearchParams = new URLSearchParams(searchParams.toString());
      nextSearchParams.delete("provider_synced");
      nextSearchParams.delete("refresh");
      nextSearchParams.delete("code");
      nextSearchParams.delete("state");
      nextSearchParams.delete("session_state");
      nextSearchParams.delete("iss");

      const nextUrl = nextSearchParams.toString()
        ? `${pathname}?${nextSearchParams.toString()}`
        : pathname;

      const nextState = await loadProviderState(providerToRefresh, {
        ...request,
        force: true,
      });

      if (cancelled) {
        return;
      }

      dispatch(
        cacheRepoImportProviderState({
          provider: providerToRefresh,
          limit: request.limit,
          query: request.query,
          nextState,
        }),
      );
      dispatch(
        updateRepoImportProviderState({
          provider: providerToRefresh,
          nextState,
        }),
      );
      void mutateProviderState(nextState, {
        revalidate: false,
      });

      if (nextState.status === "ready") {
        persistPreferredProvider(providerToRefresh);
      }

      router.replace(nextUrl, { scroll: false });
      dispatch(setRepoImportIsRefreshingProvider(false));
      dispatch(setRepoImportPendingAction(null));
    }

    void refreshProviderAfterSync();

    return () => {
      cancelled = true;
    };
  }, [
    dispatch,
    hasResolvedInitialProvider,
    pathname,
    provider,
    router,
    searchParams,
    mutateProviderState,
  ]);

  // Auto-Sync after GitHub App Installation
  useEffect(() => {
    const installationId = searchParams.get("installation_id");
    const setupAction = searchParams.get("setup_action");

    if (!installationId) {
      return;
    }

    let cancelled = false;

    toast.success(translateNow("Connected repository successfully."), {
      description: translateNow("Refreshing your repository list..."),
    });

    async function refreshAfterGithubInstall() {
      if (setupAction === "install" || setupAction === "update") {
        dispatch(clearRepoImportProviderCache("github"));
      }

      const providerToRefresh: ProviderKey = "github";
      dispatch(setRepoImportProvider(providerToRefresh));
      dispatch(setRepoImportVisibleLimit(initialRepositoryLimit));
      dispatch(setRepoImportSearchValue(""));
      dispatch(setRepoImportPendingAction("provider"));
      dispatch(setRepoImportIsRefreshingProvider(true));

      const nextState = await loadProviderState(providerToRefresh, {
        force: true,
        installationId,
        limit: initialRepositoryLimit,
        query: "",
      });

      if (cancelled) {
        return;
      }

      dispatch(
        cacheRepoImportProviderState({
          provider: providerToRefresh,
          limit: initialRepositoryLimit,
          query: "",
          nextState,
        }),
      );
      dispatch(
        updateRepoImportProviderState({
          provider: providerToRefresh,
          nextState,
        }),
      );
      void mutateProviderState(nextState, {
        revalidate: false,
      });

      if (nextState.status === "ready") {
        persistPreferredProvider(providerToRefresh);
      }

      const nextSearchParams = new URLSearchParams(searchParams.toString());
      nextSearchParams.delete("installation_id");
      nextSearchParams.delete("setup_action");
      nextSearchParams.set("provider", providerToRefresh);

      const nextUrl = nextSearchParams.toString()
        ? `${pathname}?${nextSearchParams.toString()}`
        : pathname;

      router.replace(nextUrl, { scroll: false });
      dispatch(setRepoImportIsRefreshingProvider(false));
      dispatch(setRepoImportPendingAction(null));
    }

    void refreshAfterGithubInstall();

    return () => {
      cancelled = true;
    };
  }, [searchParams, dispatch, pathname, router, mutateProviderState]);

  useEffect(() => {
    if (!autoConnectProvider) {
      hasRecoveredAutoConnectAttemptRef.current = false;
      return;
    }

    const providerToRecover = autoConnectProvider;
    const redirectUrl = providerStates[providerToRecover].redirectUrl;
    const attemptStorageKey = `${providerPreferenceStorageKey}:monolith-auto-connect:${providerToRecover}`;

    if (typeof window === "undefined") {
      return;
    }

    const didAttemptAutoConnect =
      window.sessionStorage.getItem(attemptStorageKey) === "done";

    if (didAttemptAutoConnect && hasRecoveredAutoConnectAttemptRef.current) {
      return;
    }

    if (didAttemptAutoConnect) {
      hasRecoveredAutoConnectAttemptRef.current = true;
      window.sessionStorage.removeItem(attemptStorageKey);

      let cancelled = false;

      async function refreshProviderAfterReturn() {
        dispatch(setRepoImportPendingAction("provider"));
        dispatch(setRepoImportIsRefreshingProvider(true));

        let nextState = providerStatesRef.current[providerToRecover];
        const request = {
          limit: initialRepositoryLimit,
          query: "",
        };

        for (let attempt = 0; attempt < 4; attempt += 1) {
          nextState = await loadProviderState(providerToRecover, { ...request, installationId: providerToRecover === "github" ? activeInstallationId : null });

          if (cancelled) {
            return;
          }

          if (
            nextState.status !== "auto-connect" &&
            nextState.status !== "connecting"
          ) {
            break;
          }

          if (attempt < 3) {
            await new Promise((resolve) => {
              setTimeout(resolve, 700);
            });
          }
        }

        if (cancelled) {
          return;
        }

        dispatch(
          cacheRepoImportProviderState({
            provider: providerToRecover,
            limit: request.limit,
            query: request.query,
            nextState,
          }),
        );

        dispatch(setRepoImportProvider(providerToRecover));
        dispatch(
          updateRepoImportProviderState({
            provider: providerToRecover,
            nextState,
          }),
        );

        if (nextState.status === "ready") {
          persistPreferredProvider(providerToRecover);
        }

        dispatch(setRepoImportIsRefreshingProvider(false));
        dispatch(setRepoImportPendingAction(null));
      }

      void refreshProviderAfterReturn();

      return () => {
        cancelled = true;
      };
    }

    if (!redirectUrl) {
      return;
    }

    window.sessionStorage.setItem(attemptStorageKey, "done");
    if (providerToRecover === "gitlab" && openGitProviderOAuthPopup(redirectUrl)) {
      return;
    }
    window.location.assign(redirectUrl);
  }, [autoConnectProvider, dispatch, providerStates, searchParams, activeInstallationId]);

  async function handleConnectProvider(accessLevel: "public" | "private" = "public") {
    persistPreferredProvider(provider);
    clearProviderImportRedirectCache(provider);
    dispatch(clearRepoImportProviderCache(provider));
    dispatch(
      updateRepoImportProviderState({
        provider,
        nextState: {
          ...providerStatesRef.current[provider],
          status: "connecting",
          message: null,
          redirectUrl: null,
        },
      }),
    );

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const returnSearchParams = new URLSearchParams(searchParams.toString());
      returnSearchParams.set("architecture", "monolith");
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
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractErrorMessage(
          payload,
          `Failed to connect ${getRepositoryProviderLabel(provider)}.`,
        );
        toast.error(message);

        dispatch(
          updateRepoImportProviderState({
            provider,
            nextState: {
              ...providerStatesRef.current[provider],
              status: "error",
              message,
              redirectUrl: null,
            },
          }),
        );
        return;
      }

      const redirectUrl =
        (payload &&
        typeof payload === "object" &&
        (("url" in payload && typeof payload.url === "string" ? payload.url : "") ||
         ("redirectUrl" in payload && typeof payload.redirectUrl === "string" ? payload.redirectUrl : ""))) ||
        "";

      if (!redirectUrl) {
        const message = `A ${getRepositoryProviderLabel(provider)} redirect URL was not returned.`;
        toast.error(message);
        dispatch(
          updateRepoImportProviderState({
            provider,
            nextState: {
              ...providerStatesRef.current[provider],
              status: "error",
              message,
              redirectUrl: null,
            },
          }),
        );
        return;
      }

      if (provider === "github") {
        window.sessionStorage.setItem("a8s:github-app-return-url", redirectTo);
      }

      if (provider === "gitlab" && openGitProviderOAuthPopup(redirectUrl)) {
        return;
      }
      window.location.assign(redirectUrl);
    } catch (err) {
      console.error("Connection flow error:", err);
      const message = `Failed to initiate ${getRepositoryProviderLabel(provider)} connection.`;
      toast.error(message);
      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState: {
            ...providerStatesRef.current[provider],
            status: "error",
            message,
            redirectUrl: null,
          },
        }),
      );
    }
  }

  function handleProviderChange(nextProvider: ProviderKey) {
    if (nextProvider === provider) {
      return;
    }

    persistPreferredProvider(nextProvider);
    dispatch(setRepoImportPendingAction("provider"));
    dispatch(setRepoImportProvider(nextProvider));
    dispatch(setRepoImportVisibleLimit(initialRepositoryLimit));
    dispatch(setRepoImportSearchValue(""));
    dispatch(setRepoImportSelectedRepository(null));
    setSelectedZipSource(null);
    dispatch(setProjectSetupMonolithGitSource());
  }

  function handleZipFile(file: File | null | undefined) {
    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
      toast.error(translateNow("Choose a .zip file for ZIP source deploy."));
      return;
    }
    if (file.size > MAX_ZIP_BYTES) {
      toast.error(translateNow(ZIP_TOO_LARGE_MESSAGE));
      return;
    }

    setZipDraftFile(file);
    setZipDraftFileName(file.name);
    setZipDraftFileSize(file.size);
    if (!zipDraftName.trim()) {
      setZipDraftName(suggestZipSourceName(file.name));
    }
  }

  function handleConfirmZipSource() {
    if (!zipDraftFile || !zipDraftFileName) {
      toast.error(translateNow("Choose a .zip file before using this source."));
      return;
    }

    const sourceName =
      zipDraftName.trim() ||
      suggestZipSourceName(zipDraftFileName) ||
      "zip-source";

    const nextZipSource = {
      fileId: putMonolithZipFile(zipDraftFile),
      fileName: zipDraftFileName,
      fileSize: zipDraftFileSize,
      sourceName,
      zipUrl: "",
    };

    setSelectedZipSource(nextZipSource);
    dispatch(setRepoImportSelectedRepository(null));
    dispatch(setProjectSetupMonolithZipSource(nextZipSource));
    dispatch(suggestProjectSetupProjectName(toProjectName(sourceName)));
    dispatch(resetProjectSetupMonolithDeployment());
    setZipImportOpen(false);
    toast.success(translateNow("ZIP source selected."));
  }

  function handleClearZipSource() {
    setSelectedZipSource(null);
    dispatch(setProjectSetupMonolithGitSource());
    dispatch(setProjectSetupRepository(""));
    dispatch(setProjectSetupMonolithBranch(""));
    dispatch(resetProjectSetupMonolithDeployment());
  }

  function handleSelectRepository(repository: RepositoryListItem) {
    const key = `${repository.provider}:${repository.id ?? repository.fullName ?? repository.name}`;
    setPendingRepositoryKey(key);

    const repositoryLabel = buildSelectionLabel(repository);
    const repositoryUrl =
      repository.htmlUrl ||
      buildRepositoryUrl(repository.provider, repositoryLabel);

    // Brief delay to show the centered loader in the card as requested
    setTimeout(() => {
      setSelectedZipSource(null);
      dispatch(setRepoImportSelectedRepository(repository));
      dispatch(setProjectSetupMonolithGitSource());
      dispatch(setProjectSetupRepository(repositoryUrl));
      dispatch(setProjectSetupMonolithBranch(repository.defaultBranch || "main"));
      dispatch(resetProjectSetupMonolithDeployment());

      dispatch(suggestProjectSetupProjectName(suggestProjectName(repository)));
      setPendingRepositoryKey(null);
    }, 550);
  }

  function handleClearSelectedRepository() {
    dispatch(setRepoImportSelectedRepository(null));
    dispatch(setProjectSetupMonolithGitSource());
    dispatch(setProjectSetupRepository(""));
    dispatch(setProjectSetupMonolithBranch(""));
    dispatch(resetProjectSetupMonolithDeployment());
  }

  function handleRefreshProvider() {
    void handleConnectProvider("private");
  }

  async function handleSyncRepositories() {
    if (isRefreshingProvider) return;
    dispatch(setRepoImportIsRefreshingProvider(true));
    dispatch(clearRepoImportProviderCache(provider));
    try {
      const nextState = await loadProviderState(provider, {
        force: true,
        installationId: provider === "github" ? activeInstallationId : null,
        limit: null,
        query: "",
      });
      dispatch(updateRepoImportProviderState({ provider, nextState }));
      if (nextState.status === "ready") {
        toast.success(
          translateNow("Synced {0} {1} repositories.", [nextState.repositories.length, getRepositoryProviderLabel(provider)]),
        );
      }
    } catch {
      toast.error(translateNow("Failed to refresh {0} repositories.", [getRepositoryProviderLabel(provider)]));
    } finally {
      dispatch(setRepoImportIsRefreshingProvider(false));
    }
  }

  function handleLoadMoreRepositories() {
    dispatch(setRepoImportPendingAction("more"));
    dispatch(incrementRepoImportVisibleLimit(initialRepositoryLimit));
  }

  async function handleDisconnectProvider() {
    try {
      const confirmMessage = `Are you sure you want to disconnect ${getRepositoryProviderLabel(provider)}? This will remove your access to these repositories until you connect again.`;
      if (!window.confirm(translateNow(confirmMessage))) {
        return;
      }

      dispatch(setRepoImportIsRefreshingProvider(true));
      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.message || `Failed to disconnect ${getRepositoryProviderLabel(provider)}.`);
      }

      toast.success(translateNow("Successfully disconnected {0}.", [getRepositoryProviderLabel(provider)]));
      dispatch(clearRepoImportProviderCache(provider));
      dispatch(setRepoImportSelectedRepository(null));
      setActiveInstallationId(null);
      
      // Refresh the state to show the connect button
      const nextState = await loadProviderState(provider, {
        limit: initialRepositoryLimit,
        query: "",
        installationId: null,
      });
      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState,
        }),
      );
    } catch (err) {
      console.error("Disconnect error:", err);
      toast.error(err instanceof Error ? err.message : translateNow("Failed to disconnect provider."));
      dispatch(setRepoImportIsRefreshingProvider(false));
    }
  }

  return (
    <section
      className="flex flex-col w-full h-[calc(100vh-4rem)] overflow-hidden"
      style={{
        paddingBottom: 4,
      }}
    >
      <article
        className="flex flex-col gap-3 w-full h-full overflow-hidden"
      >
        <SetupFlowHeader
          backHref="/project/new"
          title={t("Import Repository")}
          description={t("Pick one monolith repository first, then move through configure and deploy just like the database flow.")}
          currentStep={1}
          steps={monolithFlowSteps}
        />

        <div
          className="a8s-glass-card flex flex-col gap-3 w-full flex-1 min-h-0 overflow-hidden rounded-2xl"
          style={{
            padding: "12px 16px",
          }}
        >
          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            <label className="relative grid z-50" ref={providerMenuRef}>
              <button
                className="flex items-center justify-between text-left"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={providerMenuOpen}
                onClick={() => setProviderMenuOpen((current) => !current)}
                style={{
                  ...providerFieldStyle,
                  border: providerMenuOpen
                    ? "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)"
                    : providerFieldStyle.border,
                  boxShadow: providerMenuOpen
                    ? "0 0 0 3px color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent)"
                    : "none",
                }}
              >
                <span
                  className="inline-flex items-center type-body-strong"
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                    lineHeight: 1,
                  }}
                >
                  {t(getRepositoryProviderLabel(provider))}
                </span>
              </button>

              <span
                className="absolute pointer-events-none"
                style={{
                  insetInlineStart: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              >
                <RepoProviderMark provider={provider} compact />
              </span>

              <span
                className="absolute top-2.25 bottom-2.25 w-px pointer-events-none"
                style={{
                  insetInlineStart: 47,
                  background:
                    "var(--dashboard-border)",
                }}
              />

              <span
                className="absolute w-5.5 h-5.5 rounded-full inline-flex items-center justify-center pointer-events-none"
                style={{
                  insetInlineEnd: 9,
                  top: "50%",
                  transform: "translateY(-50%)",
                  border:
                    "1px solid color-mix(in srgb, var(--dashboard-border) 72%, white 28%)",
                  background:
                    "var(--dashboard-panel-soft)",
                  boxShadow:
                    "inset 0 1px 0 color-mix(in srgb, white 10%, transparent)",
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                <ChevronDown size={13} strokeWidth={2.25} />
              </span>

              {providerMenuOpen ? (
                <div
                  role="listbox"
                  aria-label={t("Repository provider")}
                  style={providerMenuStyle}
                >
                  {providers.map((option) => {
                    const active = option === provider;
                    const hovered = hoveredProviderOption === option;

                    return (
                      <button
                        className="grid items-center gap-3 w-full cursor-pointer text-left box-border"
                        key={option}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setHoveredProviderOption(option)}
                        onMouseLeave={() => setHoveredProviderOption(null)}
                        onClick={() => {
                          setProviderMenuOpen(false);
                          setHoveredProviderOption(null);
                          handleProviderChange(option);
                        }}
                        style={{
                          gridTemplateColumns: "auto minmax(0, 1fr) auto",
                          padding: "12px 12px",
                          borderRadius: borderRadius.lg,
                          border: `1px solid ${
                            active
                              ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                              : hovered
                                ? "color-mix(in srgb, var(--dashboard-border) 82%, white 18%)"
                                : "transparent"
                          }`,
                          background: active
                            ? "color-mix(in srgb, var(--dashboard-accent-soft) 68%, var(--dashboard-panel) 32%)"
                            : hovered
                              ? "color-mix(in srgb, var(--dashboard-panel-soft) 92%, white 8%)"
                              : "transparent",
                          color: "var(--dashboard-text)",
                        }}
                      >
                        <RepoProviderMark provider={option} compact />
                        <div className="grid gap-0.75 min-w-0">
                          <span
                            className="type-body-strong"
                            style={{
                              fontSize: 14,
                              lineHeight: 1.1,
                              color: "var(--dashboard-text)",
                            }}
                          >
                            {t(getRepositoryProviderLabel(option))}
                          </span>
                          <span
                            className="type-caption normal-case"
                            style={{
                              color: active
                                ? "var(--dashboard-accent)"
                                : "var(--dashboard-muted)",
                              letterSpacing: 0,
                            }}
                          >
                            {option === "github"
                              ? t("Browse GitHub repositories")
                              : t("Browse GitLab repositories")}
                          </span>
                        </div>
                        {active ? (
                          <span
                            className="w-6.5 h-6.5 rounded-full inline-flex items-center justify-center"
                            style={{
                              border:
                                "1px solid color-mix(in srgb, var(--dashboard-accent) 26%, transparent)",
                              background: "var(--dashboard-panel)",
                              color: "var(--dashboard-accent)",
                              flexShrink: 0,
                            }}
                          >
                            <Check size={13} strokeWidth={2.4} />
                          </span>
                        ) : (
                          <span />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </label>

            <label className="relative grid">
              <input
                type="search"
                value={searchValue}
                onChange={(event) => {
                  dispatch(setRepoImportPendingAction("search"));
                  dispatch(setRepoImportSearchValue(event.target.value));
                  startTransition(() => {
                    dispatch(setRepoImportVisibleLimit(initialRepositoryLimit));
                  });
                }}
                placeholder={t("Search repositories")}
                style={{
                  ...compactFieldStyle,
                  padding: "0 12px 0 36px",
                }}
              />

              <span
                className="absolute pointer-events-none"
                style={{
                  insetInlineStart: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <Search size={16} />
              </span>
            </label>

          </div>

          <PublicRepositoryField onFound={handleSelectRepository} />

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1">
              <strong
                className="type-body-strong"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 14,
                }}
              >
              </strong>
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                {t(activeState.message) || ""}
              </span>
            </div>

            {selectedRepository ? (
              <span
                className="a8s-glass-tray min-h-8.5 inline-flex items-center justify-center gap-1.5 rounded-full type-caption weight-bold"
                style={{
                  padding: "0 8px 0 12px",
                  color: "var(--dashboard-accent)",
                  lineHeight: 1,
                }}
              >
                <Check size={12} />
                {t(buildSelectionLabel(selectedRepository))}{" "}{t("selected")}
                <button
                  type="button"
                  aria-label={t("Clear selected repository")}
                  onClick={handleClearSelectedRepository}
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 22,
                    height: 22,
                    border: "none",
                    background: "transparent",
                    color: "inherit",
                    cursor: "pointer",
                    borderRadius: borderRadius.circle,
                  }}
                >
                  <X size={12} />
                </button>
              </span>
            ) : null}
            {selectedZipSource ? (
              <span
                className="a8s-glass-tray min-h-8.5 inline-flex items-center justify-center gap-1.5 rounded-full type-caption weight-bold"
                style={{
                  padding: "0 8px 0 12px",
                  color: "var(--dashboard-accent)",
                  lineHeight: 1,
                }}
              >
                <FileArchive size={12} />
                {selectedZipSource.sourceName}{" "}{t("selected")}
                <button
                  type="button"
                  aria-label={t("Clear selected ZIP source")}
                  onClick={handleClearZipSource}
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 22,
                    height: 22,
                    border: "none",
                    background: "transparent",
                    color: "inherit",
                    cursor: "pointer",
                    borderRadius: borderRadius.circle,
                  }}
                >
                  <X size={12} />
                </button>
              </span>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
            <RepositoryBrowser
              activeState={activeState}
              canLoadMoreRepositories={canLoadMoreRepositories}
              deferredSearchValue={deferredSearchValue}
              isLoadingMoreRepositories={isLoadingMoreRepositories}
              isSearching={isSearchingAllRepositories}
              listClassName="grid gap-2.5"
              loadMoreSummary={loadMoreSummary}
              pendingImportRepositoryKey={pendingRepositoryKey}
              provider={provider}
              selectedRepositoryKeys={selectedRepositoryKeys}
              repositoryLimitStep={initialRepositoryLimit}
              isSyncingRepositories={isRefreshingProvider}
              onSyncRepositories={handleSyncRepositories}
              onRefresh={handleRefreshProvider}
              onDisconnect={handleDisconnectProvider}
              onConnectProvider={handleConnectProvider}
              onLoadMore={handleLoadMoreRepositories}
              onRepositoryAction={handleSelectRepository}
              hideFooterActions={false}
              importModeLabel={{ added: "Selected", add: "Select" }}
            />


            {!isInitialLoading && activeState.status === "connect-required" ? (
              <div
                className="a8s-glass-subcard grid gap-3.5 rounded-xl"
                style={{
                  padding: "20px 18px",
                }}
              >
                <div className="grid gap-2">
                  <span
                    className="a8s-glass-elevated w-10.5 h-10.5 inline-flex items-center justify-center rounded-xl"
                    style={{
                      color: "var(--dashboard-accent)",
                    }}
                  >
                    <Link2 size={18} />
                  </span>
                  <div className="grid gap-1.25">
                    <strong
                      className="type-body-strong"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 14,
                      }}
                    >
                      {t("Connect")}{" "}{t(getRepositoryProviderLabel(provider))}
                    </strong>
                    <span
                      className="type-body-sm"
                      style={{
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {t(activeState.message) ||
                        t("Connect {0} first, then we’ll load repositories here automatically.", [getRepositoryProviderLabel(provider)])}
                    </span>
                  </div>
                </div>

                <button
                  className="a8s-btn-primary min-h-9 px-4 type-button disabled:cursor-wait disabled:opacity-75"
                  type="button"
                  onClick={() => {
                    handleConnectProvider("private");
                  }}
                  disabled={isProviderConnecting}
                >
                  {t("Connect")}{" "}{t(getRepositoryProviderLabel(provider))}
                </button>
              </div>
            ) : null}

            {!isInitialLoading && activeState.status === "error" ? (
              <div
                className="a8s-glass-subcard grid gap-2.5 rounded-xl ring-1 ring-rose-500/30"
                style={{
                  padding: "20px 18px",
                }}
              >
                <div
                  className="flex items-center gap-2"
                  style={{
                    color: "var(--danger-fg)",
                  }}
                >
                  <ShieldAlert size={18} />
                  <strong
                    className="type-body-strong"
                    style={{
                      fontSize: 14,
                    }}
                  >
                    {isProviderNotConfigured
                      ? t("Enable {0} first", [getRepositoryProviderLabel(provider)])
                      : t("{0} needs attention", [getRepositoryProviderLabel(provider)])}
                  </strong>
                </div>
                <span
                  className="type-body-sm"
                  style={{
                    color: "var(--dashboard-text)",
                  }}
                >
                  {t(activeState.message) ||
                    t("We couldn’t load {0} repositories right now.", [getRepositoryProviderLabel(provider)])}
                </span>
              </div>
            ) : null}
          </div>

          <div
            className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[var(--app-border)] pt-3"
          >
            {activeState.status === "ready" && activeState.totalCount > 0 ? (
              <span className="mr-auto text-xs font-semibold text-muted">
                {visibleRepositoryCount} / {activeState.totalCount}
              </span>
            ) : (
              <span className="mr-auto" />
            )}
            <button
              type="button"
              onClick={() => setZipImportOpen(true)}
              className={`h-9 px-4 text-xs font-semibold transition-all ${
                selectedZipSource
                  ? "a8s-card-selected inline-flex items-center justify-center gap-1.5 rounded-full text-primary cursor-pointer"
                  : "a8s-btn-glass"
              }`}
            >
              <FileArchive size={14} className="text-primary" />
              {t("Import Zip")}
            </button>
            <button
              type="button"
              onClick={() => {
                router.push("/project/new/setup?architecture=monolith");
              }}
              disabled={!selectedRepository && !selectedZipSource}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold transition-all ${
                selectedRepository || selectedZipSource
                  ? "a8s-btn-primary cursor-pointer"
                  : "border border-[var(--app-border)] bg-[var(--app-surface-strong)] text-muted opacity-70 cursor-not-allowed"
              }`}
            >
              {t("Continue")}
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </article>

      {zipImportOpen ? (
        <ViewportPortal>
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/35 px-4 py-6 dark:bg-black/55"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setZipImportOpen(false);
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-label={t("Deploy via ZIP")}
          >
            <div className="a8s-glass-panel relative flex w-full max-w-[560px] flex-col overflow-hidden rounded-2xl">
              <FormGridBackdrop />

              {/* Header */}
              <div className="relative z-10 flex items-start justify-between gap-4 border-b border-[var(--app-border)] px-6 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <FileArchive size={18} />
                  </span>
                  <div className="grid min-w-0 gap-0.5">
                    <span className="text-[11px] font-semibold text-primary">
                      {t("Local Archive")}
                    </span>
                    <h2 className="m-0 text-sm font-semibold tracking-[-0.02em] text-content">
                      {t("Deploy via ZIP")}
                    </h2>
                    <p className="m-0 text-xs leading-relaxed text-muted">
                      {t("Deploy without a Git repository. For a new version, upload again with the same project name.")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t("Close ZIP import")}
                  onClick={() => setZipImportOpen(false)}
                  className="a8s-btn-glass h-8 w-8 shrink-0"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Body */}
              <div className="relative z-10 grid gap-4 px-6 py-5">
                <button
                  type="button"
                  onClick={() => zipFileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setZipDragActive(true);
                  }}
                  onDragLeave={() => setZipDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setZipDragActive(false);
                    handleZipFile(event.dataTransfer.files?.[0]);
                  }}
                  className={`grid min-h-[156px] w-full cursor-pointer place-items-center rounded-xl border-dashed px-5 py-6 text-center transition-all ${
                    zipDragActive
                      ? "a8s-card-selected ring-2 ring-primary/40"
                      : zipDraftFileName
                        ? "a8s-card-selected"
                        : "a8s-glass-subcard hover:border-primary/40"
                  }`}
                >
                  <input
                    ref={zipFileInputRef}
                    type="file"
                    accept=".zip,application/zip,application/x-zip-compressed"
                    className="hidden"
                    onChange={(event) => handleZipFile(event.target.files?.[0])}
                  />
                  <div className="grid justify-items-center gap-2">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                      {zipDraftFileName ? (
                        <FileArchive size={20} />
                      ) : (
                        <Upload size={18} />
                      )}
                    </span>
                    <span className="text-sm font-semibold text-content">
                      {zipDraftFileName || t("Click to choose a ZIP or drag it here")}
                    </span>
                    <span className="text-xs text-muted">
                      {zipDraftFileName
                        ? t("{0} · Click to replace archive", [formatZipFileSize(zipDraftFileSize)])
                        : t("Up to 25 MB. Leave out node_modules, vendor and .git.")}
                    </span>
                  </div>
                </button>

                <label className="grid gap-1.5">
                  <span className="text-[11px] font-semibold text-muted">
                    {t("Project Name")}
                  </span>
                  <input
                    value={zipDraftName}
                    onChange={(event) => setZipDraftName(event.target.value)}
                    placeholder="static-site"
                    className="a8s-form-input h-10 w-full rounded-full px-3.5 text-sm"
                  />
                </label>
              </div>

              {/* Footer */}
              <div className="relative z-10 flex items-center justify-end gap-2 border-t border-[var(--app-border)] px-6 py-3.5">
                <button
                  type="button"
                  onClick={() => setZipImportOpen(false)}
                  className="a8s-btn-glass h-9 px-4 text-xs font-semibold"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmZipSource}
                  className="a8s-btn-primary h-9 px-4 text-xs font-semibold"
                >
                  {t("Use ZIP source")}
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </ViewportPortal>
      ) : null}
    </section>
  );
}
