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
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { getResponsiveTitleTypography } from "@/styles/typography";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { PrivateRepositoryAccessModal } from "@/components/projects/PrivateRepositoryAccessModal";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { borderRadius } from "@/styles/border";
import { useAppSelector } from "@/hooks/useAppSelector";
import { isGitProviderNotConfiguredMessage } from "@/lib/git-provider-sync";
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
import {
  setProjectSetupProjectName,
  setProjectSetupRepository,
} from "@/store/slices/project-setup-slice";
import { fontWeights, typography } from "@/styles/typography";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";

const providers: ProviderKey[] = ["github", "gitlab"];
const initialRepositoryLimit = 5;
const repositoryLimitStep = 5;
const repositoryListMaxHeight = "clamp(460px, 62vh, 470px)";
const frontendRepoCacheTtlMs = 1000 * 60 * 2;
const inFlightProviderStateLoads = new Map<
  string,
  Promise<ProviderImportState>
>();

function buildProviderStateLoadKey(
  provider: ProviderKey,
  limit: number | null,
  query: string,
) {
  return buildRepoImportRequestCacheKey(provider, limit, query);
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
  const readyProvider = providers.find(
    (provider) =>
      states[provider].status === "ready" ||
      states[provider].status === "auto-connect",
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

type MonolithDeployResponse = {
  projectId: string;
  name: string;
  status: string;
  repoProvider?: string;
  autoDeployEnabled?: boolean;
  deployUrl?: string;
  queueUrl?: string;
  queueItemId?: string | number;
  jenkinsJobName?: string;
  webhook?: {
    url?: string;
    events?: string;
    secret?: string;
  };
};

type JenkinsStreamMessage = {
  type?: "open" | "queued" | "log" | "heartbeat" | "done" | "error";
  job?: string;
  build?: number;
  queueItemId?: number;
  offset?: number;
  chunk?: string;
  timestamp?: string;
  message?: string;
  detail?: string;
};

type JenkinsWsTokenResponse = {
  token?: string;
  wsBaseUrl?: string;
  message?: string;
};

const defaultStreamStatus = "No active deployment stream.";

function parsePositiveInteger(value: unknown) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function resolveJenkinsJobName(jobName: string | null | undefined) {
  return jobName?.trim() || "deploy-pipeline";
}

function buildJenkinsQueueWsUrl(
  wsBaseUrl: string,
  jobName: string,
  queueItemId: number,
  token: string,
) {
  const endpoint = new URL("/ws/jenkins/logs", wsBaseUrl);
  endpoint.searchParams.set("job", jobName);
  endpoint.searchParams.set("queueItem", String(queueItemId));
  endpoint.searchParams.set("token", token);
  return endpoint.toString();
}

function buildJenkinsSseUrl(jobName: string, buildNumber: number) {
  const endpoint = new URL("/api/jenkins/logs", window.location.origin);
  endpoint.searchParams.set("job", jobName);
  endpoint.searchParams.set("build", String(buildNumber));
  return endpoint.toString();
}

function parseStreamMessage(payload: string) {
  try {
    return JSON.parse(payload) as JenkinsStreamMessage;
  } catch {
    return null;
  }
}

function suggestProjectName(repository: RepositoryListItem) {
  return (buildSelectionLabel(repository).split("/").at(-1) || repository.name)
    .replace(/\.git$/i, "")
    .trim();
}

function MonolithProjectSetupContent() {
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
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] = useState<ProviderKey | null>(null);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [monolithBranch, setMonolithBranch] = useState("");
  const [deployStatus, setDeployStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [deployMessage, setDeployMessage] = useState<string | null>(null);
  const [deployResponse, setDeployResponse] = useState<MonolithDeployResponse | null>(null);
  const [isStreamingLogs, setIsStreamingLogs] = useState(false);
  const [streamStatus, setStreamStatus] = useState(defaultStreamStatus);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamOutput, setStreamOutput] = useState("");
  const [currentQueueItem, setCurrentQueueItem] = useState<number | null>(null);
  const [currentBuildNumber, setCurrentBuildNumber] = useState<number | null>(null);
  const [currentStreamJobName, setCurrentStreamJobName] = useState<string | null>(null);
  const deferredSearchValue = useDeferredValue(searchValue.trim());
  const providerMenuRef = useRef<HTMLLabelElement | null>(null);
  const providerStatesRef = useRef(providerStates);
  const requestCacheRef = useRef(requestCache);
  const hasRecoveredAutoConnectAttemptRef = useRef(false);
  const skipNextSelectedRefreshRef = useRef(hasResolvedInitialProvider);
  const skipNextSearchPaginationRefreshRef = useRef(false);
  const wsStreamRef = useRef<WebSocket | null>(null);
  const sseStreamRef = useRef<EventSource | null>(null);
  const streamLogContainerRef = useRef<HTMLPreElement | null>(null);
  const streamDoneRef = useRef(false);
  const sseFallbackStartedRef = useRef(false);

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

  useEffect(() => {
    if (!streamLogContainerRef.current) {
      return;
    }
    streamLogContainerRef.current.scrollTop = streamLogContainerRef.current.scrollHeight;
  }, [streamOutput]);

  useEffect(() => () => {
    if (wsStreamRef.current) {
      wsStreamRef.current.close(1000, "Page cleanup");
      wsStreamRef.current = null;
    }
    if (sseStreamRef.current) {
      sseStreamRef.current.close();
      sseStreamRef.current = null;
    }
  }, []);

  function closeActiveLogStreams() {
    if (wsStreamRef.current) {
      wsStreamRef.current.close(1000, "Replacing stream");
      wsStreamRef.current = null;
    }
    if (sseStreamRef.current) {
      sseStreamRef.current.close();
      sseStreamRef.current = null;
    }
  }

  function resetStreamState(status = defaultStreamStatus) {
    streamDoneRef.current = false;
    sseFallbackStartedRef.current = false;
    setIsStreamingLogs(false);
    setStreamStatus(status);
    setStreamError(null);
    setStreamOutput("");
    setCurrentQueueItem(null);
    setCurrentBuildNumber(null);
    setCurrentStreamJobName(null);
  }

  async function resolveJenkinsWsToken() {
    const response = await fetch("/api/jenkins/ws-token", {
      method: "GET",
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as JenkinsWsTokenResponse | null;

    if (!response.ok) {
      throw new Error(
        extractErrorMessage(
          payload,
          "Could not authorize Jenkins log stream. Please sign in again.",
        ),
      );
    }

    const token = payload?.token?.trim();
    const wsBaseUrl = payload?.wsBaseUrl?.trim();
    if (!token || !wsBaseUrl) {
      throw new Error("Jenkins stream credentials are missing.");
    }

    return {
      token,
      wsBaseUrl,
    };
  }

  function startSseFallbackStream(jobName: string, buildNumber: number) {
    if (typeof window === "undefined") {
      return;
    }

    if (sseStreamRef.current) {
      return;
    }

    const eventSource = new EventSource(buildJenkinsSseUrl(jobName, buildNumber));
    sseStreamRef.current = eventSource;
    setIsStreamingLogs(true);
    setStreamError(null);
    setStreamStatus(
      `WebSocket disconnected. Continuing via SSE for Jenkins build #${buildNumber}...`,
    );

    eventSource.addEventListener("open", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      if (typeof message?.build === "number") {
        setCurrentBuildNumber(message.build);
      }
      if (typeof message?.job === "string" && message.job.trim()) {
        setCurrentStreamJobName(message.job.trim());
      }
    });

    eventSource.addEventListener("log", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      if (message?.chunk) {
        setStreamOutput((currentValue) => currentValue + message.chunk);
      }
    });

    eventSource.addEventListener("queued", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      if (typeof message?.queueItemId === "number") {
        setCurrentQueueItem(message.queueItemId);
      }
      if (message?.message) {
        setStreamStatus(message.message);
      }
    });

    eventSource.addEventListener("done", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      if (typeof message?.build === "number") {
        setCurrentBuildNumber(message.build);
      }
      streamDoneRef.current = true;
      setIsStreamingLogs(false);
      setStreamError(null);
      setStreamStatus("Build completed.");
      if (sseStreamRef.current === eventSource) {
        eventSource.close();
        sseStreamRef.current = null;
      }
    });

    eventSource.addEventListener("error", () => {
      if (streamDoneRef.current) {
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
        return;
      }

      setIsStreamingLogs(false);
      setStreamStatus("Stream failed.");
      setStreamError("SSE stream failed. Please run deployment again.");
      if (sseStreamRef.current === eventSource) {
        eventSource.close();
        sseStreamRef.current = null;
      }
    });
  }

  function stopLogStreaming() {
    streamDoneRef.current = true;
    closeActiveLogStreams();
    setIsStreamingLogs(false);
    setStreamStatus("Stream stopped.");
  }

  const selectedRepositoryLabel = selectedRepository
    ? buildSelectionLabel(selectedRepository)
    : "";
  const selectedRepositoryUrl = selectedRepository
    ? selectedRepository.htmlUrl
      || buildRepositoryUrl(selectedRepository.provider, selectedRepositoryLabel)
    : "";
  const selectedRepositoryDefaultBranch = selectedRepository?.defaultBranch?.trim() || "main";
  const monolithBranchValue = monolithBranch.trim() || selectedRepositoryDefaultBranch;

  useEffect(() => {
    if (!selectedRepository) {
      return;
    }

    dispatch(setProjectSetupRepository(selectedRepositoryUrl));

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
  const visibleRepositories = useMemo(
    () =>
      activeState.status === "ready"
        ? activeRepositories.slice(0, visibleLimit)
        : [],
    [activeRepositories, activeState.status, visibleLimit],
  );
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
  }, [
    activeState.status,
    activeState.totalCount,
    canLoadMoreRepositories,
    visibleRepositoryCount,
  ]);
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
    borderRadius: borderRadius.lg,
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
    borderRadius: borderRadius.lg,
    border:
      "1px solid color-mix(in srgb, var(--dashboard-border) 78%, white 22%)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 88%, #090909 12%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, #101010 18%) 100%)",
    boxShadow:
      "0 6px 14px color-mix(in srgb, var(--dashboard-shadow) 52%, transparent)",
    backdropFilter: "blur(8px)",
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
        const cachedState = resolveFreshCachedProviderState(
          requestCacheRef.current,
          candidateProvider,
          request,
        );
        const nextState =
          cachedState ?? (await loadProviderState(candidateProvider, request));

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
      const nextState =
        cachedState ?? (await loadProviderState(provider, request));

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
          nextState = await loadProviderState(providerToRecover, request);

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

    if (!redirectUrl) {
      return;
    }

    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(attemptStorageKey, "done");
      window.location.assign(redirectUrl);
    }
  }, [autoConnectProvider, dispatch, providerStates]);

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
      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ accessLevel }),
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
        payload &&
        typeof payload === "object" &&
        "url" in payload &&
        typeof payload.url === "string"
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

  async function startQueueLogStreaming(jobName: string, queueItemId: number) {
    const normalizedJobName = resolveJenkinsJobName(jobName);
    closeActiveLogStreams();
    streamDoneRef.current = false;
    sseFallbackStartedRef.current = false;
    setIsStreamingLogs(true);
    setStreamStatus(`Deployment queued (#${queueItemId}). Waiting for Jenkins build...`);
    setStreamError(null);
    setStreamOutput("");
    setCurrentQueueItem(queueItemId);
    setCurrentBuildNumber(null);
    setCurrentStreamJobName(normalizedJobName);

    let streamToken: string;
    let wsBaseUrl: string;
    try {
      const streamAuth = await resolveJenkinsWsToken();
      streamToken = streamAuth.token;
      wsBaseUrl = streamAuth.wsBaseUrl;
    } catch (error) {
      setIsStreamingLogs(false);
      setStreamStatus("Stream failed.");
      setStreamError(
        error instanceof Error
          ? error.message
          : "Could not resolve Jenkins stream credentials.",
      );
      return;
    }

    const socket = new WebSocket(
      buildJenkinsQueueWsUrl(wsBaseUrl, normalizedJobName, queueItemId, streamToken),
    );
    wsStreamRef.current = socket;
    let activeBuildNumber: number | null = null;

    socket.onmessage = (event: MessageEvent<string>) => {
      const message = parseStreamMessage(event.data);

      if (!message) {
        setStreamOutput((currentValue) => currentValue + event.data);
        return;
      }

      switch (message.type) {
        case "queued":
          if (typeof message.queueItemId === "number") {
            setCurrentQueueItem(message.queueItemId);
          }
          setStreamStatus(message.message || "Still waiting in Jenkins queue...");
          return;
        case "open":
          if (typeof message.build === "number") {
            activeBuildNumber = message.build;
            setCurrentBuildNumber(message.build);
            setStreamStatus(`Streaming Jenkins build #${message.build}...`);
          } else {
            setStreamStatus("Streaming Jenkins logs...");
          }
          return;
        case "log":
          if (message.chunk) {
            setStreamOutput((currentValue) => currentValue + message.chunk);
          }
          return;
        case "heartbeat":
          setStreamStatus((currentValue) =>
            currentValue.startsWith("Streaming Jenkins build")
              ? currentValue
              : "Streaming Jenkins logs...",
          );
          return;
        case "done":
          streamDoneRef.current = true;
          setIsStreamingLogs(false);
          setStreamError(null);
          setStreamStatus("Build completed.");
          if (wsStreamRef.current === socket) {
            wsStreamRef.current = null;
          }
          socket.close(1000, "Log stream completed");
          return;
        case "error":
          streamDoneRef.current = true;
          setIsStreamingLogs(false);
          setStreamStatus("Stream failed.");
          setStreamError(message.detail || message.message || "WebSocket stream failed.");
          if (wsStreamRef.current === socket) {
            wsStreamRef.current = null;
          }
          socket.close(1011, "Log stream failed");
          return;
        default:
          return;
      }
    };

    socket.onerror = () => {
      if (streamDoneRef.current) {
        return;
      }

      if (activeBuildNumber && !sseFallbackStartedRef.current) {
        sseFallbackStartedRef.current = true;
        startSseFallbackStream(normalizedJobName, activeBuildNumber);
        return;
      }

      setIsStreamingLogs(false);
      setStreamStatus("Stream failed.");
      setStreamError("WebSocket stream failed before Jenkins build number was resolved.");
    };

    socket.onclose = () => {
      if (wsStreamRef.current === socket) {
        wsStreamRef.current = null;
      }

      if (streamDoneRef.current || sseStreamRef.current) {
        return;
      }

      if (activeBuildNumber && !sseFallbackStartedRef.current) {
        sseFallbackStartedRef.current = true;
        startSseFallbackStream(normalizedJobName, activeBuildNumber);
        return;
      }

      setIsStreamingLogs(false);
      setStreamStatus("Stream closed.");
    };
  }

  async function handleDeployMonolithic() {
    if (!selectedRepository) {
      setDeployStatus("error");
      setDeployMessage("Import a repository first before deploying.");
      setDeployResponse(null);
      return;
    }

    const projectNameValue = projectName.trim();
    const fallbackName = suggestProjectName(selectedRepository);

    const repoFullName = selectedRepository.fullName || selectedRepositoryLabel;
    const repoUrl = selectedRepositoryUrl;
    const branchValue = monolithBranch.trim() || selectedRepositoryDefaultBranch;

    if (!repoUrl || !repoFullName) {
      setDeployStatus("error");
      setDeployMessage("A valid repository selection is required before deploying.");
      setDeployResponse(null);
      return;
    }

    setDeployStatus("loading");
    setDeployMessage(null);
    setDeployResponse(null);
    resetStreamState("Starting deployment...");

    try {
      const response = await fetch("/api/projects/monolithic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          architectureType: "monolithic",
          branch: branchValue,
          projectName: projectNameValue || fallbackName,
          repoFullName,
          repoUrl,
        }),
      });
      const payload = await response.json().catch(() => null);

      if (
        !response.ok
        || !payload
        || typeof payload !== "object"
        || !("projectId" in payload)
      ) {
        setDeployStatus("error");
        setDeployMessage(
          extractErrorMessage(
            payload,
            "The backend rejected the monolithic deployment request.",
          ),
        );
        setDeployResponse(null);
        return;
      }

      const normalizedResponse = payload as MonolithDeployResponse;
      const queueItemId = parsePositiveInteger(normalizedResponse.queueItemId);
      const jenkinsJobName = resolveJenkinsJobName(normalizedResponse.jenkinsJobName);
      setDeployStatus("success");
      setDeployMessage(`Deployment queued for ${normalizedResponse.name || fallbackName}.`);
      setDeployResponse(normalizedResponse);

      if (queueItemId) {
        void startQueueLogStreaming(jenkinsJobName, queueItemId);
      } else {
        setStreamStatus("Deployment started, but queue item ID was not returned.");
        setStreamError("Live logs could not start because the queue item ID is missing.");
      }
    } catch {
      setDeployStatus("error");
      setDeployMessage("The deployment request could not reach the backend.");
      setDeployResponse(null);
      resetStreamState();
    }
  }

  function handleProviderChange(nextProvider: ProviderKey) {
    if (nextProvider === provider) {
      return;
    }

    closeActiveLogStreams();
    resetStreamState();
    persistPreferredProvider(nextProvider);
    dispatch(setRepoImportPendingAction("provider"));
    dispatch(setRepoImportProvider(nextProvider));
    dispatch(setRepoImportVisibleLimit(initialRepositoryLimit));
    dispatch(setRepoImportSearchValue(""));
    dispatch(setRepoImportSelectedRepository(null));
  }

  function handleSelectRepository(repository: RepositoryListItem) {
    const repositoryLabel = buildSelectionLabel(repository);
    const repositoryUrl = repository.htmlUrl
      || buildRepositoryUrl(repository.provider, repositoryLabel);

    dispatch(setRepoImportSelectedRepository(repository));
    dispatch(setProjectSetupRepository(repositoryUrl));
    setMonolithBranch(repository.defaultBranch || "main");
    setDeployStatus("idle");
    setDeployMessage(null);
    setDeployResponse(null);
    closeActiveLogStreams();
    resetStreamState();

    if (!projectName.trim()) {
      dispatch(setProjectSetupProjectName(suggestProjectName(repository)));
    }
  }

  const canDeployMonolith =
    Boolean(selectedRepository)
    && deployStatus !== "loading"
    && !isInitialLoading
    && activeState.status !== "loading";
  const shouldShowStreamPanel =
    isStreamingLogs ||
    Boolean(streamOutput) ||
    Boolean(streamError) ||
    currentQueueItem !== null ||
    currentBuildNumber !== null ||
    streamStatus !== defaultStreamStatus;

  return (
    <section className="grid gap-2.5 w-full">
      <article className="grid gap-4 w-full">
        <div
          className="grid gap-4 pb-1.5"
          style={{
            borderBottom: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Link
                className="w-9 h-9 inline-flex items-center justify-center no-underline"
                href="/project/new"
                style={{
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                  color: "var(--dashboard-muted-strong)",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={16} />
              </Link>
              <h1
                className="type-title m-0"
                style={{
                  color: "var(--dashboard-text)",
                  ...getResponsiveTitleTypography(1280, {
                    fontSize: {
                      desktop: "clamp(28px, 4vw, 40px)",
                    },
                    lineHeight: {
                      default: 1.05,
                    },
                    letterSpacing: "-0.04em",
                  }),
                }}
              >
                Import Repository
              </h1>
            </div>
            <span
              className="min-h-8.5 inline-flex items-center justify-center gap-2 type-caption weight-bold"
              style={{
                padding: "0 12px",
                borderRadius: borderRadius.lg,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
                width: "fit-content",
                lineHeight: 1,
              }}
            >
              <Sparkles size={14} />
              Monolithic setup
            </span>
          </div>

          <p
            className="type-body-sm m-0 max-w-190"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            Pick one repo to start this monolithic project.
          </p>
        </div>

        <div className="grid gap-3 w-full">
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
                    ? "inset 0 1px 0 color-mix(in srgb, white 7%, transparent), 0 0 0 4px color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent), 0 14px 26px color-mix(in srgb, black 6%, transparent)"
                    : providerFieldStyle.boxShadow,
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
                            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 68%, var(--dashboard-panel) 32%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)"
                            : hovered
                              ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 92%, white 8%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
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
                {getRepositoryProviderLabel(provider)} repositories
              </strong>
              <span
                className="type-body-sm"
                style={{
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
                            : activeState.message ||
                              `Pick a ${getRepositoryProviderLabel(provider)} repository to continue.`}
              </span>
            </div>

            {selectedRepository ? (
              <span
                className="min-h-8.5 inline-flex items-center justify-center gap-2 type-caption weight-bold"
                style={{
                  padding: "0 12px",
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
              </span>
            ) : null}
          </div>

          <div className="grid gap-3">
            {isInitialLoading ? (
              <div
                className="grid gap-2.5 justify-items-center text-center"
                style={{
                  padding: "26px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                }}
              >
                <span
                  className="w-11.5 h-11.5 inline-flex items-center justify-center"
                  style={{
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <LoaderCircle size={20} className="animate-spin" />
                </span>
                <div className="grid gap-1.5">
                  <strong
                    className="type-body-strong"
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 15,
                    }}
                  >
                    Loading repositories
                  </strong>
                  <span
                    className="type-body-sm"
                    style={{
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    We’re checking which Git provider should feed this
                    monolithic project.
                  </span>
                </div>
              </div>
            ) : null}

            {!isInitialLoading &&
            activeState.status === "ready" &&
            activeRepositories.length > 0 ? (
              <>
                {!activeState.privateAccessAvailable ? (
                  <div
                    className="flex items-center justify-between gap-3 flex-wrap"
                    style={{
                      padding: "12px 14px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                    }}
                  >
                    <span
                      className="type-body-sm"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      Showing public repositories only.
                    </span>
                    <button
                      className="min-h-8.5 inline-flex items-center justify-center gap-2 type-button"
                      type="button"
                      onClick={() => {
                        setAccessModalOpen(true);
                      }}
                      style={{
                        padding: "0 12px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        fontSize: 12,
                      }}
                    >
                      Allow private repositories
                    </button>
                  </div>
                ) : (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3"
                    style={{
                      padding: "12px 14px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                    }}
                  >
                    <span
                      className="type-body-sm"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      Private repositories are allowed for this provider.
                    </span>
                    <button
                      className="min-h-8.5 inline-flex items-center justify-center gap-2 type-button"
                      type="button"
                      onClick={() => setAccessModalOpen(true)}
                      style={{
                        padding: "0 12px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        fontSize: 12,
                      }}
                    >
                      Change access
                    </button>
                  </div>
                )}

                <div
                  className="grid gap-2.5 content-start box-border"
                  style={{
                    maxHeight: repositoryListMaxHeight,
                    overflowY:
                      visibleRepositoryCount > initialRepositoryLimit
                        ? "auto"
                        : "visible",
                    paddingRight:
                      visibleRepositoryCount > initialRepositoryLimit ? 14 : 10,
                  }}
                >
                  {visibleRepositories.map((repository) => {
                    const repositoryLabel = buildSelectionLabel(repository);
                    const repositoryUrl =
                      repository.htmlUrl ||
                      buildRepositoryUrl(repository.provider, repositoryLabel);
                    const isSelected =
                      selectedRepository?.provider === repository.provider &&
                      selectedRepository?.id === repository.id &&
                      selectedRepository?.name === repository.name;

                    return (
                      <div
                        className="grid gap-3 items-center"
                        key={`${repository.provider}:${repository.id ?? repositoryLabel}`}
                        style={{
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          padding: "14px 14px",
                          borderRadius: borderRadius.lg,
                          border: `1px solid ${
                            isSelected
                              ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                              : "var(--dashboard-border)"
                          }`,
                          background: isSelected
                            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 62%, var(--dashboard-panel) 38%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)"
                            : "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                        }}
                      >
                        <div className="grid gap-1.5 min-w-0">
                          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                            <span
                              className="w-3.5 h-3.5 rounded-full"
                              style={{
                                background:
                                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                                flexShrink: 0,
                              }}
                            />

                            <strong
                              className="type-body-strong overflow-hidden min-w-0"
                              style={{
                                color: "var(--dashboard-text)",
                                fontSize: 15,
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={repositoryLabel}
                            >
                              {repositoryLabel}
                            </strong>

                            <a
                              className="inline-flex items-center gap-1.5 no-underline type-caption"
                              href={repositoryUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                color: "var(--dashboard-muted)",
                              }}
                            >
                              Open
                              <ArrowUpRight size={12} />
                            </a>
                          </div>

                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span
                              className="inline-flex items-center gap-1.75 min-h-6 type-caption"
                              style={{
                                padding: "0 8px",
                                borderRadius: borderRadius.lg,
                                border: "1px solid var(--dashboard-border)",
                                background: "var(--dashboard-panel)",
                                color: "var(--dashboard-text)",
                                lineHeight: 1,
                              }}
                            >
                              <GitBranch size={12} />
                              {repository.defaultBranch || "No default branch"}
                            </span>

                            <span
                              className="type-caption"
                              style={{
                                color: "var(--dashboard-muted)",
                              }}
                            >
                              {repository.privateRepo
                                ? "Private repository"
                                : "Public repository"}
                            </span>
                          </div>
                        </div>

                        <button
                          className="min-h-7.5 inline-flex items-center justify-center gap-2 cursor-pointer type-button"
                          type="button"
                          onClick={() => handleSelectRepository(repository)}
                          style={{
                            padding: "0 12px",
                            borderRadius: borderRadius.lg,
                            border: "none",
                            color: "#fff7ed",
                            backgroundImage: isSelected
                              ? "linear-gradient(135deg, color-mix(in srgb, var(--secondary) 90%, white 10%), var(--secondary))"
                              : "linear-gradient(135deg, var(--primary), var(--secondary))",
                            boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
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
                  className="flex items-center justify-between gap-3 flex-wrap"
                  style={{
                    padding: "10px 0 2px",
                    borderTop: "1px solid var(--dashboard-border)",
                  }}
                >
                  <div className="grid gap-1">
                    <span
                      className="type-body-sm weight-semibold"
                      style={{
                        color: "var(--dashboard-text)",
                      }}
                    >
                      {loadMoreSummary}
                    </span>
                    <span
                      className="type-caption"
                      style={{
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
                      className="min-h-10 inline-flex items-center justify-center gap-2 type-button"
                      type="button"
                      onClick={() => {
                        if (deferredSearchValue.length > 0) {
                          skipNextSearchPaginationRefreshRef.current = true;
                        } else {
                          dispatch(setRepoImportPendingAction("more"));
                        }
                        startTransition(() => {
                          dispatch(
                            incrementRepoImportVisibleLimit(
                              repositoryLimitStep,
                            ),
                          );
                        });
                      }}
                      disabled={isLoadingMoreRepositories}
                      style={{
                        padding: "0 16px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        cursor: isLoadingMoreRepositories ? "wait" : "pointer",
                        opacity: isLoadingMoreRepositories ? 0.84 : 1,
                      }}
                    >
                      {isLoadingMoreRepositories ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : null}
                      {isLoadingMoreRepositories
                        ? "Loading more..."
                        : `Load ${repositoryLimitStep} more`}
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}

            {!isInitialLoading &&
            activeState.status === "ready" &&
            activeRepositories.length === 0 ? (
              <div
                className="grid gap-2.5 justify-items-center text-center"
                style={{
                  padding: "24px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                }}
              >
                <span
                  className="w-12 h-12 inline-flex items-center justify-center"
                  style={{
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <FolderGit2 size={20} />
                </span>
                <div className="grid gap-1.5">
                  <strong
                    className="type-body-strong"
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 15,
                    }}
                  >
                    No repositories found
                  </strong>
                  <span
                    className="type-body-sm"
                    style={{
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
                    setAccessModalOpen(true);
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
            <PrivateRepositoryAccessModal
              open={accessModalOpen}
              providerLabel={getRepositoryProviderLabel(provider)}
              busy={isProviderConnecting}
              mode={activeState.privateAccessAvailable ? "change" : "connect"}
              onClose={() => setAccessModalOpen(false)}
              onConfirm={(accessLevel) => {
                setAccessModalOpen(false);
                void handleConnectProvider(accessLevel);
              }}
            />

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
          <div className="grid gap-3.5"
            style={{
              padding: "20px 18px",
              borderRadius: 18,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
            }}
          >
            <div className="grid gap-1.5">
              <strong className="type-body-strong"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 17,
                }}
              >
                Deploy Monolithic Project
              </strong>
              <span className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                After importing one repository, confirm this deploy config and send it to your backend pipeline.
              </span>
            </div>

            <div className="grid gap-3.5"
              style={{
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              }}
            >
              <label className="grid gap-1.25">
                <span className="type-caption"
                  style={{
                    color: "var(--dashboard-muted)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  Project Name
                </span>
                <input
                  type="text"
                  value={projectName}
                  onChange={(event) => {
                    dispatch(setProjectSetupProjectName(event.target.value));
                    setDeployStatus("idle");
                    setDeployMessage(null);
                    setDeployResponse(null);
                  }}
                  placeholder="my-monolith-app"
                  style={{
                    ...compactFieldStyle,
                    padding: "0 12px",
                  }}
                />
              </label>

              <label className="grid gap-1.25">
                <span className="type-caption"
                  style={{
                    color: "var(--dashboard-muted)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  Branch
                </span>
                <input
                  type="text"
                  value={monolithBranchValue}
                  onChange={(event) => {
                    setMonolithBranch(event.target.value);
                    setDeployStatus("idle");
                    setDeployMessage(null);
                    setDeployResponse(null);
                  }}
                  placeholder="main"
                  style={{
                    ...compactFieldStyle,
                    padding: "0 12px",
                  }}
                />
              </label>

            </div>

            <div className="grid gap-1.25">
              <span className="type-caption"
                style={{
                  color: "var(--dashboard-muted)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                Selected Repository
              </span>
              <span className="type-body-sm"
                style={{
                  color: selectedRepository ? "var(--dashboard-text)" : "var(--dashboard-muted)",
                }}
              >
                {selectedRepository
                  ? `${selectedRepositoryLabel} (${selectedRepositoryDefaultBranch})`
                  : "Import one repository first to enable deployment."}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap"
            >
              <button className="min-h-10.5 inline-flex items-center justify-center gap-2 type-button"
                type="button"
                onClick={() => {
                  void handleDeployMonolithic();
                }}
                disabled={!canDeployMonolith}
                style={{
                  padding: "0 16px",
                  borderRadius: 18,
                  border: "none",
                  color: "#fff7ed",
                  backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
                  boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                  cursor: canDeployMonolith ? "pointer" : "not-allowed",
                  opacity: canDeployMonolith ? 1 : 0.7,
                }}
              >
                {deployStatus === "loading" ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : null}
                {deployStatus === "loading" ? "Deploying..." : "Deploy Monolithic"}
              </button>

              {deployResponse?.deployUrl ? (
                <a className="inline-flex items-center gap-1.5 no-underline type-caption"
                  href={deployResponse.deployUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  Open deploy URL
                  <ArrowUpRight size={12} />
                </a>
              ) : null}
            </div>

            {deployMessage ? (
              <div className="grid gap-2"
                style={{
                  padding: "12px 14px",
                  borderRadius: 16,
                  border:
                    deployStatus === "error"
                      ? "1px solid color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)"
                      : "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
                  background:
                    deployStatus === "error"
                      ? "color-mix(in srgb, #ff6b6b 10%, transparent)"
                      : "var(--dashboard-accent-soft)",
                }}
              >
                <span className="type-body-sm"
                  style={{
                    color: "var(--dashboard-text)",
                  }}
                >
                  {deployMessage}
                </span>
              </div>
            ) : null}

            {deployResponse ? (
              <div className="grid gap-1.5"
                style={{
                  paddingTop: 6,
                  borderTop: "1px solid var(--dashboard-border-soft)",
                }}
              >
                {[
                  ["Project ID", deployResponse.projectId],
                  ["Project Name", deployResponse.name],
                  ["Status", deployResponse.status],
                  ["Queue Item", deployResponse.queueItemId || "-"],
                  ["Jenkins Job", deployResponse.jenkinsJobName || "-"],
                  ["Deploy URL", deployResponse.deployUrl || "-"],
                ].map(([label, value]) => (
                  <div className="flex items-center justify-between gap-3"
                    key={label}
                  >
                    <span className="type-caption"
                      style={{
                        color: "var(--dashboard-muted)",
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                      }}
                    >
                      {label}
                    </span>
                    <span className="type-body-sm"
                      style={{
                        color: "var(--dashboard-text)",
                        textAlign: "right",
                      }}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {shouldShowStreamPanel ? (
              <div className="grid gap-2.5"
                style={{
                  paddingTop: 10,
                  borderTop: "1px solid var(--dashboard-border-soft)",
                }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="grid gap-1">
                    <strong className="type-body-strong"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 15,
                      }}
                    >
                      Live Jenkins Logs
                    </strong>
                    <span className="type-body-sm"
                      style={{
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {streamStatus}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {currentStreamJobName ? (
                      <span className="type-caption"
                        style={{
                          padding: "4px 8px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background: "var(--dashboard-panel)",
                          color: "var(--dashboard-muted-strong)",
                        }}
                      >
                        Job: {currentStreamJobName}
                      </span>
                    ) : null}
                    {currentQueueItem ? (
                      <span className="type-caption"
                        style={{
                          padding: "4px 8px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background: "var(--dashboard-panel)",
                          color: "var(--dashboard-muted-strong)",
                        }}
                      >
                        Queue: {currentQueueItem}
                      </span>
                    ) : null}
                    {currentBuildNumber ? (
                      <span className="type-caption"
                        style={{
                          padding: "4px 8px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background: "var(--dashboard-panel)",
                          color: "var(--dashboard-muted-strong)",
                        }}
                      >
                        Build: {currentBuildNumber}
                      </span>
                    ) : null}

                    <button
                      className="inline-flex min-h-8 items-center justify-center type-caption"
                      type="button"
                      onClick={stopLogStreaming}
                      disabled={!isStreamingLogs}
                      style={{
                        padding: "0 10px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        cursor:
                          !isStreamingLogs
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          !isStreamingLogs
                            ? 0.6
                            : 1,
                      }}
                    >
                      Stop
                    </button>
                  </div>
                </div>

                {streamError ? (
                  <div className="grid gap-1"
                    style={{
                      padding: "10px 12px",
                      borderRadius: borderRadius.lg,
                      border:
                        "1px solid color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
                      background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
                    }}
                  >
                    <span className="type-body-sm"
                      style={{
                        color: "var(--dashboard-text)",
                      }}
                    >
                      {streamError}
                    </span>
                  </div>
                ) : null}

                <pre
                  className="m-0 min-h-36 max-h-72 overflow-auto type-caption"
                  ref={streamLogContainerRef}
                  style={{
                    padding: "12px 12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "color-mix(in srgb, var(--dashboard-panel) 86%, #040404 14%)",
                    color: "var(--dashboard-text)",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    lineHeight: 1.35,
                  }}
                >
                  {streamOutput || "Waiting for Jenkins log output..."}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      </article>
    </section>
  );
}

export { MonolithProjectSetupContent };
