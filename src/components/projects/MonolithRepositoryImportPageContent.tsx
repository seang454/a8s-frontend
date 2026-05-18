"use client";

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
  Link2,
  LoaderCircle,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { toast } from "sonner";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { isGitProviderNotConfiguredMessage } from "@/lib/git-provider-sync";
import { suggestProjectName } from "@/lib/monolith-deployment";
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
import { selectProjectSetupProjectName } from "@/store/selectors/project-setup-selectors";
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
import { RepositoryBrowser } from "@/components/projects/repository-selection/RepositoryBrowser";
import {
  buildLoadMoreSummary as buildSummary,
} from "@/components/projects/microservice-repository-selection/selection-helpers";
import {
  resetProjectSetupMonolithDeployment,
  setProjectSetupArchitecture,
  setProjectSetupMonolithBranch,
  setProjectSetupProjectName,
  setProjectSetupRepository,
} from "@/store/slices/project-setup-slice";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { borderRadius } from "@/styles/border";
import { fontWeights, typography } from "@/styles/typography";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";

import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";
const providers: ProviderKey[] = ["github", "gitlab"];
const initialRepositoryLimit = 5;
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
        console.log(`[DEBUG] Found installation_id in frontend: ${installationId}`);
        params.set("installation_id", installationId);
      } else {
        console.log(`[DEBUG] No installation_id found in URL. Browser URL: ${window.location.href}`);
      }

      params.set("_t", String(Date.now()));
      const finalUrl = `/api/git-integrations/${provider}?${params.toString()}`;
      console.log(`[DEBUG] Fetching repository state from: ${finalUrl}`);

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

function canReuseResolvedProviderState(
  state: ProviderImportState,
  {
    limit,
    query,
  }: {
    limit: number | null;
    query: string;
  },
) {
  if (
    !state.resolvedAt ||
    Date.now() - state.resolvedAt > frontendRepoCacheTtlMs
  ) {
    return false;
  }

  const normalizedQuery = normalizeRepoImportQuery(query);

  if (state.status !== "ready" || state.requestQuery !== normalizedQuery) {
    return false;
  }

  if (limit === null) {
    return state.requestLimit === null;
  }

  if (state.requestLimit === null) {
    return true;
  }

  return state.requestLimit >= limit;
}

function buildSelectionLabel(repository: RepositoryListItem) {
  return repository.fullName || repository.name;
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
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background: "var(--dashboard-panel)",
  color: "var(--dashboard-text)",
  outline: "none",
  boxSizing: "border-box" as const,
  ...typography.bodySm,
};

const providerFieldStyle = {
  ...compactFieldStyle,
  minHeight: 42,
  padding: "0 44px 0 56px",
  border:
    "1px solid color-mix(in srgb, var(--dashboard-border) 76%, #7a5434 24%)",
  background: "color-mix(in srgb, var(--dashboard-panel) 98%, transparent)",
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
  borderRadius: borderRadius.lg,
  border:
    "1px solid color-mix(in srgb, var(--dashboard-border) 78%, white 22%)",
  background: "var(--dashboard-panel)",
  display: "grid",
  gap: 8,
  zIndex: 20,
  boxSizing: "border-box" as const,
  overflow: "hidden",
};

export function MonolithRepositoryImportPageContent() {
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
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] = useState<ProviderKey | null>(null);
  const deferredSearchValue = useDeferredValue(searchValue.trim());
  const providerMenuRef = useRef<HTMLLabelElement | null>(null);
  const providerStatesRef = useRef(providerStates);
  const requestCacheRef = useRef(requestCache);
  const hasRecoveredAutoConnectAttemptRef = useRef(false);
  const handledProviderSyncRef = useRef<string | null>(null);
  const skipNextSelectedRefreshRef = useRef(hasResolvedInitialProvider);
  const skipNextSearchPaginationRefreshRef = useRef(false);
  const liveRefreshAttemptRef = useRef(0);

  const [pendingRepositoryKey, setPendingRepositoryKey] = useState<string | null>(null);

  useWebSocketNotifications((notification) => {
    if (notification.type === "GITHUB_INSTALLATION_UPDATED" && provider === "github") {
      console.log("[DEBUG] Real-time GitHub installation update received. Refreshing list...");
      toast.success("GitHub repository access updated!");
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

    if (!projectName.trim()) {
      dispatch(setProjectSetupProjectName(suggestProjectName(selectedRepository)));
    }
  }, [
    dispatch,
    projectName,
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
    return activeRepositories.slice(0, visibleLimit);
  }, [activeRepositories, activeState.status, visibleLimit]);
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
          const installationId = candidateProvider === "github" ? searchParams.get("installation_id") : null;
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
        skipNextSelectedRefreshRef.current = true;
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
  }, [dispatch, hasResolvedInitialProvider, searchParams, provider]);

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

      if (nextState.status === "ready") {
        persistPreferredProvider(providerToRefresh);
        skipNextSelectedRefreshRef.current = true;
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
  ]);

  // Auto-Sync after GitHub App Installation
  useEffect(() => {
    const installationId = searchParams.get("installation_id");
    const setupAction = searchParams.get("setup_action");

    if (installationId) {
      if (setupAction === "install" || setupAction === "update") {
        console.log(`[DEBUG] Detected GitHub setup action: ${setupAction}. Clearing cache...`);
        dispatch(clearRepoImportProviderCache("github"));
      }
      
      console.log(`[DEBUG] Handling GitHub installation: ${installationId}`);
    } else {
      return;
    }

    toast.success("Successfully linked private repositories!", {
      description: "Refreshing your repository list...",
    });

    // Clear cache to force a fresh fetch from the backend
    dispatch(clearRepoImportProviderCache(provider));
    
    // Remove the installation_id from the URL to keep it clean
    const nextSearchParams = new URLSearchParams(searchParams.toString());
    nextSearchParams.delete("installation_id");
    nextSearchParams.delete("setup_action"); // GitHub also sends this
    
    const nextUrl = nextSearchParams.toString()
      ? `${pathname}?${nextSearchParams.toString()}`
      : pathname;
    
    router.replace(nextUrl, { scroll: false });

    // Force a refresh of the current provider
    dispatch(setRepoImportIsRefreshingProvider(true));
  }, [searchParams, hasResolvedInitialProvider, dispatch, provider, pathname, router]);

  useEffect(() => {
    if (!hasResolvedInitialProvider) {
      return;
    }

    if (
      skipNextSelectedRefreshRef.current &&
      visibleLimit === initialRepositoryLimit &&
      deferredSearchValue.length === 0
    ) {
      skipNextSelectedRefreshRef.current = false;
      return;
    }

    if (
      deferredSearchValue.length > 0 &&
      skipNextSearchPaginationRefreshRef.current
    ) {
      skipNextSearchPaginationRefreshRef.current = false;
      return;
    }

    let cancelled = false;

    const installationIdFromUrl = searchParams.get("installation_id");

    async function refreshSelectedProvider() {
      // If we have an installation ID in the URL, the dedicated installation effect 
      // will handle the fetch. Skipping general refresh to prevent race conditions.
      if (installationIdFromUrl) {
        console.log("[DEBUG] Skipping general refresh because installationId is present in URL.");
        return;
      }

      if (!provider) return;

      dispatch(setRepoImportIsRefreshingProvider(true));

      const request = {
        limit: deferredSearchValue.length > 0 ? null : visibleLimit,
        query: deferredSearchValue,
      };
      const currentState = providerStatesRef.current[provider];

      if (canReuseResolvedProviderState(currentState, request)) {
        dispatch(setRepoImportIsRefreshingProvider(false));
        dispatch(setRepoImportPendingAction(null));
        return;
      }

      const installationId = provider === "github" ? searchParams.get("installation_id") : null;
      const cachedState = installationId 
        ? null 
        : resolveFreshCachedProviderState(
            requestCacheRef.current,
            provider,
            request,
          );
      const nextState =
        cachedState ?? (await loadProviderState(provider, { ...request, installationId }));

      if (cancelled) {
        return;
      }

      if (!cachedState) {
        dispatch(
          cacheRepoImportProviderState({
            provider,
            limit: request.limit,
            query: request.query,
            nextState,
          }),
        );
      }

      if (nextState.status === "ready") {
        persistPreferredProvider(provider);
      }

      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState,
        }),
      );

      dispatch(setRepoImportIsRefreshingProvider(false));
      dispatch(setRepoImportPendingAction(null));
    }

    void refreshSelectedProvider();

    return () => {
      cancelled = true;
    };
  }, [
    deferredSearchValue,
    dispatch,
    hasResolvedInitialProvider,
    provider,
    searchParams,
    visibleLimit,
  ]);

  useEffect(() => {
    if (!hasResolvedInitialProvider) {
      return;
    }

    const currentState = providerStates[provider];
    const shouldLiveRefresh =
      currentState.repositories.length === 0 &&
      (
        currentState.status === "loading" ||
        currentState.status === "auto-connect" ||
        currentState.status === "connecting"
      );

    if (!shouldLiveRefresh) {
      liveRefreshAttemptRef.current = 0;
      return;
    }

    let cancelled = false;
    const attempt = liveRefreshAttemptRef.current;

    if (attempt >= 12) {
      dispatch(setRepoImportIsRefreshingProvider(false));
      dispatch(setRepoImportPendingAction(null));
      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState: {
            ...currentState,
            status: "connect-required",
            message: currentState.message || `Connect ${getRepositoryProviderLabel(provider)} to refresh your authorized repositories.`,
            redirectUrl: null,
            resolvedAt: Date.now(),
          },
        }),
      );
      liveRefreshAttemptRef.current = 0;
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      const request = {
        limit: deferredSearchValue.length > 0 ? null : visibleLimit,
        query: deferredSearchValue,
      };

      liveRefreshAttemptRef.current = attempt + 1;

      const nextState = await loadProviderState(provider, {
        ...request,
        installationId: provider === "github" ? searchParams.get("installation_id") : null,
        force: true,
      });

      if (cancelled) {
        return;
      }

      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState,
        }),
      );

      if (nextState.status === "ready" || nextState.status === "error" || nextState.status === "connect-required") {
        dispatch(setRepoImportIsRefreshingProvider(false));
        dispatch(setRepoImportPendingAction(null));
        liveRefreshAttemptRef.current = 0;
      }
    }, attempt === 0 ? 400 : 1000);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [
    deferredSearchValue,
    dispatch,
    hasResolvedInitialProvider,
    provider,
    providerStates,
    searchParams,
    visibleLimit,
  ]);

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
          nextState = await loadProviderState(providerToRecover, { ...request, installationId: searchParams.get("installation_id") });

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
          skipNextSelectedRefreshRef.current = true;
        }

        dispatch(setRepoImportIsRefreshingProvider(false));
        dispatch(setRepoImportPendingAction(null));
      }

      void refreshProviderAfterReturn();

      return () => {
        cancelled = true;
      };
    }

    // Auto-redirect is disabled per user request to ensure manual control.
    if (!redirectUrl) {
      return;
    }
    // We keep the logic but comment out the actual redirect or just return.
    return;
  }, [autoConnectProvider, dispatch, providerStates, searchParams]);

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
      console.log(`Starting connection flow for ${provider} with accessLevel: ${accessLevel}`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ accessLevel }),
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

      console.log(`Redirecting to: ${redirectUrl}`);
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
      dispatch(setRepoImportSelectedRepository(repository));
      dispatch(setProjectSetupRepository(repositoryUrl));
      dispatch(setProjectSetupMonolithBranch(repository.defaultBranch || "main"));
      dispatch(resetProjectSetupMonolithDeployment());

      if (!projectName.trim()) {
        dispatch(setProjectSetupProjectName(suggestProjectName(repository)));
      }
      setPendingRepositoryKey(null);
    }, 550);
  }

  function handleClearSelectedRepository() {
    dispatch(setRepoImportSelectedRepository(null));
    dispatch(setProjectSetupRepository(""));
    dispatch(setProjectSetupMonolithBranch(""));
    dispatch(resetProjectSetupMonolithDeployment());
  }

  function handleRefreshProvider() {
    void handleConnectProvider("private");
  }

  function handleLoadMoreRepositories() {
    dispatch(setRepoImportPendingAction("more"));
    dispatch(incrementRepoImportVisibleLimit(initialRepositoryLimit));
  }

  async function handleDisconnectProvider() {
    try {
      const confirmMessage = `Are you sure you want to disconnect ${getRepositoryProviderLabel(provider)}? This will remove your access to these repositories until you connect again.`;
      if (!window.confirm(confirmMessage)) {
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

      toast.success(`Successfully disconnected ${getRepositoryProviderLabel(provider)}.`);
      dispatch(clearRepoImportProviderCache(provider));
      dispatch(setRepoImportSelectedRepository(null));
      
      // Refresh the state to show the connect button
      const nextState = await loadProviderState(provider, {
        limit: initialRepositoryLimit,
        query: "",
        installationId: provider === "github" ? searchParams.get("installation_id") : null,
      });
      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState,
        }),
      );
    } catch (err) {
      console.error("Disconnect error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to disconnect provider.");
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
          title="Import Repository"
          description="Pick one monolith repository first, then move through configure and deploy just like the database flow."
          currentStep={1}
          steps={monolithFlowSteps}
        />

        <div
          className="flex flex-col gap-3 w-full flex-1 min-h-0 overflow-hidden"
          style={{
            padding: "12px 16px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          }}
        >
          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            <label className="relative grid" ref={providerMenuRef}>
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
                    fontSize: 18,
                    lineHeight: 1,
                  }}
                >
                  {getRepositoryProviderLabel(provider)}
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
                    "linear-gradient(180deg, transparent, color-mix(in srgb, var(--dashboard-border) 76%, white 24%), transparent)",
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
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 94%, white 6%), color-mix(in srgb, var(--dashboard-panel) 86%, black 14%))",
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
                  aria-label="Repository provider"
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
                            {getRepositoryProviderLabel(option)}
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
                              ? "Browse GitHub repositories"
                              : "Browse GitLab repositories"}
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
                placeholder="Search repositories"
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


          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1">
              <strong
                className="type-body-strong"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
              >
              </strong>
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                {activeState.message || ""}
              </span>
            </div>

            {selectedRepository ? (
              <span
                className="min-h-8.5 inline-flex items-center justify-center gap-1.5 type-caption weight-bold"
                style={{
                  padding: "0 8px 0 12px",
                  borderRadius: borderRadius.lg,
                  border:
                    "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                  lineHeight: 1,
                }}
              >
                <Check size={12} />
                {buildSelectionLabel(selectedRepository)} selected
                <button
                  type="button"
                  aria-label="Clear selected repository"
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
          </div>

          <div className="grid gap-3">

            <RepositoryBrowser
              activeState={activeState}
              canLoadMoreRepositories={canLoadMoreRepositories}
              deferredSearchValue={deferredSearchValue}
              isLoadingMoreRepositories={isLoadingMoreRepositories}
              isSearching={isSearchingAllRepositories}
              loadMoreSummary={loadMoreSummary}
              pendingImportRepositoryKey={pendingRepositoryKey}
              provider={provider}
              selectedRepositoryKeys={selectedRepositoryKeys}
              repositoryLimitStep={initialRepositoryLimit}
              onRefresh={handleRefreshProvider}
              onDisconnect={handleDisconnectProvider}
              onConnectProvider={handleConnectProvider}
              onLoadMore={handleLoadMoreRepositories}
              onRepositoryAction={handleSelectRepository}
              hideFooterActions={false}
              importModeLabel={{ added: "Selected", add: "Select" }}
            />


            {!isInitialLoading &&
            (activeState.status === "connect-required" ||
              activeState.status === "connecting" ||
              activeState.status === "auto-connect") ? (
              <div
                className="grid gap-3.5"
                style={{
                  padding: "20px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                }}
              >
                <div className="grid gap-2">
                  <span
                    className="w-10.5 h-10.5 inline-flex items-center justify-center"
                    style={{
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      color: "var(--dashboard-accent)",
                      background: "var(--dashboard-panel)",
                    }}
                  >
                    <Link2 size={18} />
                  </span>
                  <div className="grid gap-1.25">
                    <strong
                      className="type-body-strong"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 16,
                      }}
                    >
                      Connect {getRepositoryProviderLabel(provider)}
                    </strong>
                    <span
                      className="type-body-sm"
                      style={{
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {activeState.status === "auto-connect"
                        ? `Connecting ${getRepositoryProviderLabel(provider)} automatically for this login.`
                        : activeState.message ||
                          `Connect ${getRepositoryProviderLabel(provider)} first, then we’ll load repositories here automatically.`}
                    </span>
                  </div>
                </div>

                <button
                  className="min-h-10.5 inline-flex items-center justify-center gap-2 type-button"
                  type="button"
                  onClick={() => {
                    handleConnectProvider("private");
                  }}
                  disabled={isProviderConnecting}
                  style={{
                    padding: "0 16px",
                    borderRadius: borderRadius.lg,
                    border: "none",
                    color: "#ffffff",
                    backgroundImage:
                      "linear-gradient(135deg, var(--primary), var(--secondary))",
                    boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                    cursor: isProviderConnecting ? "wait" : "pointer",
                  }}
                >
                  {isProviderConnecting ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : null}
                  {activeState.status === "auto-connect"
                    ? "Connecting..."
                    : activeState.status === "connecting"
                      ? "Redirecting..."
                      : `Connect ${getRepositoryProviderLabel(provider)}`}
                </button>
              </div>
            ) : null}

            {!isInitialLoading && activeState.status === "error" ? (
              <div
                className="grid gap-2.5"
                style={{
                  padding: "20px 18px",
                  borderRadius: borderRadius.lg,
                  border:
                    "1px solid color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
                  background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
                }}
              >
                <div
                  className="flex items-center gap-2"
                  style={{
                    color: "#ff6b6b",
                  }}
                >
                  <ShieldAlert size={18} />
                  <strong
                    className="type-body-strong"
                    style={{
                      fontSize: 15,
                    }}
                  >
                    {isProviderNotConfigured
                      ? `Enable ${getRepositoryProviderLabel(provider)} first`
                      : `${getRepositoryProviderLabel(provider)} needs attention`}
                  </strong>
                </div>
                <span
                  className="type-body-sm"
                  style={{
                    color: "var(--dashboard-text)",
                  }}
                >
                  {activeState.message ||
                    `We couldn’t load ${getRepositoryProviderLabel(provider)} repositories right now.`}
                </span>
              </div>
            ) : null}
          </div>

          <div
            className="flex items-center justify-end gap-3 flex-wrap mt-auto"
            style={{
              paddingTop: 10,
              borderTop: "1px solid var(--dashboard-border-soft)",
            }}
          >
            {activeState.status === "ready" && activeState.totalCount > 0 && (
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted)",
                  marginRight: "auto",
                  fontWeight: fontWeights.semibold,
                }}
              >
                {visibleRepositoryCount} / {activeState.totalCount}
              </span>
            )}
            {canLoadMoreRepositories && (
              <button
                type="button"
                disabled={isLoadingMoreRepositories}
                onClick={handleLoadMoreRepositories}
                className="min-h-9 inline-flex items-center justify-center gap-2 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[13px] font-bold text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) transition-all active:scale-95 disabled:opacity-50"
              >
                {isLoadingMoreRepositories ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  "Show more repositories"
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                router.push("/project/new/setup?architecture=monolith");
              }}
              disabled={!selectedRepository}
              className="min-h-9 inline-flex items-center justify-center gap-2"
              style={{
                padding: "0 18px",
                borderRadius: borderRadius.lg,
                border: "none",
                color: "#fff7ed",
                backgroundImage:
                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                cursor: selectedRepository ? "pointer" : "not-allowed",
                opacity: selectedRepository ? 1 : 0.7,
                fontSize: 13,
                fontWeight: fontWeights.bold,
              }}
            >
              Continue
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
