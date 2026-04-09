"use client";

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  FolderGit2,
  GitBranch,
  Link2,
  LoaderCircle,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { isGitProviderNotConfiguredMessage } from "@/lib/git-provider-sync";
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
import { fontWeights, typography } from "@/styles/typography";

type RepositoryImportRouteResponse = {
  status: "ready" | "connect-required" | "auto-connect" | "error";
  repositories: RepositoryListItem[];
  message?: string;
  redirectUrl?: string;
  totalCount?: number;
  hasMore?: boolean;
};

const providers: ProviderKey[] = ["github", "gitlab"];
const providerPreferenceStorageKey = "a8s-preferred-repo-provider";
const initialRepositoryLimit = 5;
const repositoryLimitStep = 5;
const repositoryListMaxHeight = "min(48vh, 340px)";
const frontendRepoCacheTtlMs = 1000 * 60 * 2;
const inFlightProviderStateLoads = new Map<string, Promise<ProviderImportState>>();

function buildProviderStateLoadKey(
  provider: ProviderKey,
  limit: number | null,
  query: string,
) {
  return buildRepoImportRequestCacheKey(provider, limit, query);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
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
  }: {
    limit: number | null;
    query: string;
  },
): Promise<ProviderImportState> {
  const requestKey = buildProviderStateLoadKey(provider, limit, query);
  const normalizedQuery = normalizeRepoImportQuery(query);
  const existingLoad = inFlightProviderStateLoads.get(requestKey);
  if (existingLoad) {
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

      const response = await fetch(
        `/api/git-integrations/${provider}?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );
      const payload = await response.json().catch(() => null);

      if (
        response.ok
        && payload
        && typeof payload === "object"
        && "status" in payload
        && "repositories" in payload
        && Array.isArray(payload.repositories)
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
        requestQuery: normalizedQuery,
        requestLimit: limit,
        resolvedAt: Date.now(),
      };
    } finally {
      if (loadPromise && inFlightProviderStateLoads.get(requestKey) === loadPromise) {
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

  return [preferredProvider, ...providers.filter((provider) => provider !== preferredProvider)];
}

function readPreferredProvider() {
  if (typeof window === "undefined") {
    return null;
  }

  const storedProvider = window.localStorage.getItem(providerPreferenceStorageKey);
  return storedProvider === "github" || storedProvider === "gitlab"
    ? storedProvider
    : null;
}

function persistPreferredProvider(provider: ProviderKey) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(providerPreferenceStorageKey, provider);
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
  const readyProvider = providers.find(
    (provider) => states[provider].status === "ready" || states[provider].status === "auto-connect",
  );
  if (readyProvider) {
    return readyProvider;
  }

  const connectRequiredProvider = providers.find(
    (provider) => states[provider].status === "connect-required",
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
  if (!state.resolvedAt || Date.now() - state.resolvedAt > frontendRepoCacheTtlMs) {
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

export function MonolithProjectSetupContent() {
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
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] = useState<ProviderKey | null>(null);
  const deferredSearchValue = useDeferredValue(searchValue.trim());
  const providerMenuRef = useRef<HTMLLabelElement | null>(null);
  const providerStatesRef = useRef(providerStates);
  const requestCacheRef = useRef(requestCache);
  const hasRecoveredAutoConnectAttemptRef = useRef(false);
  const skipNextSelectedRefreshRef = useRef(
    hasResolvedInitialProvider,
  );
  const skipNextSearchPaginationRefreshRef = useRef(false);

  useEffect(() => {
    providerStatesRef.current = providerStates;
  }, [providerStates]);

  useEffect(() => {
    requestCacheRef.current = requestCache;
  }, [requestCache]);

  useEffect(() => {
    dispatch(
      pruneRepoImportRequestCache({
        maxAgeMs: frontendRepoCacheTtlMs,
      }),
    );
  }, [dispatch]);

  const activeState = providerStates[provider];
  const activeRepositories = activeState.repositories;
  const isProviderNotConfigured = isGitProviderNotConfiguredMessage(activeState.message);
  const visibleRepositories = useMemo(
    () =>
      activeState.status === "ready"
        ? activeRepositories.slice(0, visibleLimit)
        : [],
    [activeRepositories, activeState.status, visibleLimit],
  );
  const autoConnectProvider = providers.find(
    (candidateProvider) => providerStates[candidateProvider].status === "auto-connect",
  );
  const isInitialLoading =
    activeState.status === "loading"
    && activeRepositories.length === 0
    && !hasResolvedInitialProvider;
  const isProviderConnecting =
    activeState.status === "connecting" || activeState.status === "auto-connect";
  const isSearchingAllRepositories = pendingAction === "search" && isRefreshingProvider;
  const isLoadingMoreRepositories = pendingAction === "more" && isRefreshingProvider;
  const visibleRepositoryCount =
    activeState.status === "ready" ? visibleRepositories.length : 0;
  const canLoadMoreRepositories =
    activeState.status === "ready" && activeState.totalCount > visibleRepositoryCount;
  const repositoryCountLabel = useMemo(() => {
    if (activeState.status !== "ready") {
      return null;
    }

    if (activeState.totalCount === 0) {
      return "0 repositories";
    }

    if (canLoadMoreRepositories) {
      return `Showing ${visibleRepositoryCount} of ${activeState.totalCount}`;
    }

    return `${activeState.totalCount} repositories`;
  }, [activeState.status, activeState.totalCount, canLoadMoreRepositories, visibleRepositoryCount]);
  const hasVisibleRepositories =
    activeState.status === "ready" && visibleRepositoryCount > 0;
  const loadMoreSummary = hasVisibleRepositories
    ? deferredSearchValue.length > 0
      ? `Showing ${visibleRepositoryCount} of ${activeState.totalCount} matching repositories`
      : canLoadMoreRepositories
        ? `Showing ${visibleRepositoryCount} of ${activeState.totalCount} repositories`
        : `Showing all ${activeState.totalCount} repositories`
    : null;
  const compactFieldStyle = {
    minHeight: 40,
    width: "100%",
    borderRadius: 12,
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
    border: "1px solid color-mix(in srgb, var(--dashboard-border) 76%, #7a5434 24%)",
    borderRadius: 18,
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, #312115 10%), color-mix(in srgb, var(--dashboard-panel-soft) 94%, black 6%))",
    boxShadow:
      "inset 0 1px 0 color-mix(in srgb, white 7%, transparent), 0 14px 26px color-mix(in srgb, black 6%, transparent)",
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
    borderRadius: 24,
    border: "1px solid color-mix(in srgb, var(--dashboard-border) 78%, white 22%)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 88%, #090909 12%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, #101010 18%) 100%)",
    boxShadow: "0 24px 48px color-mix(in srgb, var(--dashboard-shadow) 88%, transparent)",
    backdropFilter: "blur(18px)",
    display: "grid",
    gap: 8,
    zIndex: 20,
    boxSizing: "border-box" as const,
    overflow: "hidden",
  };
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
      dispatch(setRepoImportPendingAction("initial"));
      dispatch(setRepoImportIsRefreshingProvider(true));

      const preferredProvider = readPreferredProvider() ?? provider;
      let nextStates = cloneProviderStates(createLoadingProviderStates());

      dispatch(setRepoImportProviderStates(nextStates));

      for (const candidateProvider of createProviderOrder(preferredProvider)) {
        const request = {
          limit: initialRepositoryLimit,
          query: "",
        };
        const cachedState = resolveFreshCachedProviderState(
          requestCacheRef.current,
          candidateProvider,
          request,
        );
        const nextState = cachedState
          ?? await loadProviderState(candidateProvider, request);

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

        if (nextState.status === "ready" || nextState.status === "auto-connect") {
          break;
        }
      }

      if (cancelled) {
        return;
      }

      const nextProvider = resolveVisibleProvider(nextStates, preferredProvider);

      if (nextStates[nextProvider].status === "ready") {
        persistPreferredProvider(nextProvider);
      }

      dispatch(setRepoImportProvider(nextProvider));
      dispatch(setRepoImportProviderStates(nextStates));
      skipNextSelectedRefreshRef.current = true;
      dispatch(setRepoImportHasResolvedInitialProvider(true));
      dispatch(setRepoImportIsRefreshingProvider(false));
      dispatch(setRepoImportPendingAction(null));
    }

    void resolveInitialProvider();

    return () => {
      cancelled = true;
    };
  }, [dispatch, hasResolvedInitialProvider, provider]);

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
  }, [dispatch, pathname, provider, providerCallbackErrorMessage, router, searchParams]);

  useEffect(() => {
    if (!hasResolvedInitialProvider) {
      return;
    }

    if (
      skipNextSelectedRefreshRef.current
      && visibleLimit === initialRepositoryLimit
      && deferredSearchValue.length === 0
    ) {
      skipNextSelectedRefreshRef.current = false;
      return;
    }

    if (
      deferredSearchValue.length > 0
      && skipNextSearchPaginationRefreshRef.current
    ) {
      skipNextSearchPaginationRefreshRef.current = false;
      return;
    }

    let cancelled = false;

    async function refreshSelectedProvider() {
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

      const cachedState = resolveFreshCachedProviderState(
        requestCacheRef.current,
        provider,
        request,
      );
      const nextState = cachedState ?? await loadProviderState(provider, request);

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

      const nextStates = {
        ...providerStatesRef.current,
        [provider]: nextState,
      };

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
  }, [deferredSearchValue, dispatch, hasResolvedInitialProvider, provider, visibleLimit]);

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

    const didAttemptAutoConnect = window.sessionStorage.getItem(attemptStorageKey) === "done";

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
          nextState = await loadProviderState(providerToRecover, request);

          if (cancelled) {
            return;
          }

          if (
            nextState.status !== "auto-connect"
            && nextState.status !== "connecting"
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

    if (!redirectUrl) {
      return;
    }

    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(attemptStorageKey, "done");
      window.location.assign(redirectUrl);
    }
  }, [autoConnectProvider, dispatch, providerStates]);

  async function handleConnectProvider() {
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
      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "POST",
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractErrorMessage(
          payload,
          `Failed to connect ${getRepositoryProviderLabel(provider)}.`,
        );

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
        payload
        && typeof payload === "object"
        && "url" in payload
        && typeof payload.url === "string"
          ? payload.url.trim()
          : "";

      if (!redirectUrl) {
        dispatch(
          updateRepoImportProviderState({
            provider,
            nextState: {
              ...providerStatesRef.current[provider],
              status: "error",
              message: `A ${getRepositoryProviderLabel(provider)} redirect URL was not returned.`,
              redirectUrl: null,
            },
          }),
        );
        return;
      }

      window.location.assign(redirectUrl);
    } catch {
      dispatch(
        updateRepoImportProviderState({
          provider,
          nextState: {
            ...providerStatesRef.current[provider],
            status: "error",
            message: `Could not connect ${getRepositoryProviderLabel(provider)} right now.`,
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
    dispatch(setRepoImportSelectedRepository(repository));
  }

  return (
    <section
      style={{
        display: "grid",
        gap: 10,
        width: "100%",
      }}
    >
      <article
        style={{
          display: "grid",
          gap: 16,
          width: "100%",
        }}
      >
        <div
          style={{
            display: "grid",
            gap: 16,
            paddingBottom: 6,
            borderBottom: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Link
                href="/project/new"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textDecoration: "none",
                  color: "var(--dashboard-muted-strong)",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={16} />
              </Link>
              <h1
                style={{
                  ...typography.title,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(28px, 4vw, 40px)",
                  lineHeight: 1.05,
                }}
              >
                Import Repository
              </h1>
            </div>
              <span
                style={{
                  minHeight: 34,
                  padding: "0 12px",
                  borderRadius: 999,
                  border: "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  width: "fit-content",
                  ...typography.caption,
                  fontWeight: fontWeights.bold,
                  lineHeight: 1,
                }}
              >
                <Sparkles size={14} />
                Monolithic setup
              </span>
            </div>

            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
                maxWidth: 760,
              }}
            >
              Pick one repo to start this monolithic project.
            </p>
          </div>

        <div
          style={{
            display: "grid",
            gap: 12,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              gap: 14,
            }}
          >
            <label
              style={{
                position: "relative",
                display: "grid",
              }}
              ref={providerMenuRef}
            >
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={providerMenuOpen}
                onClick={() => setProviderMenuOpen((current) => !current)}
                style={{
                  ...providerFieldStyle,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  textAlign: "left",
                  border: providerMenuOpen
                    ? "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)"
                    : providerFieldStyle.border,
                  boxShadow: providerMenuOpen
                    ? "inset 0 1px 0 color-mix(in srgb, white 7%, transparent), 0 0 0 4px color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent), 0 14px 26px color-mix(in srgb, black 6%, transparent)"
                    : providerFieldStyle.boxShadow,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    color: "var(--dashboard-text)",
                    ...typography.bodyStrong,
                    fontSize: 18,
                    lineHeight: 1,
                  }}
                >
                  {getRepositoryProviderLabel(provider)}
                </span>
              </button>

              <span
                style={{
                  position: "absolute",
                  insetInlineStart: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                }}
              >
                <RepoProviderMark provider={provider} compact />
              </span>

              <span
                style={{
                  position: "absolute",
                  insetInlineStart: 47,
                  top: 9,
                  bottom: 9,
                  width: 1,
                  background:
                    "linear-gradient(180deg, transparent, color-mix(in srgb, var(--dashboard-border) 76%, white 24%), transparent)",
                  pointerEvents: "none",
                }}
              />

              <span
                style={{
                  position: "absolute",
                  insetInlineEnd: 9,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  border: "1px solid color-mix(in srgb, var(--dashboard-border) 72%, white 28%)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 94%, white 6%), color-mix(in srgb, var(--dashboard-panel) 86%, black 14%))",
                  boxShadow: "inset 0 1px 0 color-mix(in srgb, white 10%, transparent)",
                  color: "var(--dashboard-muted-strong)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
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
                          display: "grid",
                          gridTemplateColumns: "auto minmax(0, 1fr) auto",
                          alignItems: "center",
                          gap: 12,
                          padding: "12px 12px",
                          width: "100%",
                          borderRadius: 18,
                          border: `1px solid ${
                            active
                              ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                              : hovered
                                ? "color-mix(in srgb, var(--dashboard-border) 82%, white 18%)"
                                : "transparent"
                          }`,
                          background: active
                            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 68%, var(--dashboard-panel) 32%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)"
                            : hovered
                              ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 92%, white 8%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
                              : "transparent",
                          color: "var(--dashboard-text)",
                          cursor: "pointer",
                          textAlign: "left",
                          boxSizing: "border-box",
                        }}
                      >
                        <RepoProviderMark provider={option} compact />
                        <div
                          style={{
                            display: "grid",
                            gap: 3,
                            minWidth: 0,
                          }}
                        >
                          <span
                            style={{
                              ...typography.bodyStrong,
                              fontSize: 14,
                              lineHeight: 1.1,
                              color: "var(--dashboard-text)",
                            }}
                          >
                            {getRepositoryProviderLabel(option)}
                          </span>
                          <span
                            style={{
                              ...typography.caption,
                              color: active ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
                              textTransform: "none",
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
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 999,
                              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 26%, transparent)",
                              background: "var(--dashboard-panel)",
                              color: "var(--dashboard-accent)",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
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

            <label
              style={{
                position: "relative",
                display: "grid",
              }}
            >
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
                style={{
                  position: "absolute",
                  insetInlineStart: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--dashboard-muted)",
                  pointerEvents: "none",
                }}
              >
                <Search size={16} />
              </span>
            </label>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "grid", gap: 4 }}>
              <strong
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
              >
                {getRepositoryProviderLabel(provider)} repositories
              </strong>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                {isInitialLoading
                  ? "Checking your active Git connection."
                  : isLoadingMoreRepositories
                    ? `Loading ${repositoryLimitStep} more ${getRepositoryProviderLabel(provider)} repositories...`
                    : isSearchingAllRepositories
                      ? `Searching across all ${getRepositoryProviderLabel(provider)} repositories...`
                  : isRefreshingProvider && activeRepositories.length > 0
                    ? "Showing cached results while refreshing the current provider."
                    : activeState.status === "ready"
                      ? repositoryCountLabel || "Repository list ready."
                      : activeState.status === "auto-connect"
                        ? `Connecting ${getRepositoryProviderLabel(provider)} automatically.`
                        : activeState.message || `Pick a ${getRepositoryProviderLabel(provider)} repository to continue.`}
              </span>
            </div>

            {selectedRepository ? (
              <span
                style={{
                  minHeight: 34,
                  padding: "0 12px",
                  borderRadius: 999,
                  border: "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  ...typography.caption,
                  fontWeight: fontWeights.bold,
                  lineHeight: 1,
                }}
              >
                <Check size={12} />
                {buildSelectionLabel(selectedRepository)} selected
              </span>
            ) : null}
          </div>

          <div
            style={{
              display: "grid",
              gap: 12,
            }}
          >
            {isInitialLoading ? (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "26px 18px",
                  justifyItems: "center",
                  textAlign: "center",
                }}
              >
                <span
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 16,
                    border: "1px solid var(--dashboard-border)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <LoaderCircle size={20} className="animate-spin" />
                </span>
                <div style={{ display: "grid", gap: 6 }}>
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      fontSize: 15,
                    }}
                  >
                    Loading repositories
                  </strong>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    We’re checking which Git provider should feed this monolithic project.
                  </span>
                </div>
              </div>
            ) : null}

            {!isInitialLoading && activeState.status === "ready" && activeRepositories.length > 0 ? (
              <>
                <div
                  style={{
                    display: "grid",
                    gap: 4,
                    maxHeight: repositoryListMaxHeight,
                    overflowY: visibleRepositoryCount > initialRepositoryLimit ? "auto" : "visible",
                    paddingLeft: 10,
                    paddingRight: visibleRepositoryCount > initialRepositoryLimit ? 14 : 10,
                    alignContent: "start",
                    boxSizing: "border-box",
                  }}
                >
                  {visibleRepositories.map((repository) => {
                    const repositoryLabel = buildSelectionLabel(repository);
                    const repositoryUrl =
                      repository.htmlUrl
                      || buildRepositoryUrl(repository.provider, repositoryLabel);
                    const isSelected =
                      selectedRepository?.provider === repository.provider
                      && selectedRepository?.id === repository.id
                      && selectedRepository?.name === repository.name;

                    return (
                      <div
                        key={`${repository.provider}:${repository.id ?? repositoryLabel}`}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          gap: 12,
                          alignItems: "center",
                          padding: "8px 0",
                          borderRadius: 0,
                          border: "none",
                          borderBottom: `1px solid ${
                            isSelected
                              ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                              : "var(--dashboard-border)"
                          }`,
                          background: isSelected
                            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 62%, transparent) 0%, transparent 100%)"
                            : "transparent",
                        }}
                      >
                        <div
                          style={{
                            display: "grid",
                            gap: 6,
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              minWidth: 0,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: 999,
                                background:
                                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                                flexShrink: 0,
                              }}
                            />

                            <strong
                              style={{
                                ...typography.bodyStrong,
                                color: "var(--dashboard-text)",
                                fontSize: 15,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                minWidth: 0,
                              }}
                              title={repositoryLabel}
                            >
                              {repositoryLabel}
                            </strong>

                            <a
                              href={repositoryUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                textDecoration: "none",
                                color: "var(--dashboard-muted)",
                                ...typography.caption,
                              }}
                            >
                              Open
                              <ArrowUpRight size={12} />
                            </a>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 7,
                                minHeight: 24,
                                padding: "0 8px",
                                borderRadius: 999,
                                border: "1px solid var(--dashboard-border)",
                                background: "var(--dashboard-panel)",
                                color: "var(--dashboard-text)",
                                ...typography.caption,
                                lineHeight: 1,
                              }}
                            >
                              <GitBranch size={12} />
                              {repository.defaultBranch || "No default branch"}
                            </span>

                            <span
                              style={{
                                ...typography.caption,
                                color: "var(--dashboard-muted)",
                              }}
                            >
                              {repository.privateRepo ? "Private repository" : "Public repository"}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectRepository(repository)}
                          style={{
                            minHeight: 30,
                            padding: "0 12px",
                            border: "none",
                            borderRadius: 12,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 8,
                            color: "#fff7ed",
                            backgroundImage: isSelected
                              ? "linear-gradient(135deg, color-mix(in srgb, var(--secondary) 90%, white 10%), var(--secondary))"
                              : "linear-gradient(135deg, var(--primary), var(--secondary))",
                            boxShadow: "0 10px 20px rgb(255 106 24 / 0.16)",
                            cursor: "pointer",
                            ...typography.button,
                            fontSize: 12,
                          }}
                        >
                          {isSelected ? "Imported" : "Import"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    padding: "10px 0 2px",
                    borderTop: "1px solid var(--dashboard-border)",
                  }}
                >
                  <div style={{ display: "grid", gap: 4 }}>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-text)",
                        fontWeight: fontWeights.semibold,
                      }}
                    >
                      {loadMoreSummary}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {isLoadingMoreRepositories
                        ? "Pulling the next batch now. The list will expand as soon as it finishes."
                        : deferredSearchValue.length > 0
                          ? "Showing the first matches first. Load more if you need the rest."
                          : canLoadMoreRepositories
                            ? "Load the next batch only when you need it, so this screen stays fast."
                            : "You’ve reached the end of the repository list for this provider."}
                    </span>
                  </div>

                  {canLoadMoreRepositories ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (deferredSearchValue.length > 0) {
                          skipNextSearchPaginationRefreshRef.current = true;
                        } else {
                          dispatch(setRepoImportPendingAction("more"));
                        }
                        startTransition(() => {
                          dispatch(incrementRepoImportVisibleLimit(repositoryLimitStep));
                        });
                      }}
                      disabled={isLoadingMoreRepositories}
                      style={{
                        minHeight: 40,
                        padding: "0 16px",
                        borderRadius: 14,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        cursor: isLoadingMoreRepositories ? "wait" : "pointer",
                        opacity: isLoadingMoreRepositories ? 0.84 : 1,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        ...typography.button,
                      }}
                    >
                      {isLoadingMoreRepositories ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : null}
                      {isLoadingMoreRepositories ? "Loading more..." : `Load ${repositoryLimitStep} more`}
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}

            {!isInitialLoading && activeState.status === "ready" && activeRepositories.length === 0 ? (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "24px 18px",
                  justifyItems: "center",
                  textAlign: "center",
                }}
              >
                <span
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    border: "1px solid var(--dashboard-border)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <FolderGit2 size={20} />
                </span>
                <div style={{ display: "grid", gap: 6 }}>
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      fontSize: 15,
                    }}
                  >
                    No repositories found
                  </strong>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {deferredSearchValue.length > 0
                      ? "Try a different search term or clear the filter to see more repositories."
                      : "This provider is connected, but there are no repositories available right now."}
                  </span>
                </div>
              </div>
            ) : null}

            {!isInitialLoading
            && (
              activeState.status === "connect-required"
              || activeState.status === "connecting"
              || activeState.status === "auto-connect"
            ) ? (
              <div
                style={{
                  display: "grid",
                  gap: 14,
                  padding: "20px 18px",
                  borderRadius: 18,
                  border: "1px solid var(--dashboard-border)",
                  background: "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                }}
              >
                <div style={{ display: "grid", gap: 8 }}>
                  <span
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 14,
                      border: "1px solid var(--dashboard-border)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--dashboard-accent)",
                      background: "var(--dashboard-panel)",
                    }}
                  >
                    <Link2 size={18} />
                  </span>
                  <div style={{ display: "grid", gap: 5 }}>
                    <strong
                      style={{
                        ...typography.bodyStrong,
                        color: "var(--dashboard-text)",
                        fontSize: 16,
                      }}
                    >
                      Connect {getRepositoryProviderLabel(provider)}
                    </strong>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {activeState.status === "auto-connect"
                        ? `Connecting ${getRepositoryProviderLabel(provider)} automatically for this login.`
                        : activeState.message
                          || `Connect ${getRepositoryProviderLabel(provider)} first, then we’ll load repositories here automatically.`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handleConnectProvider();
                  }}
                  disabled={isProviderConnecting}
                  style={{
                    minHeight: 42,
                    padding: "0 16px",
                    border: "none",
                    borderRadius: 14,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    color: "#ffffff",
                    backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
                    boxShadow: "0 10px 22px rgb(255 106 24 / 0.16)",
                    cursor: isProviderConnecting ? "wait" : "pointer",
                    ...typography.button,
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
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "20px 18px",
                  borderRadius: 18,
                  border: "1px solid color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
                  background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    color: "#ff6b6b",
                  }}
                >
                  <ShieldAlert size={18} />
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      fontSize: 15,
                    }}
                  >
                    {isProviderNotConfigured
                      ? `Enable ${getRepositoryProviderLabel(provider)} first`
                      : `${getRepositoryProviderLabel(provider)} needs attention`}
                  </strong>
                </div>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {activeState.message
                    || `We couldn’t load ${getRepositoryProviderLabel(provider)} repositories right now.`}
                </span>
              </div>
            ) : null}
          </div>

        </div>
      </article>
    </section>
  );
}
