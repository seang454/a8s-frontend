"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  Box,
  Check,
  Clock,
  Copy,
  Download,
  Layers,
  Pause,
  Play,
  RefreshCw,
  Search,
  Server,
  Terminal,
  Trash2,
  WrapText,
  X,
} from "lucide-react";
import { fetchLiveMicroserviceProjectRuntimePods } from "@/lib/live-project-client";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import { EmptySection } from "@/components/projects/workspace/ProjectWorkspaceShared";
import type { LogEntry } from "@/types/microserviceLog";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";
import {
  buildJenkinsQueueSseUrl,
  parsePositiveInteger,
  parseStreamMessage,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import {
  clearMicroserviceDeploymentFailure,
  clearMicroserviceJenkinsContext,
  markMicroserviceDeploymentCompleted,
  subscribeMicroserviceStatusChanges,
  readMicroserviceJenkinsContext,
  readPendingMicroserviceJenkinsContext,
  storeMicroserviceDeploymentFailure,
} from "@/lib/microservice-jenkins-context";
import { ActivePill } from "@/components/ui/active-pill";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const PENDING_MICROSERVICE_LOG_STATUSES = new Set([
  "BUILDING",
  "DEPLOYING",
  "INITIALIZING",
  "STARTING",
  "PENDING",
  "WAITING",
]);

// A select option cannot be empty, and no container can have this name.
const DEFAULT_CONTAINER = "__default__";

const TAIL_OPTIONS = [100, 200, 500, 1000] as const;

type LevelFilter = "all" | "error" | "warn" | "info" | "success";

type RuntimePodInfo = {
  name: string;
  phase: string | null;
  podIP: string | null;
  nodeName: string | null;
  restarts?: number;
  containers?: string[];
};

type JenkinsLogTarget = {
  jobName: string;
  key: string;
  queueItemId: number | null;
};

type JenkinsEntryState = {
  buildNumber: number | null;
  done: boolean;
  entries: LogEntry[];
  error: string | null;
  jobName: string | null;
  key: string;
  queueItemId: number | null;
  status: string;
};

function slugifyLogToken(value: string | null | undefined) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/g, "")
    .replace(/-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function inferLogLevel(message: string): LogEntry["level"] {
  const normalized = message.trim().toLowerCase();

  if (
    normalized.includes(" error") ||
    normalized.startsWith("error") ||
    normalized.includes("[error]") ||
    normalized.includes("exception") ||
    normalized.includes(" failed") ||
    normalized.includes(" failure") ||
    normalized.includes("refused") ||
    normalized.includes("unhealthy") ||
    normalized.includes("crashloop") ||
    normalized.includes("oomkilled") ||
    normalized.includes(" 500 ")
  ) {
    return "error";
  }

  if (
    normalized.includes(" warn") ||
    normalized.startsWith("warn") ||
    normalized.includes("[warn]") ||
    normalized.includes("deprecated") ||
    normalized.includes("retrying") ||
    normalized.includes("timeout")
  ) {
    return "warn";
  }

  if (
    normalized.includes(" started ") ||
    normalized.includes("tomcat started") ||
    normalized.includes("netty started") ||
    normalized.includes("ready") ||
    normalized.includes("registered") ||
    normalized.includes("success") ||
    normalized.includes(" 200 ") ||
    normalized.includes("status=up")
  ) {
    return "success";
  }

  return "info";
}

function extractInlineTimestamp(line: string): { timestamp: string; message: string } {
  const isoMatch = line.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\s+(.*)$/);
  if (isoMatch) {
    const rawTs = isoMatch[1];
    const timePart = rawTs.includes("T") ? rawTs.split("T")[1] : rawTs.split(" ")[1] || rawTs;
    return {
      timestamp: timePart.replace("Z", "").slice(0, 12),
      message: isoMatch[2],
    };
  }
  return { timestamp: "", message: line };
}

function resolveMicroserviceJenkinsLogTarget(
  microserviceProject: LiveMicroserviceProjectRecord,
) {
  const normalizedStatus = microserviceProject.status.trim().toUpperCase();
  const pendingStoredContext = readPendingMicroserviceJenkinsContext(
    microserviceProject.id,
  );
  const backendQueueItemId = parsePositiveInteger(
    microserviceProject.queueItemId,
  );
  if (
    !PENDING_MICROSERVICE_LOG_STATUSES.has(normalizedStatus) &&
    !pendingStoredContext
  ) {
    return null;
  }

  const storedContext = readMicroserviceJenkinsContext(microserviceProject.id);
  const queueItemId =
    pendingStoredContext?.queueItemId ||
    backendQueueItemId ||
    storedContext?.queueItemId ||
    null;
  const jobName = resolveJenkinsJobName(
    pendingStoredContext?.jenkinsJobName ||
      microserviceProject.jenkinsJobName ||
      storedContext?.jenkinsJobName,
  );
  return {
    jobName,
    key: [
      microserviceProject.id,
      jobName,
      queueItemId || "",
      microserviceProject.updatedAt,
      microserviceProject.status,
    ].join("|"),
    queueItemId,
  } satisfies JenkinsLogTarget;
}

function createJenkinsLogEntries(
  chunk: string,
  projectId: string,
  nextSequence: () => number,
) {
  return chunk
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const sequence = nextSequence();
      return {
        id: `jenkins-${projectId}-${sequence}`,
        timestamp: new Date().toLocaleTimeString(),
        source: "pipeline",
        level: inferLogLevel(line),
        message: sanitizeLogText(line),
      } satisfies LogEntry;
    });
}

function normalizeJenkinsBuildResult(result: string | null | undefined) {
  const normalized = result?.trim().toUpperCase() || "";
  return normalized || "UNKNOWN";
}

function extractJenkinsFailureMessage(detail: string | null | undefined) {
  const content = detail?.trim();
  if (!content) return null;
  const finishedMatch = content.match(
    /finished with result\s+(FAILURE|ABORTED|UNSTABLE|NOT_BUILT)/i,
  );
  if (finishedMatch) return `Pipeline finished with ${finishedMatch[1].toUpperCase()}.`;
  if (/script returned exit code\s+\d+/i.test(content)) return "Pipeline exited with a non-zero status.";
  if (/BUILD FAILURE/i.test(content)) return "Build pipeline reported a failure.";
  if (/failed|failure|aborted|unstable/i.test(content)) return content;
  return null;
}

function highlightSearchMatch(text: string, query: string) {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, idx) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark
        key={idx}
        className="rounded-xl bg-amber-400/30 px-0.5 text-amber-200 ring-1 ring-amber-400/50"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function MicroserviceProjectLogsSection({
  microserviceProject,
}: {
  microserviceProject: LiveMicroserviceProjectRecord;
}) {
  const { t } = useDashboardI18n();
  const namespace = microserviceProject.workspaceNamespace?.trim() || "";
  const serviceLogKey = useMemo(
    () =>
      [
        microserviceProject.id,
        namespace,
        microserviceProject.updatedAt,
        microserviceProject.services.map((s) => s.id).join(","),
      ].join("|"),
    [
      microserviceProject.id,
      microserviceProject.services,
      microserviceProject.updatedAt,
      namespace,
    ],
  );

  // Selection & toolbar state
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedPodName, setSelectedPodName] = useState("");
  const [selectedContainer, setSelectedContainer] = useState("");
  const [availableContainers, setAvailableContainers] = useState<string[]>([]);
  const [tailLines, setTailLines] = useState<number>(200);
  const [livePolling, setLivePolling] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [wrapLines, setWrapLines] = useState(true);
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [copied, setCopied] = useState(false);
  const [isRefreshingLogs, setIsRefreshingLogs] = useState(false);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>("");
  const [clearedAtSeq, setClearedAtSeq] = useState<Record<string, number>>({});

  // Discovery & log entries state
  const [podsByServiceId, setPodsByServiceId] = useState<Record<string, RuntimePodInfo[]>>({});
  const [podsLoadedKey, setPodsLoadedKey] = useState("");
  const [podsError, setPodsError] = useState<string | null>(null);
  const [podLogsError, setPodLogsError] = useState<string | null>(null);
  const [podLogEntries, setPodLogEntries] = useState<LogEntry[]>([]);
  const [statusChangeVersion, setStatusChangeVersion] = useState(0);

  // Jenkins build log state
  const [jenkinsEntryState, setJenkinsEntryState] = useState<JenkinsEntryState>({
    buildNumber: null,
    done: false,
    entries: [],
    error: null,
    jobName: null,
    key: "",
    queueItemId: null,
    status: "",
  });

  const jenkinsEventSourceRef = useRef<EventSource | null>(null);
  const jenkinsSequenceRef = useRef(0);
  const terminalRef = useRef<HTMLDivElement | null>(null);

  const microserviceJenkinsLogTarget = useMemo(
    () => resolveMicroserviceJenkinsLogTarget(microserviceProject),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [microserviceProject, statusChangeVersion],
  );
  const shouldUseJenkinsLogs = Boolean(microserviceJenkinsLogTarget);
  const jenkinsLogKey = microserviceJenkinsLogTarget?.key || "";
  const liveJenkinsEntryState =
    jenkinsEntryState.key === jenkinsLogKey ? jenkinsEntryState : null;

  useEffect(() => {
    return subscribeMicroserviceStatusChanges(microserviceProject.id, () => {
      setStatusChangeVersion((c) => c + 1);
    });
  }, [microserviceProject.id]);

  useEffect(() => {
    if (!shouldUseJenkinsLogs) {
      clearMicroserviceJenkinsContext(microserviceProject.id);
    }
  }, [microserviceProject.id, shouldUseJenkinsLogs]);

  // 1. Discover runtime pods grouped by service
  const loadRuntimePods = useCallback(async () => {
    if (shouldUseJenkinsLogs || !namespace || microserviceProject.services.length === 0) {
      return;
    }

    const result = await fetchLiveMicroserviceProjectRuntimePods(microserviceProject.id);
    if (!result.ok) {
      setPodsError(result.message || "Could not load runtime pods.");
      setPodsLoadedKey(serviceLogKey);
      return;
    }

    const nextByService: Record<string, RuntimePodInfo[]> = {};
    const runtimeServices = result.data?.services || [];
    const byId = new Map(runtimeServices.map((s) => [s.serviceId, s]));
    const byName = new Map(runtimeServices.map((s) => [slugifyLogToken(s.serviceName), s]));

    for (const svc of microserviceProject.services) {
      const matched = byId.get(svc.id) || byName.get(slugifyLogToken(svc.name)) || null;
      nextByService[svc.id] = matched
        ? matched.pods.map((p) => ({
            name: p.name,
            phase: p.phase,
            podIP: p.podIP,
            nodeName: p.nodeName,
          }))
        : [];
    }

    setPodsByServiceId(nextByService);
    setPodsError(null);
    setPodsLoadedKey(serviceLogKey);
  }, [microserviceProject.id, microserviceProject.services, namespace, serviceLogKey, shouldUseJenkinsLogs]);

  useEffect(() => {
    if (shouldUseJenkinsLogs || !namespace) return;
    void loadRuntimePods();
    const interval = window.setInterval(() => {
      void loadRuntimePods();
    }, 10000);
    return () => window.clearInterval(interval);
  }, [loadRuntimePods, namespace, shouldUseJenkinsLogs]);

  // Resolve active service & active pod
  const firstServiceWithPods = useMemo(
    () =>
      microserviceProject.services.find(
        (s) => (podsByServiceId[s.id] || []).length > 0,
      ) || null,
    [microserviceProject.services, podsByServiceId],
  );

  const resolvedServiceId = microserviceProject.services.some((s) => s.id === selectedServiceId)
    ? selectedServiceId
    : firstServiceWithPods?.id || microserviceProject.services[0]?.id || "";

  const selectedService = useMemo(
    () =>
      microserviceProject.services.find((s) => s.id === resolvedServiceId) ||
      microserviceProject.services[0] ||
      null,
    [microserviceProject.services, resolvedServiceId],
  );

  const activeServicePods = useMemo(
    () => (selectedService ? podsByServiceId[selectedService.id] || [] : []),
    [podsByServiceId, selectedService],
  );

  const resolvedPod = useMemo(() => {
    if (activeServicePods.length === 0) return null;
    return (
      activeServicePods.find((p) => p.name === selectedPodName) ||
      activeServicePods[0]
    );
  }, [activeServicePods, selectedPodName]);

  const totalPodsCount = useMemo(
    () =>
      Object.values(podsByServiceId).reduce((acc, list) => acc + list.length, 0),
    [podsByServiceId],
  );

  // 2. Fetch live Kubernetes pod logs over A8S Agent tunnel
  const fetchSelectedPodLogs = useCallback(
    async (showSpinner = false) => {
      if (shouldUseJenkinsLogs || !resolvedPod || !selectedService) {
        return;
      }
      if (showSpinner) setIsRefreshingLogs(true);
      try {
        const params = new URLSearchParams({
          podName: resolvedPod.name,
          tailLines: String(tailLines),
        });
        if (selectedContainer) {
          params.set("container", selectedContainer);
        }
        const res = await fetch(
          `/api/projects/live/${encodeURIComponent(microserviceProject.id)}/runtime-logs?${params.toString()}`,
          { method: "GET", cache: "no-store" },
        );
        const payload = (await res.json().catch(() => null)) as {
          connected?: boolean;
          logs?: string;
          containers?: string[];
          container?: string | null;
          error?: string | null;
          message?: string | null;
        } | null;

        if (!res.ok) {
          setPodLogsError(payload?.message || "Failed to load pod logs.");
          return;
        }

        if (Array.isArray(payload?.containers)) {
          setAvailableContainers(payload.containers);
        }

        if (payload?.error) {
          setPodLogsError(payload.error);
        } else {
          setPodLogsError(null);
        }

        const rawLogs = typeof payload?.logs === "string" ? payload.logs : "";
        const lines = rawLogs
          .split(/\r?\n/)
          .filter((line) => line.trim().length > 0);

        const parsedEntries: LogEntry[] = lines.map((line, index) => {
          const cleaned = sanitizeLogText(line, [namespace, resolvedPod.name]);
          const { timestamp, message } = extractInlineTimestamp(cleaned);
          return {
            id: `${resolvedPod.name}-${index}`,
            timestamp: timestamp || "",
            source: selectedService.name,
            level: inferLogLevel(message),
            message,
          };
        });

        setPodLogEntries(parsedEntries);
        setLastUpdatedLabel(new Date().toLocaleTimeString());
      } catch {
        setPodLogsError("Could not reach runtime logs endpoint.");
      } finally {
        if (showSpinner) setIsRefreshingLogs(false);
      }
    },
    [
      microserviceProject.id,
      namespace,
      resolvedPod,
      selectedContainer,
      selectedService,
      shouldUseJenkinsLogs,
      tailLines,
    ],
  );

  // Reset container when pod changes
  useEffect(() => {
    setSelectedContainer("");
    setAvailableContainers([]);
    setPodLogEntries([]);
    setPodLogsError(null);
  }, [resolvedPod?.name]);

  // Poll live pod logs every 3s when Live is enabled
  useEffect(() => {
    if (shouldUseJenkinsLogs || !resolvedPod) return;
    void fetchSelectedPodLogs(true);
    if (!livePolling) return;
    const timer = window.setInterval(() => {
      void fetchSelectedPodLogs(false);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [fetchSelectedPodLogs, livePolling, resolvedPod, shouldUseJenkinsLogs]);

  // 3. Jenkins SSE build logs when project is BUILDING / DEPLOYING
  useEffect(() => {
    if (jenkinsEventSourceRef.current) {
      jenkinsEventSourceRef.current.close();
      jenkinsEventSourceRef.current = null;
    }

    if (!shouldUseJenkinsLogs || !microserviceJenkinsLogTarget || !livePolling) {
      return;
    }
    if (!microserviceJenkinsLogTarget.queueItemId) return;

    const currentKey = jenkinsLogKey;
    const streamUrl = buildJenkinsQueueSseUrl(
      microserviceJenkinsLogTarget.jobName,
      microserviceJenkinsLogTarget.queueItemId,
    );
    jenkinsSequenceRef.current = 0;

    const eventSource = new EventSource(streamUrl);
    jenkinsEventSourceRef.current = eventSource;
    let streamDone = false;
    let receivedFirstChunk = false;

    eventSource.addEventListener("queued", (event: Event) => {
      const msg = parseStreamMessage((event as MessageEvent<string>).data || "");
      setJenkinsEntryState((curr) => ({
        ...curr,
        done: false,
        error: null,
        jobName: microserviceJenkinsLogTarget.jobName,
        key: currentKey,
        queueItemId:
          typeof msg?.queueItemId === "number"
            ? msg.queueItemId
            : microserviceJenkinsLogTarget.queueItemId,
        status: msg?.message || "Waiting for build pipeline",
      }));
    });

    eventSource.addEventListener("log", (event: Event) => {
      const msg = parseStreamMessage((event as MessageEvent<string>).data || "");
      const chunk = msg?.chunk || "";
      if (!chunk) return;
      const nextEntries = createJenkinsLogEntries(chunk, microserviceProject.id, () => {
        jenkinsSequenceRef.current += 1;
        return jenkinsSequenceRef.current;
      });
      if (nextEntries.length === 0) return;

      setJenkinsEntryState((curr) => {
        const base = curr.key === currentKey && receivedFirstChunk ? curr.entries : [];
        receivedFirstChunk = true;
        return {
          ...curr,
          buildNumber: typeof msg?.build === "number" ? msg.build : curr.buildNumber,
          done: false,
          entries: [...base, ...nextEntries].slice(-500),
          error: null,
          key: currentKey,
          status: "Streaming build logs",
        };
      });
    });

    eventSource.addEventListener("done", (event: Event) => {
      const msg = parseStreamMessage((event as MessageEvent<string>).data || "");
      const buildResult = normalizeJenkinsBuildResult(msg?.result);
      streamDone = true;
      markMicroserviceDeploymentCompleted(
        microserviceProject.id,
        microserviceJenkinsLogTarget.queueItemId,
      );
      if (buildResult === "SUCCESS") {
        clearMicroserviceDeploymentFailure(microserviceProject.id);
      } else {
        storeMicroserviceDeploymentFailure({
          projectId: microserviceProject.id,
          jenkinsJobName: microserviceJenkinsLogTarget.jobName,
          queueItemId: microserviceJenkinsLogTarget.queueItemId,
          message: `Build finished with ${buildResult}.`,
        });
      }
      setJenkinsEntryState((curr) => ({
        ...curr,
        done: true,
        error: buildResult === "SUCCESS" ? null : `Build finished with ${buildResult}.`,
        key: currentKey,
        status: buildResult === "SUCCESS" ? "Build completed" : "Build failed",
      }));
      eventSource.close();
      jenkinsEventSourceRef.current = null;
    });

    eventSource.addEventListener("error", (event: Event) => {
      if (streamDone) return;
      const msg = parseStreamMessage((event as MessageEvent<string>).data || "");
      const detail = msg?.detail || msg?.message || "Build log stream closed.";
      const failureMsg = extractJenkinsFailureMessage(detail);
      if (failureMsg) {
        markMicroserviceDeploymentCompleted(
          microserviceProject.id,
          microserviceJenkinsLogTarget.queueItemId,
        );
        storeMicroserviceDeploymentFailure({
          projectId: microserviceProject.id,
          jenkinsJobName: microserviceJenkinsLogTarget.jobName,
          queueItemId: microserviceJenkinsLogTarget.queueItemId,
          message: failureMsg,
        });
      }
      setJenkinsEntryState((curr) => ({
        ...curr,
        done: true,
        error: detail,
        key: currentKey,
        status: "Build stream disconnected",
      }));
      eventSource.close();
      jenkinsEventSourceRef.current = null;
    });

    return () => {
      streamDone = true;
      eventSource.close();
      if (jenkinsEventSourceRef.current === eventSource) {
        jenkinsEventSourceRef.current = null;
      }
    };
  }, [
    jenkinsLogKey,
    livePolling,
    microserviceJenkinsLogTarget,
    microserviceProject.id,
    shouldUseJenkinsLogs,
  ]);

  // Active entries (respecting Clear offset)
  const activeKey = shouldUseJenkinsLogs
    ? jenkinsLogKey
    : resolvedPod?.name || selectedService?.id || "";

  const rawActiveEntries = useMemo(
    () => (shouldUseJenkinsLogs ? liveJenkinsEntryState?.entries || [] : podLogEntries),
    [liveJenkinsEntryState?.entries, podLogEntries, shouldUseJenkinsLogs],
  );

  const activeEntries = useMemo(() => {
    const clearOffset = clearedAtSeq[activeKey] || 0;
    if (clearOffset > 0 && rawActiveEntries.length >= clearOffset) {
      return rawActiveEntries.slice(clearOffset);
    }
    return rawActiveEntries;
  }, [activeKey, clearedAtSeq, rawActiveEntries]);

  // Level counts
  const levelCounts = useMemo(() => {
    let error = 0;
    let warn = 0;
    let success = 0;
    let info = 0;
    for (const e of activeEntries) {
      if (e.level === "error") error++;
      else if (e.level === "warn") warn++;
      else if (e.level === "success") success++;
      else info++;
    }
    return { all: activeEntries.length, error, warn, success, info };
  }, [activeEntries]);

  // Filtered entries
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeEntries.filter((entry) => {
      if (levelFilter !== "all" && entry.level !== levelFilter) return false;
      if (!q) return true;
      return `${entry.timestamp} ${entry.source} ${entry.message}`
        .toLowerCase()
        .includes(q);
    });
  }, [activeEntries, levelFilter, searchQuery]);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    if (!autoScroll || !terminalRef.current) return;
    terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
  }, [filteredEntries.length, autoScroll]);

  // Actions
  const handleCopyLogs = async () => {
    if (filteredEntries.length === 0) {
      toast.info(translateNow("No log lines to copy."));
      return;
    }
    const text = filteredEntries
      .map((e) => (e.timestamp ? `[${e.timestamp}] ${e.message}` : e.message))
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(translateNow("Copied {0} log lines", [filteredEntries.length]));
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(translateNow("Failed to copy logs."));
    }
  };

  const handleDownloadLogs = () => {
    if (filteredEntries.length === 0) {
      toast.info(translateNow("No log lines to download."));
      return;
    }
    const text = filteredEntries
      .map((e) => (e.timestamp ? `[${e.timestamp}] ${e.message}` : e.message))
      .join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const filePrefix = resolvedPod?.name || selectedService?.name || microserviceProject.name;
    a.href = url;
    a.download = `${filePrefix}-logs.log`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(translateNow("Downloaded {0}-logs.log", [filePrefix]));
  };

  const handleClearView = () => {
    setClearedAtSeq((prev) => ({ ...prev, [activeKey]: rawActiveEntries.length }));
    toast.info(translateNow("Cleared log viewport"));
  };

  const handleRefreshAll = () => {
    setClearedAtSeq((prev) => ({ ...prev, [activeKey]: 0 }));
    void loadRuntimePods();
    void fetchSelectedPodLogs(true);
  };

  const scrollToBottom = () => {
    if (terminalRef.current) {
      terminalRef.current.scrollTo({
        top: terminalRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  };

  if (microserviceProject.services.length === 0) {
    return (
      <EmptySection
        title={t("No live logs available")}
        body="This microservice project does not have any services to stream logs from yet."
      />
    );
  }

  if (!shouldUseJenkinsLogs && !namespace) {
    return (
      <EmptySection
        title={t("No live logs available")}
        body="This microservice project does not have a runtime namespace yet."
      />
    );
  }

  const isLoadingPods = !shouldUseJenkinsLogs && podsLoadedKey !== serviceLogKey;
  const activeError = shouldUseJenkinsLogs
    ? liveJenkinsEntryState?.error
    : podsError || podLogsError;

  return (
    <div className="space-y-5">
      {/* KPI Header Strip */}
      <div className="a8s-stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {shouldUseJenkinsLogs ? t("Build Source") : t("Active Service")}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
              <Server className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-semibold tracking-tight text-content">
            {shouldUseJenkinsLogs
              ? microserviceJenkinsLogTarget?.jobName || "Pipeline"
              : selectedService?.name || "—"}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {shouldUseJenkinsLogs
              ? t(liveJenkinsEntryState?.status) || t("Streaming pipeline output")
              : selectedService?.framework || namespace}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.04 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {t("Running Pods")}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Box className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-lg font-semibold tracking-tight text-content">
              {activeServicePods.length}
            </p>
            <span className="text-xs font-medium text-muted">
              / {totalPodsCount}{" "}{t("project total")}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">
            {resolvedPod?.nodeName
              ? `Node: ${resolvedPod.nodeName} · ${resolvedPod.phase || "Running"}`
              : `Namespace: ${namespace}`}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {t("Buffered Lines")}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-500/12 text-slate-600 dark:text-slate-300">
              <Terminal className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-lg font-semibold tracking-tight text-content">
              {filteredEntries.length}
            </p>
            {filteredEntries.length !== activeEntries.length && (
              <span className="text-xs font-medium text-muted">
                {t("of")}{" "}{activeEntries.length}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {lastUpdatedLabel ? t("Synced at {0}", [lastUpdatedLabel]) : t("Tail limit: {0} lines", [tailLines])}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.12 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {t("Health Signals")}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <Activity className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLevelFilter(levelFilter === "error" ? "all" : "error")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition cursor-pointer ${
                levelFilter === "error"
                  ? "bg-rose-700 text-white "
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
              }`}
            >
              <AlertCircle className="h-3 w-3" />
              {levelCounts.error}{" "}{t("Errors")}
            </button>
            <button
              type="button"
              onClick={() => setLevelFilter(levelFilter === "warn" ? "all" : "warn")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition cursor-pointer ${
                levelFilter === "warn"
                  ? "bg-amber-700 text-white "
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
              }`}
            >
              <AlertTriangle className="h-3 w-3" />
              {levelCounts.warn}{" "}{t("Warns")}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {t("Click a badge to filter anomalies")}
          </p>
        </motion.div>
      </div>

      {/* Main Runtime Logs Studio Surface */}
      <div className="a8s-glass-card rounded-2xl p-5">
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dashboard-border-soft)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-content">
                {shouldUseJenkinsLogs ? t("Build Pipeline Logs") : t("Service Runtime Logs")}
              </h2>
              <p className="text-xs text-muted">
                {t("Live Kubernetes container logs streamed securely over your cluster agent.")}
              </p>
            </div>
          </div>

          {/* Primary Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                livePolling
                  ? resolvedPod || shouldUseJenkinsLogs
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/25"
                    : "bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/25"
                  : "a8s-glass-subcard text-muted"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  livePolling
                    ? resolvedPod || shouldUseJenkinsLogs
                      ? "animate-pulse bg-emerald-500"
                      : "animate-pulse bg-sky-500"
                    : "bg-content-muted/50"
                }`}
              />
              {livePolling
                ? resolvedPod
                  ? t("Live (3s)")
                  : shouldUseJenkinsLogs
                    ? t("Streaming")
                    : t("Watching pods")
                : t("Paused")}
            </span>

            {!shouldUseJenkinsLogs && (
              <Select
                value={String(tailLines)}
                onValueChange={(value) => setTailLines(Number(value))}
              >
                <SelectTrigger size="sm" aria-label={t("Tail lines")} className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {TAIL_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {t("Last")}{" "}{n}{" "}{t("lines")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <button
              type="button"
              onClick={() => setLivePolling((v) => !v)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                livePolling
                  ? "a8s-btn-glass"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              }`}
            >
              {livePolling ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {livePolling ? t("Pause") : t("Resume")}
            </button>

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isRefreshingLogs}
              className="a8s-btn-glass inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium disabled:opacity-50 cursor-pointer"
              title={t("Refresh pods & logs")}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingLogs ? "animate-spin" : ""}`} />
              {t("Refresh")}
            </button>

            <button
              type="button"
              onClick={handleCopyLogs}
              className="a8s-btn-glass inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium cursor-pointer"
              title={t("Copy visible logs")}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? t("Copied") : t("Copy")}
            </button>

            <button
              type="button"
              onClick={handleDownloadLogs}
              className="a8s-btn-glass inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium cursor-pointer"
              title={t("Download .log file")}
            >
              <Download className="h-3.5 w-3.5" />
              {t("Export")}
            </button>

            <button
              type="button"
              onClick={handleClearView}
              className="a8s-btn-glass inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium hover:border-rose-400/50 hover:text-rose-500 cursor-pointer"
              title={t("Clear log viewport")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Workspace Grid: Service Sidebar + Terminal */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[248px_minmax(0,1fr)]">
          {/* Left Service Selector Sidebar */}
          {!shouldUseJenkinsLogs && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  {t("Services (")}{microserviceProject.services.length})
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {totalPodsCount} pods
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {microserviceProject.services.map((service) => {
                  const pods = podsByServiceId[service.id] || [];
                  const isSelected = service.id === selectedService?.id;
                  const runningCount = pods.filter(
                    (p) => (p.phase || "").toLowerCase() === "running",
                  ).length;

                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => {
                        setSelectedServiceId(service.id);
                        setSelectedPodName("");
                      }}
                      className={`group flex min-w-[190px] flex-col gap-1 rounded-xl border p-3 text-left transition-all lg:min-w-0 cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground "
                          : "a8s-glass-subcard text-content hover:opacity-95"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              runningCount > 0
                                ? "bg-emerald-400"
                                : pods.length > 0
                                  ? "bg-amber-400"
                                  : isSelected
                                    ? "bg-primary-foreground/60"
                                    : "bg-content-muted/40"
                            }`}
                          />
                          <span className="truncate text-xs font-semibold">
                            {service.name}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isSelected
                              ? "bg-white/15 text-primary-foreground"
                              : pods.length > 0
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "a8s-glass-tray text-muted"
                          }`}
                        >
                          {pods.length} {pods.length === 1 ? "pod" : "pods"}
                        </span>
                      </div>
                      <span
                        className={`truncate pl-4 text-[11px] ${
                          isSelected ? "text-primary-foreground/80" : "text-muted"
                        }`}
                      >
                        {service.framework || "Microservice"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Right Log Studio */}
          <div className="flex min-w-0 flex-col gap-3">
            {/* Search + Level Filter Pills + View Toggles */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Filter logs by keyword, endpoint, or exception...")}
                  className="h-9 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)] focus:ring-2 focus:ring-primary/15"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Level Filter Pills */}
              <div className="a8s-glass-tray flex items-center gap-1 rounded-full p-1">
                {(
                  [
                    { id: "all", label: "All", count: levelCounts.all },
                    { id: "error", label: "Error", count: levelCounts.error },
                    { id: "warn", label: "Warn", count: levelCounts.warn },
                    { id: "info", label: "Info", count: levelCounts.info },
                  ] as const
                ).map((item) => {
                  const active = levelFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLevelFilter(item.id)}
                      className={`relative isolate inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                        active ? "text-white" : "text-muted hover:text-content"
                      }`}
                    >
                      {active ? (
                        <ActivePill
                          layoutId="microservice-log-level"
                          className={
                            item.id === "error"
                              ? "bg-rose-600"
                              : item.id === "warn"
                                ? "bg-amber-700"
                                : undefined
                          }
                        />
                      ) : null}
                      {t(item.label)}
                      <span
                        className={`text-[11px] ${
                          active ? "opacity-80" : "text-muted"
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Display Toggles */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setWrapLines((v) => !v)}
                  title={t("Toggle line wrapping")}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                    wrapLines
                      ? "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      : "a8s-btn-glass text-muted"
                  }`}
                >
                  <WrapText className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowTimestamps((v) => !v)}
                  title={t("Toggle timestamps")}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                    showTimestamps
                      ? "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      : "a8s-btn-glass text-muted"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Pod & Container Selector Strip (when pods exist) */}
            {!shouldUseJenkinsLogs && activeServicePods.length > 0 && (
              <div className="a8s-glass-subcard flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-muted">
                    <Layers className="h-3.5 w-3.5 text-muted" />
                    Pod:
                  </span>
                  {activeServicePods.length > 1 ? (
                    <Select
                      value={resolvedPod?.name || ""}
                      onValueChange={setSelectedPodName}
                    >
                      <SelectTrigger size="sm" aria-label="Pod" className="max-w-full min-w-0 font-mono text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {activeServicePods.map((p) => (
                          <SelectItem key={p.name} value={p.name} className="font-mono text-xs">
                            {p.name} ({p.phase || t("Running")})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800 ring-1 ring-slate-200">
                      {resolvedPod?.name}
                    </span>
                  )}

                  {availableContainers.length > 1 && (
                    <Select
                      value={selectedContainer || DEFAULT_CONTAINER}
                      onValueChange={(value) =>
                        setSelectedContainer(value === DEFAULT_CONTAINER ? "" : value)
                      }
                    >
                      <SelectTrigger size="sm" aria-label="Container" className="max-w-full min-w-0 font-mono text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={DEFAULT_CONTAINER} className="text-xs">
                          {t("Default container")}
                        </SelectItem>
                        {availableContainers.map((c) => (
                          <SelectItem key={c} value={c} className="font-mono text-xs">
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-soft">
                  {resolvedPod?.phase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {resolvedPod.phase}
                    </span>
                  )}
                  {resolvedPod?.nodeName && (
                    <span className="font-mono text-soft">
                      {resolvedPod.nodeName}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* macOS-style Dark Log Terminal */}
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1117]">
              {/* Terminal Chrome Bar */}
              <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#161b22] px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="truncate font-mono text-[11px] text-slate-400">
                    {namespace}
                    {resolvedPod ? ` / ${resolvedPod.name}` : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoScroll((v) => !v)}
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium transition ${
                      autoScroll
                        ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30"
                        : "bg-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {autoScroll ? t("Auto-scroll ON") : t("Auto-scroll OFF")}
                  </button>
                  <button
                    type="button"
                    onClick={scrollToBottom}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300 transition hover:bg-slate-700"
                    title={t("Jump to latest log line")}
                  >
                    <ArrowDown className="h-3 w-3" />
                    {t("Bottom")}
                  </button>
                </div>
              </div>

              {/* Inline Error Banner (if any) */}
              {activeError && (
                <div className="flex items-center justify-between gap-3 border-b border-rose-500/30 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300" />
                    <span className="break-all">{t(activeError)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRefreshAll}
                    className="shrink-0 rounded-full bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/30"
                  >
                    {t("Retry")}
                  </button>
                </div>
              )}

              {/* Log Lines Viewport */}
              <div
                ref={terminalRef}
                className="h-[480px] overflow-auto px-3 py-3 font-mono text-xs leading-[1.6] text-slate-200"
              >
                {isLoadingPods ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                    <RefreshCw className="h-5 w-5 animate-spin text-sky-700 dark:text-sky-300" />
                    <p className="text-xs">{t("Discovering running pods in")}{" "}{namespace}…</p>
                  </div>
                ) : !shouldUseJenkinsLogs && activeServicePods.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-slate-400">
                    <Box className="h-7 w-7 text-soft" />
                    <p className="text-sm font-semibold text-slate-300">
                      {t("No running pods found for")}{" "}{selectedService?.name}
                    </p>
                    <p className="max-w-md text-xs text-soft">
                      {t("Ensure your cluster agent is connected and the workload has started in")}{" "}
                      <span className="text-slate-300">{namespace}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={handleRefreshAll}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {t("Re-scan Pods")}
                    </button>
                  </div>
                ) : filteredEntries.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                    <Terminal className="h-6 w-6 text-soft" />
                    <p className="text-xs">
                      {activeEntries.length > 0
                        ? t("No log lines match your current search or level filter.")
                        : t("Waiting for container output…")}
                    </p>
                    {activeEntries.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setLevelFilter("all");
                        }}
                        className="mt-1 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-slate-700"
                      >
                        {t("Reset filters")}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {filteredEntries.map((entry, idx) => {
                      const levelBadge =
                        entry.level === "error"
                          ? {
                              label: "ERR",
                              cls: "bg-rose-500/10 text-rose-300 border-rose-500/30",
                              row: "bg-rose-500/[0.06] hover:bg-rose-500/[0.11]",
                              text: "text-rose-200",
                            }
                          : entry.level === "warn"
                            ? {
                                label: "WRN",
                                cls: "bg-amber-500/10 text-amber-300 border-amber-500/30",
                                row: "bg-amber-500/[0.05] hover:bg-amber-500/[0.1]",
                                text: "text-amber-100",
                              }
                            : entry.level === "success"
                              ? {
                                  label: "OK ",
                                  cls: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
                                  row: "hover:bg-white/[0.03]",
                                  text: "text-emerald-200",
                                }
                              : {
                                  label: "INF",
                                  cls: "bg-slate-800 text-slate-400 border-slate-700/80",
                                  row: "hover:bg-white/[0.03]",
                                  text: "text-slate-200",
                                };

                      return (
                        <div
                          key={entry.id}
                          className={`group flex items-start gap-2.5 rounded-xl px-2 py-0.5 ${levelBadge.row}`}
                        >
                          <span className="w-8 shrink-0 select-none text-right text-[11px] text-soft">
                            {idx + 1}
                          </span>
                          <span
                            className={`mt-0.5 shrink-0 select-none rounded-full border px-1 text-[11px] font-semibold ${levelBadge.cls}`}
                          >
                            {t(levelBadge.label)}
                          </span>
                          {showTimestamps && entry.timestamp && (
                            <span className="shrink-0 select-none text-[11px] text-soft">
                              {entry.timestamp}
                            </span>
                          )}
                          <span
                            className={`min-w-0 flex-1 ${levelBadge.text} ${
                              wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre"
                            }`}
                          >
                            {highlightSearchMatch(entry.message, searchQuery)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
