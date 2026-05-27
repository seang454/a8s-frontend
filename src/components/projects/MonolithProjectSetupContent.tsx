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
  FileArchive,
  Link2,
  LoaderCircle,
  Search,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { getResponsiveTitleTypography } from "@/styles/typography";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { PrivateRepositoryAccessModal } from "@/components/projects/PrivateRepositoryAccessModal";
import { toast } from "sonner";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { borderRadius } from "@/styles/border";
import { useAppSelector } from "@/hooks/useAppSelector";
import { isGitProviderNotConfiguredMessage } from "@/lib/git-provider-sync";
import { openGitProviderOAuthPopup } from "@/lib/git-provider-oauth-popup";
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
  selectProjectSetupMonolithSourceType,
  selectProjectSetupMonolithZipFileId,
  selectProjectSetupMonolithZipFileName,
  selectProjectSetupMonolithZipSourceName,
  selectProjectSetupMonolithZipUrl,
  selectProjectSetupProjectName,
} from "@/store/selectors/project-setup-selectors";
import {
  deleteMonolithZipFile,
  getMonolithZipFile,
  putMonolithZipFile,
} from "@/lib/monolith-zip-file-cache";
import {
  buildRepoImportRequestCacheKey,
  cacheRepoImportProviderState,
  clearRepoImportProviderCache,
  cloneProviderState,
  cloneProviderStates,
  createLoadingProviderState,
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
  setProjectSetupMonolithGitSource,
  setProjectSetupMonolithZipSource,
  setProjectSetupProjectName,
  setProjectSetupRepository,
} from "@/store/slices/project-setup-slice";
import { fontWeights, typography } from "@/styles/typography";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";

const providers: ProviderKey[] = ["github", "gitlab"];
const initialRepositoryLimit = 10;
const repositoryLimitStep = 10;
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
    force = false,
  }: {
    limit: number | null;
    query: string;
    force?: boolean;
  },
): Promise<ProviderImportState> {
  const requestKey = buildProviderStateLoadKey(provider, limit, query);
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
      params.set("_t", String(Date.now()));

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(
        `/api/git-integrations/${provider}?${params.toString()}`,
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
    (provider) =>
      states[provider].status === "ready" ||
      states[provider].status === "auto-connect",
  );
  if (readyProvider) {
    return readyProvider;
  }

  if (states[fallbackProvider].status === "connect-required") {
    return fallbackProvider;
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

type ZipSourceSelection = {
  fileId: string | null;
  fileName: string | null;
  fileSize: number | null;
  sourceName: string;
  zipUrl: string;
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

function formatZipFileSize(size: number | null) {
  if (!size || size <= 0) {
    return "ZIP source";
  }

  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function suggestZipSourceName(value: string) {
  const cleanValue = value.trim();
  if (!cleanValue) {
    return "";
  }

  const withoutQuery = cleanValue.split("?")[0] || cleanValue;
  const fileName = withoutQuery.split("/").filter(Boolean).at(-1) || withoutQuery;
  return fileName
    .replace(/\.zip$/i, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .trim();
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
  const storedMonolithSourceType = useAppSelector(selectProjectSetupMonolithSourceType);
  const storedZipUrl = useAppSelector(selectProjectSetupMonolithZipUrl);
  const storedZipFileId = useAppSelector(selectProjectSetupMonolithZipFileId);
  const storedZipFileName = useAppSelector(selectProjectSetupMonolithZipFileName);
  const storedZipSourceName = useAppSelector(selectProjectSetupMonolithZipSourceName);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] = useState<ProviderKey | null>(null);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [zipImportOpen, setZipImportOpen] = useState(false);
  const [zipDragActive, setZipDragActive] = useState(false);
  const [zipDraftFileId, setZipDraftFileId] = useState<string | null>(null);
  const [zipDraftFileName, setZipDraftFileName] = useState<string | null>(null);
  const [zipDraftFileSize, setZipDraftFileSize] = useState<number | null>(null);
  const [zipDraftName, setZipDraftName] = useState("");
  const [selectedZipSource, setSelectedZipSource] = useState<ZipSourceSelection | null>(null);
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
  const zipFileInputRef = useRef<HTMLInputElement | null>(null);
  const providerStatesRef = useRef(providerStates);
  const requestCacheRef = useRef(requestCache);
  const hasRecoveredAutoConnectAttemptRef = useRef(false);
  const handledProviderSyncRef = useRef<string | null>(null);
  const skipNextSelectedRefreshRef = useRef(hasResolvedInitialProvider);
  const skipNextSearchPaginationRefreshRef = useRef(false);
  const liveRefreshAttemptRef = useRef(0);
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

  function resetDeploymentFeedback() {
    setDeployStatus("idle");
    setDeployMessage(null);
    setDeployResponse(null);
    closeActiveLogStreams();
    resetStreamState();
  }

  function handleZipFile(file: File | null | undefined) {
    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
      setDeployStatus("error");
      setDeployMessage("Choose a .zip file for ZIP source deploy.");
      return;
    }

    if (zipDraftFileId) {
      deleteMonolithZipFile(zipDraftFileId);
    }
    const fileId = putMonolithZipFile(file);
    setZipDraftFileId(fileId);
    setZipDraftFileName(file.name);
    setZipDraftFileSize(file.size);
    if (!zipDraftName.trim()) {
      setZipDraftName(suggestZipSourceName(file.name));
    }
    setDeployStatus("idle");
    setDeployMessage(null);
  }

  function handleZipImportConfirm() {
    if (!zipDraftFileName || !zipDraftFileId) {
      setDeployStatus("error");
      setDeployMessage("Choose a .zip file before using this source.");
      return;
    }

    const sourceName =
      zipDraftName.trim() ||
      suggestZipSourceName(zipDraftFileName) ||
      "zip-source";

    const nextZipSource = {
      fileId: zipDraftFileId,
      fileName: zipDraftFileName,
      fileSize: zipDraftFileSize,
      sourceName,
      zipUrl: "",
    };

    setSelectedZipSource(nextZipSource);
    dispatch(setRepoImportSelectedRepository(null));
    dispatch(setProjectSetupMonolithZipSource(nextZipSource));
    if (!projectName.trim()) {
      dispatch(setProjectSetupProjectName(sourceName));
    }
    setMonolithBranch("");
    setZipImportOpen(false);
    resetDeploymentFeedback();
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
  const storedZipSource =
    storedMonolithSourceType === "ZIP_URL" &&
    (storedZipFileName || storedZipSourceName || storedZipUrl)
      ? {
          fileId: storedZipFileId,
          fileName: storedZipFileName,
          fileSize: null,
          sourceName:
            storedZipSourceName ||
            suggestZipSourceName(storedZipFileName || storedZipUrl) ||
            "zip-source",
          zipUrl: storedZipUrl,
        }
      : null;
  const activeZipSource = selectedZipSource || storedZipSource;
  const activeSourceKind = activeZipSource ? "zip" : "repository";
  const selectedZipSourceLabel = activeZipSource?.sourceName || "";
  const selectedZipSourceSummary = activeZipSource
    ? `${activeZipSource.sourceName} (${activeZipSource.fileName || "ZIP file"})`
    : "";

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
  const [pendingRepositoryKey, setPendingRepositoryKey] = useState<string | null>(null);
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
    zIndex: 50,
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

    // Auto-redirect is disabled per user request to ensure manual control.
    if (!redirectUrl) {
      return;
    }
    return;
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
      console.log(`Starting connection flow for ${provider} with accessLevel: ${accessLevel}`);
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

      console.log(`Redirecting to: ${redirectUrl}`);
      if (provider === "github" && redirectUrl.includes("github.com/apps/")) {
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
    if (!selectedRepository && !activeZipSource) {
      setDeployStatus("error");
      setDeployMessage("Import a repository or ZIP source first before deploying.");
      setDeployResponse(null);
      return;
    }

    const projectNameValue = projectName.trim();
    const fallbackName = activeZipSource
      ? activeZipSource.sourceName
      : selectedRepository
        ? suggestProjectName(selectedRepository)
        : "monolith-app";

    const repoFullName = activeZipSource
      ? activeZipSource.sourceName
      : selectedRepository?.fullName || selectedRepositoryLabel;
    const repoUrl = selectedRepositoryUrl;
    const branchValue = monolithBranch.trim() || selectedRepositoryDefaultBranch;

    if (activeZipSource && !activeZipSource.fileId && !activeZipSource.zipUrl) {
      setDeployStatus("error");
      setDeployMessage("Choose the ZIP file again before deploying.");
      setDeployResponse(null);
      return;
    }

    if (!activeZipSource && (!repoUrl || !repoFullName)) {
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
      let requestInit: RequestInit;
      if (activeZipSource?.fileId) {
        const zipFile = getMonolithZipFile(activeZipSource.fileId);
        if (!zipFile) {
          setDeployStatus("error");
          setDeployMessage("The selected ZIP file is no longer available. Choose the ZIP again.");
          setDeployResponse(null);
          return;
        }

        const formData = new FormData();
        formData.set("architectureType", "monolithic");
        formData.set("sourceType", "ZIP_FILE");
        formData.set("projectName", projectNameValue || fallbackName);
        formData.set("repoFullName", repoFullName);
        formData.set("zipFileName", zipFile.name);
        formData.set("zipFile", zipFile, zipFile.name);
        requestInit = { method: "POST", body: formData };
      } else {
        requestInit = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            architectureType: "monolithic",
            projectName: projectNameValue || fallbackName,
            ...(activeZipSource
              ? {
                  sourceType: "ZIP_URL",
                  zipUrl: activeZipSource.zipUrl,
                  repoFullName,
                }
              : {
                  branch: branchValue,
                  repoFullName,
                  repoUrl,
                }),
          }),
        };
      }

      const response = await fetch("/api/projects/monolithic", requestInit);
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
    const key = `${repository.provider}:${repository.id ?? repository.fullName ?? repository.name}`;
    setPendingRepositoryKey(key);

    const repositoryLabel = buildSelectionLabel(repository);
    const repositoryUrl = repository.htmlUrl
      || buildRepositoryUrl(repository.provider, repositoryLabel);

    // Brief delay to show the centered loader in the card as requested
    setTimeout(() => {
      dispatch(setRepoImportSelectedRepository(repository));
      dispatch(setProjectSetupMonolithGitSource());
      dispatch(setProjectSetupRepository(repositoryUrl));
      setSelectedZipSource(null);
      setMonolithBranch(repository.defaultBranch || "main");
      resetDeploymentFeedback();

      if (!projectName.trim()) {
        dispatch(setProjectSetupProjectName(suggestProjectName(repository)));
      }
      setPendingRepositoryKey(null);
    }, 550);
  }

  const canDeployMonolith =
    (Boolean(selectedRepository) || Boolean(activeZipSource))
    && deployStatus !== "loading"
    && (activeZipSource || (!isInitialLoading && activeState.status !== "loading"));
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

            <button
              className="min-h-10.5 inline-flex items-center justify-center gap-2 type-button"
              type="button"
              onClick={() => {
                setZipImportOpen(true);
                setDeployStatus("idle");
                setDeployMessage(null);
              }}
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border:
                  activeSourceKind === "zip"
                    ? "1px solid color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
                    : "1px solid var(--dashboard-border)",
                background:
                  activeSourceKind === "zip"
                    ? "var(--dashboard-accent-soft)"
                    : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 92%, white 8%), var(--dashboard-panel))",
                color:
                  activeSourceKind === "zip"
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-text)",
                boxShadow:
                  "inset 0 1px 0 color-mix(in srgb, white 7%, transparent), 0 10px 18px color-mix(in srgb, black 5%, transparent)",
                cursor: "pointer",
              }}
            >
              <FileArchive size={16} />
              ZIP Source
            </button>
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
            {activeZipSource ? (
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
                <FileArchive size={12} />
                {selectedZipSourceLabel} selected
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
              selectedRepositoryKeys={
                new Set(
                  selectedRepository
                    ? [`${selectedRepository.provider}:${selectedRepository.id ?? buildSelectionLabel(selectedRepository)}`]
                    : [],
                )
              }
              repositoryLimitStep={repositoryLimitStep}
              onRefresh={() => {
                dispatch(clearRepoImportProviderCache(provider));
                dispatch(setRepoImportIsRefreshingProvider(true));
                dispatch(setRepoImportPendingAction("provider"));
              }}
              onDisconnect={async () => {
                if (!window.confirm(`Are you sure you want to disconnect ${getRepositoryProviderLabel(provider)}? This will clear your current permissions.`)) {
                  return;
                }

                try {
                  const response = await fetch(`/api/git-integrations/${provider}`, {
                    method: "DELETE",
                  });

                  if (!response.ok) {
                    const payload = await response.json().catch(() => ({}));
                    toast.error(payload.message || `Failed to disconnect ${getRepositoryProviderLabel(provider)}.`);
                    return;
                  }

                  toast.success(`${getRepositoryProviderLabel(provider)} disconnected successfully.`);
                  dispatch(clearRepoImportProviderCache(provider));
                  dispatch(updateRepoImportProviderState({
                    provider,
                    nextState: {
                      ...createLoadingProviderState(),
                      status: "loading",
                    }
                  }));
                  
                  // Re-trigger initial resolution
                  dispatch(setRepoImportHasResolvedInitialProvider(false));
                } catch (err) {
                  console.error("Disconnect error:", err);
                  toast.error("Failed to disconnect account.");
                }
              }}
              onConnectProvider={handleConnectProvider}
              onLoadMore={() => {
                dispatch(setRepoImportPendingAction("more"));
                dispatch(incrementRepoImportVisibleLimit(repositoryLimitStep));
              }}
              onRepositoryAction={handleSelectRepository}
              importModeLabel={{ added: "Selected", add: "Select" }}
            />

            {!isInitialLoading && activeState.status === "connect-required" ? (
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
                      {activeState.message ||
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
                  Connect {getRepositoryProviderLabel(provider)}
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

            {zipImportOpen ? (
                <div
                  className="fixed inset-0 z-60 grid place-items-center px-4 py-6"
                role="dialog"
                aria-modal="true"
                aria-label="Import ZIP source"
                style={{
                  zIndex: 60,
                  background: "color-mix(in srgb, black 44%, transparent)",
                  backdropFilter: "blur(10px)",
                }}
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    setZipImportOpen(false);
                    setZipDragActive(false);
                  }
                }}
              >
                <div
                  className="grid gap-4 w-full"
                  style={{
                    maxWidth: 560,
                    padding: 18,
                    borderRadius: borderRadius.xl,
                    border: "1px solid var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, white 6%) 0%, var(--dashboard-panel-soft) 100%)",
                    boxShadow:
                      "0 24px 70px color-mix(in srgb, black 42%, transparent)",
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid gap-1.5">
                      <strong
                        className="type-body-strong"
                        style={{
                          color: "var(--dashboard-text)",
                          fontSize: 18,
                        }}
                      >
                        Import ZIP Source
                      </strong>
                      <span
                        className="type-body-sm"
                        style={{
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        Select your archive. A8S uses it for this deploy flow without asking for a repository.
                      </span>
                    </div>
                    <button
                      className="w-9 h-9 inline-flex items-center justify-center"
                      type="button"
                      aria-label="Close ZIP import"
                      onClick={() => {
                        setZipImportOpen(false);
                        setZipDragActive(false);
                      }}
                      style={{
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-muted-strong)",
                        cursor: "pointer",
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <input
                    ref={zipFileInputRef}
                    type="file"
                    accept=".zip,application/zip,application/x-zip-compressed"
                    className="sr-only"
                    onChange={(event) => {
                      handleZipFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />

                  <button
                    className="grid place-items-center gap-3 text-center"
                    type="button"
                    onClick={() => zipFileInputRef.current?.click()}
                    onDragEnter={(event) => {
                      event.preventDefault();
                      setZipDragActive(true);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setZipDragActive(true);
                    }}
                    onDragLeave={(event) => {
                      event.preventDefault();
                      if (event.currentTarget === event.target) {
                        setZipDragActive(false);
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setZipDragActive(false);
                      handleZipFile(event.dataTransfer.files?.[0]);
                    }}
                    style={{
                      minHeight: 170,
                      padding: "22px 18px",
                      borderRadius: borderRadius.xl,
                      border: zipDragActive
                        ? "1px solid color-mix(in srgb, var(--dashboard-accent) 52%, var(--dashboard-border) 48%)"
                        : "1px dashed color-mix(in srgb, var(--dashboard-border) 70%, white 30%)",
                      background: zipDragActive
                        ? "var(--dashboard-accent-soft)"
                        : "color-mix(in srgb, var(--dashboard-panel) 78%, transparent)",
                      color: "var(--dashboard-text)",
                      cursor: "pointer",
                    }}
                  >
                    <span
                      className="w-12 h-12 inline-flex items-center justify-center"
                      style={{
                        borderRadius: borderRadius.lg,
                        border:
                          "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-accent)",
                      }}
                    >
                      <Upload size={20} />
                    </span>
                    <span className="grid gap-1">
                      <strong className="type-body-strong">
                        {zipDraftFileName || "Drop ZIP here or select file"}
                      </strong>
                      <span
                        className="type-body-sm"
                        style={{
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        {zipDraftFileName
                          ? formatZipFileSize(zipDraftFileSize)
                          : "Choose the ZIP package you want Jenkins to deploy."}
                      </span>
                    </span>
                  </button>

                  <div className="grid gap-3">
                    <label className="grid gap-1.25">
                      <span
                        className="type-caption"
                        style={{
                          color: "var(--dashboard-muted)",
                          letterSpacing: "0.06em",
                          textTransform: "uppercase",
                        }}
                      >
                        Source Name
                      </span>
                      <input
                        type="text"
                        value={zipDraftName}
                        onChange={(event) => setZipDraftName(event.target.value)}
                        placeholder="static-site"
                        style={{
                          ...compactFieldStyle,
                          padding: "0 12px",
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span
                      className="type-caption normal-case"
                      style={{
                        color: "var(--dashboard-muted)",
                        letterSpacing: 0,
                      }}
                    >
                      The archive is not stored in A8S; it is only used for the deployment flow and the workspace is cleaned afterward.
                    </span>
                    <button
                      className="min-h-10 inline-flex items-center justify-center gap-2 type-button"
                      type="button"
                      onClick={handleZipImportConfirm}
                      disabled={!zipDraftFileName}
                      style={{
                        padding: "0 15px",
                        borderRadius: borderRadius.lg,
                        border: "none",
                        color: "#fff7ed",
                        backgroundImage:
                          "linear-gradient(135deg, var(--primary), var(--secondary))",
                        boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                        cursor: zipDraftFileName ? "pointer" : "not-allowed",
                        opacity: zipDraftFileName ? 1 : 0.64,
                      }}
                    >
                      <Check size={15} />
                      Use ZIP Source
                    </button>
                  </div>
                </div>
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

              {activeZipSource ? (
                <label className="grid gap-1.25">
                  <span className="type-caption"
                    style={{
                      color: "var(--dashboard-muted)",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                    }}
                  >
                    Source Type
                  </span>
                  <input
                    type="text"
                    value="ZIP file"
                    readOnly
                    style={{
                      ...compactFieldStyle,
                      padding: "0 12px",
                      color: "var(--dashboard-muted-strong)",
                    }}
                  />
                </label>
              ) : (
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
              )}

            </div>

            <div className="grid gap-1.25">
              <span className="type-caption"
                style={{
                  color: "var(--dashboard-muted)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                Selected Source
              </span>
              <span className="type-body-sm"
                style={{
                  color: selectedRepository || activeZipSource ? "var(--dashboard-text)" : "var(--dashboard-muted)",
                }}
              >
                {activeZipSource ? selectedZipSourceSummary : selectedRepository ? `${selectedRepositoryLabel} (${selectedRepositoryDefaultBranch})` : "Import one repository or ZIP source first to enable deployment."}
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
