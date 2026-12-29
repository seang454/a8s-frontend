"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Filter, FileText, Pause, Play, RotateCcw, Search, Settings2, Check, MoreHorizontal } from "lucide-react";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithProjectReleaseRecord,
} from "@/types/live-project";
import {
  buildJenkinsQueueSseUrl,
  buildJenkinsSseUrl,
  parsePositiveInteger,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import { followJenkinsLog } from "@/lib/jenkins-log-stream";
import {
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { EnterpriseLogViewer } from "@/components/logs/EnterpriseLogViewer";
import { EmptyState } from "@/components/ui/empty-state";
import { LogLinesSkeleton } from "@/components/logs/LogLinesSkeleton";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { DeploymentResultBox, type DeploymentOutcome } from "@/components/projects/workspace/DeploymentResultBox";
import { findBuildFailureReason } from "@/lib/jenkins-build-failure";
import { ProblemBox } from "@/components/projects/workspace/ProblemBox";
import { useDiagnosis } from "@/lib/diagnosis";

type LogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  source: string;
  message: string;
};

type KubernetesPodRecord = {
  name: string;
  phase: string;
  podIP: string | null;
  nodeName: string | null;
};

type KubernetesPodSummaryRecord = {
  namespace: string;
  total: number;
  pods: KubernetesPodRecord[];
};

type ProjectPodTarget = {
  containerName?: string;
  podName: string;
  sourceLabel: string;
};

type PodDiscoveryState = {
  key: string;
  targets: ProjectPodTarget[];
  error: string | null;
};

type KubernetesEntryState = {
  key: string;
  entries: LogEntry[];
};

type JenkinsLogTarget = {
  buildNumber: number | null;
  jobName: string;
  queueItemId: number | null;
  release: LiveMonolithProjectReleaseRecord;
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

const MONOLITH_RELEASE_LOG_STORAGE_PREFIX = "a8s:monolith-release-log:";
const MONOLITH_RELEASE_LOG_STORAGE_EVENT = "a8s:monolith-release-log-storage";
const MAX_BROWSER_STORED_LOG_LENGTH = 1_000_000;

function isKubernetesPodSummaryRecord(
  value: KubernetesPodSummaryRecord | { message?: string } | null,
): value is KubernetesPodSummaryRecord {
  return Boolean(
    value &&
    typeof value === "object" &&
    "namespace" in value &&
    "total" in value &&
    "pods" in value &&
    Array.isArray(value.pods),
  );
}

function levelTone(level: LogEntry["level"]) {
  switch (level) {
    case "warn":
      return "var(--warning-fg)";
    case "error":
      return "var(--danger-fg)";
    case "success":
      return "var(--success-fg)";
    default:
      return "var(--dashboard-muted-strong)";
  }
}

function levelLabel(level: LogEntry["level"]) {
  switch (level) {
    case "warn":
      return "Warning";
    case "error":
      return "Error";
    case "success":
      return "Success";
    default:
      return "Info";
  }
}

function slugifyLogToken(value: string | null | undefined) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/g, "")
    .replace(/-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function truncateHostLabel(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return value.slice(0, maxLength).replace(/-+$/g, "");
}

function buildRuntimeServiceNameCandidates(
  projectName: string,
  serviceName: string,
) {
  const serviceSlug = slugifyLogToken(serviceName);
  const projectSlug = slugifyLogToken(projectName);
  const candidates = new Set<string>();

  if (projectSlug && serviceSlug) {
    candidates.add(truncateHostLabel(`${projectSlug}-${serviceSlug}`, 63));
  }
  if (serviceSlug) {
    candidates.add(truncateHostLabel(`workspace-stack-${serviceSlug}`, 63));
    candidates.add(serviceSlug);
  }

  return Array.from(candidates).filter(Boolean);
}

function inferLogLevel(message: string): LogEntry["level"] {
  const normalizedMessage = message.trim().toLowerCase();

  if (
    normalizedMessage.includes(" error") ||
    normalizedMessage.startsWith("error") ||
    normalizedMessage.includes(" exception") ||
    normalizedMessage.includes(" failed") ||
    normalizedMessage.includes(" failure") ||
    normalizedMessage.includes("refused") ||
    normalizedMessage.includes("unhealthy")
  ) {
    return "error";
  }

  if (
    normalizedMessage.includes(" warn") ||
    normalizedMessage.startsWith("warn") ||
    normalizedMessage.includes(" waiting") ||
    normalizedMessage.includes("retry")
  ) {
    return "warn";
  }

  if (
    normalizedMessage.includes(" started") ||
    normalizedMessage.includes(" ready") ||
    normalizedMessage.includes("registered") ||
    normalizedMessage.includes("success") ||
    normalizedMessage.includes(" 200 ") ||
    normalizedMessage.includes(" up")
  ) {
    return "success";
  }

  return "info";
}

function extractDeploymentStreamLogLine(
  eventName: string,
  eventData: string | null | undefined,
) {
  if (!eventData) {
    return null;
  }

  try {
    const payload = JSON.parse(eventData) as Record<string, unknown>;

    if (eventName === "deployment-event") {
      const reason =
        typeof payload.reason === "string" ? payload.reason : "Event";
      const message =
        typeof payload.message === "string" ? payload.message : "";
      return message ? `[${reason}] ${message}` : null;
    }

    if (eventName === "pod-log") {
      const pod = typeof payload.pod === "string" ? payload.pod : "pod";
      const content =
        typeof payload.content === "string" ? payload.content : "";
      return content ? `${pod}: ${content}` : null;
    }

    if (eventName === "console-log") {
      const content =
        typeof payload.content === "string" ? payload.content : "";
      return content || null;
    }
  } catch {
    return eventData.trim();
  }

  return null;
}

function matchProjectPods(
  microserviceProject: LiveMicroserviceProjectRecord,
  pods: KubernetesPodRecord[],
) {
  const matches: ProjectPodTarget[] = [];
  const seenPodNames = new Set<string>();

  for (const service of microserviceProject.services) {
    const candidates = buildRuntimeServiceNameCandidates(
      microserviceProject.name,
      service.name,
    );

    const matchingPods = pods
      .filter((pod) =>
        candidates.some(
          (candidate) =>
            pod.name === candidate || pod.name.startsWith(`${candidate}-`),
        ),
      )
      .sort((left, right) => left.name.localeCompare(right.name));

    for (const pod of matchingPods) {
      if (seenPodNames.has(pod.name)) {
        continue;
      }

      seenPodNames.add(pod.name);
      matches.push({
        podName: pod.name,
        sourceLabel: service.name,
      });
    }
  }

  return matches;
}

function matchDatabaseDeploymentPods(
  deployment: DatabaseDeploymentRecord,
  pods: KubernetesPodRecord[],
) {
  const candidates = new Set(
    [
      deployment.releaseName,
      deployment.serviceName,
      deployment.connectionServiceName,
    ]
      .map((value) => value?.trim())
      .filter((value): value is string => Boolean(value)),
  );

  return pods
    .filter((pod) =>
      Array.from(candidates).some(
        (candidate) =>
          pod.name === candidate || pod.name.startsWith(`${candidate}-`),
      ),
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((pod) => ({
      podName: pod.name,
      sourceLabel: deployment.engine || deployment.releaseName || "database",
    }));
}

function matchClusterDeploymentPods(
  cluster: ClusterConfigRecord,
  pods: KubernetesPodRecord[],
) {
  const releaseName = cluster.releaseName?.trim();
  const projectName = cluster.name?.trim();
  const engineName = cluster.engine?.trim();
  const candidates = Array.from(
    new Set(
      [
        releaseName,
        projectName,
        releaseName && engineName ? `${releaseName}-${engineName}` : null,
        projectName && engineName ? `${projectName}-${engineName}` : null,
      ]
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );

  if (candidates.length === 0) {
    return [];
  }

  return pods
    .filter(
      (pod) =>
        pod.phase.toLowerCase() === "running" &&
        !pod.name.includes("-initdb-") &&
        !pod.name.includes("-join-") &&
        !pod.name.startsWith("wait-") &&
        candidates.some(
          (candidate) =>
            pod.name === candidate || pod.name.startsWith(`${candidate}-`),
        ),
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((pod) => ({
      containerName: pod.name.includes("-pooler-")
        ? "pgbouncer"
        : "postgres",
      podName: pod.name,
      sourceLabel: pod.name.includes("-pooler-")
        ? `${cluster.engine || releaseName || projectName || "database"} pooler`
        : cluster.engine || releaseName || projectName || "database",
    }));
}

async function fetchNamespacePods(
  namespace: string,
  targetClusterName?: string | null,
): Promise<
  | { ok: true; data: KubernetesPodSummaryRecord }
  | { ok: false; message: string }
> {
  try {
    const requestUrl = new URL(
      `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods`,
      window.location.origin,
    );
    const normalizedTargetClusterName = targetClusterName?.trim();
    if (normalizedTargetClusterName) {
      requestUrl.searchParams.set("targetClusterName", normalizedTargetClusterName);
    }

    const response = await fetch(
      requestUrl.toString(),
      {
        method: "GET",
        cache: "no-store",
      },
    );
    const payload = (await response.json().catch(() => null)) as
      | KubernetesPodSummaryRecord
      | { message?: string }
      | null;

    if (!response.ok || !isKubernetesPodSummaryRecord(payload)) {
      return {
        ok: false as const,
        message:
          (payload &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : null) || "Could not load Kubernetes pods for this project.",
      };
    }

    return {
      ok: true as const,
      data: payload,
    };
  } catch {
    return {
      ok: false as const,
      message: "Could not reach the Kubernetes pod list route.",
    };
  }
}

function parseDatabaseStatusLogs(
  statusLog: string | null | undefined,
): LogEntry[] {
  if (!statusLog) return [];

  return statusLog
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      // Format is usually "[HH:mm:ss] message"
      const match = line.match(/^\[([\d:]+)\]\s*(.*)$/);
      const timestamp = match ? match[1] : "";
      const message = match ? match[2] : line;

      return {
        // Use a more stable ID than index to prevent flickering on re-renders
        id: `db-log-${timestamp}-${message.slice(0, 20)}`,
        timestamp,
        source: "",
        level: inferLogLevel(message),
        message: sanitizeLogText(message),
      };
    });
}

function resolveMonolithJenkinsLogTarget(
  monolithDetail: LiveMonolithProjectDetailRecord | null,
  releaseId: string | null = null,
): JenkinsLogTarget | null {
  if (!monolithDetail) {
    return null;
  }

  for (const release of monolithDetail.releases) {
    const buildNumber = parsePositiveInteger(release.buildNumber);
    const queueItemId = parsePositiveInteger(release.queueItemId);

    if ((!buildNumber && !queueItemId) || (releaseId && release.id !== releaseId)) {
      continue;
    }

    return {
      buildNumber,
      jobName: resolveJenkinsJobName(release.jenkinsJobName),
      queueItemId,
      release,
    };
  }

  return null;
}

function buildJenkinsLogTargetKey(target: JenkinsLogTarget | null) {
  if (!target) {
    return "";
  }

  return [
    target.release.id,
    target.jobName,
    target.buildNumber || "",
    target.queueItemId || "",
  ].join("|");
}

function createJenkinsLogEntries(
  chunk: string,
  releaseId: string,
  nextSequence: () => number,
) {
  return chunk
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const sequence = nextSequence();
      return {
        id: `jenkins-${releaseId}-${sequence}`,
        timestamp: new Date().toLocaleTimeString(),
        source: "jenkins",
        level: inferLogLevel(line),
        message: sanitizeLogText(line),
      } satisfies LogEntry;
    });
}

function createStoredJenkinsLogEntries(
  logText: string | null,
  release: LiveMonolithProjectReleaseRecord,
) {
  if (!logText) {
    return [];
  }

  const storedTimestamp = formatStoredLogTimestamp(
    release.deployedAt || release.updatedAt || release.createdAt,
  );

  return logText
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map(
      (line, index) =>
        ({
          id: `jenkins-stored-${release.id}-${index}`,
          timestamp: storedTimestamp,
          source: "jenkins",
          level: inferLogLevel(line),
          message: sanitizeLogText(line),
        }) satisfies LogEntry,
    );
}

function formatStoredLogTimestamp(value: string | null | undefined) {
  if (!value) {
    return "stored";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "stored";
  }

  return parsed.toLocaleTimeString();
}

function getBrowserStoredReleaseLog(releaseId: string | null | undefined) {
  if (typeof window === "undefined" || !releaseId) {
    return null;
  }

  try {
    return window.localStorage.getItem(
      `${MONOLITH_RELEASE_LOG_STORAGE_PREFIX}${releaseId}`,
    );
  } catch {
    return null;
  }
}

function subscribeBrowserStoredReleaseLog(
  releaseId: string | null | undefined,
  onStoreChange: () => void,
) {
  if (typeof window === "undefined" || !releaseId) {
    return () => {};
  }

  const storageKey = `${MONOLITH_RELEASE_LOG_STORAGE_PREFIX}${releaseId}`;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === storageKey) {
      onStoreChange();
    }
  };
  const handleLocalWrite = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(MONOLITH_RELEASE_LOG_STORAGE_EVENT, handleLocalWrite);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(
      MONOLITH_RELEASE_LOG_STORAGE_EVENT,
      handleLocalWrite,
    );
  };
}

function writeBrowserStoredReleaseLog(
  releaseId: string | null | undefined,
  logText: string,
) {
  if (typeof window === "undefined" || !releaseId || !logText) {
    return;
  }

  const normalizedLog =
    logText.length <= MAX_BROWSER_STORED_LOG_LENGTH
      ? logText
      : logText.slice(-MAX_BROWSER_STORED_LOG_LENGTH);
  try {
    window.localStorage.setItem(
      `${MONOLITH_RELEASE_LOG_STORAGE_PREFIX}${releaseId}`,
      normalizedLog,
    );
    window.dispatchEvent(new Event(MONOLITH_RELEASE_LOG_STORAGE_EVENT));
  } catch {
    // Browser storage is a convenience cache; Jenkins/backend replay remains the source of truth.
  }
}

function isTerminalReleaseStatus(status: string | null | undefined) {
  const normalizedStatus = status?.trim().toUpperCase();
  return normalizedStatus === "DEPLOYED" || normalizedStatus === "FAILED";
}

/** How a build ended, from the result of Jenkins or the saved status. Null while it is running. */
function readDeploymentOutcome(value: string | null | undefined): DeploymentOutcome | null {
  switch (value?.trim().toUpperCase()) {
    case "SUCCESS":
    case "DEPLOYED":
      return "success";
    case "FAILURE":
    case "FAILED":
    case "UNSTABLE":
      return "failed";
    case "ABORTED":
    case "CANCELED":
    case "NOT_BUILT":
      return "canceled";
    default:
      return null;
  }
}

export function ProjectLogsSection({
  databaseDeployments,
  clusterProject,
  monolithDetail,
  microserviceProject,
  releaseId = null,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  clusterProject?: ClusterConfigRecord | null;
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
  /** The deployment whose build log is wanted; the newest without it */
  releaseId?: string | null;
}) {
  const { t } = useDashboardI18n();
  const dbStatusLog = databaseDeployments[0]?.statusLog;
  const databaseStatusEntries = useMemo(
    () => parseDatabaseStatusLogs(dbStatusLog),
    [dbStatusLog],
  );
  const [streaming, setStreaming] = useState(true);
  const [followLogs, setFollowLogs] = useState(true);
  const [filter, setFilter] = useState("");
  const [selectedLevels, setSelectedLevels] = useState<Set<LogEntry["level"]>>(new Set(["info", "warn", "error", "success"]));
  const [wrapText, setWrapText] = useState(true);
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [optionsMenuOpen, setOptionsMenuOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const optionsMenuRef = useRef<HTMLDivElement>(null);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setFilterMenuOpen(false);
      }
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(event.target as Node)) {
        setOptionsMenuOpen(false);
      }
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setActionsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [kubernetesStreamResetKey, setKubernetesStreamResetKey] = useState(0);
  const [jenkinsStreamResetKey, setJenkinsStreamResetKey] = useState(0);
  const kubernetesEventSourcesRef = useRef<EventSource[]>([]);
  const logSequenceRef = useRef(0);
  const [podDiscoveryState, setPodDiscoveryState] = useState<PodDiscoveryState>(
    {
      key: "",
      targets: [],
      error: null,
    },
  );
  const [databasePodDiscoveryState, setDatabasePodDiscoveryState] =
    useState<PodDiscoveryState>({
      key: "",
      targets: [],
      error: null,
    });
  const [kubernetesEntryState, setKubernetesEntryState] =
    useState<KubernetesEntryState>({
      key: "",
      entries: [],
    });
  const [databaseStreamState, setDatabaseStreamState] = useState<KubernetesEntryState>({
    key: "",
    entries: [],
  });

  // With the key of its log, so the result of the build before is never shown for a new one
  const [buildResult, setBuildResult] = useState<{ key: string; result: string } | null>(null);
  const [jenkinsEntryState, setJenkinsEntryState] = useState<JenkinsEntryState>(
    {
      buildNumber: null,
      done: false,
      entries: [],
      error: null,
      jobName: null,
      key: "",
      queueItemId: null,
      status: "Waiting for Jenkins",
    },
  );
  const latestDatabaseDeployment = databaseDeployments[0] ?? null;
  const latestClusterDeployment = latestDatabaseDeployment
    ? null
    : (clusterProject ?? null);
  const isDatabaseProject =
    Boolean(latestDatabaseDeployment) || Boolean(latestClusterDeployment);

  const databaseLogKey = useMemo(() => {
    if (latestDatabaseDeployment) {
      return `${latestDatabaseDeployment.id}|${latestDatabaseDeployment.updatedAt}`;
    }
    if (latestClusterDeployment) {
      return [
        latestClusterDeployment.clusterId,
        latestClusterDeployment.namespace,
        latestClusterDeployment.releaseName,
        latestClusterDeployment.updatedAt,
      ].join("|");
    }
    return "";
  }, [latestClusterDeployment, latestDatabaseDeployment]);

  const newestJenkinsLogTarget = useMemo(() => resolveMonolithJenkinsLogTarget(monolithDetail), [monolithDetail]);
  // The build that was asked for; the newest when there is none, or when it was deleted
  const monolithJenkinsLogTarget = useMemo(
    () => (releaseId ? resolveMonolithJenkinsLogTarget(monolithDetail, releaseId) : null) ?? newestJenkinsLogTarget,
    [monolithDetail, newestJenkinsLogTarget, releaseId],
  );
  const isOlderBuild = Boolean(
    monolithJenkinsLogTarget && monolithJenkinsLogTarget.release.id !== newestJenkinsLogTarget?.release.id,
  );
  const jenkinsLogKey = useMemo(
    () => buildJenkinsLogTargetKey(monolithJenkinsLogTarget),
    [monolithJenkinsLogTarget],
  );
  // Plain values, because the project is loaded again regularly and the log must not be opened again each time.
  const monolithReleaseId = monolithJenkinsLogTarget?.release.id;
  const jenkinsJobName = monolithJenkinsLogTarget?.jobName;
  const jenkinsBuildNumber = monolithJenkinsLogTarget?.buildNumber;
  const jenkinsQueueItemId = monolithJenkinsLogTarget?.queueItemId;
  const subscribeBrowserStoredJenkinsLog = useCallback(
    (onStoreChange: () => void) =>
      subscribeBrowserStoredReleaseLog(monolithReleaseId, onStoreChange),
    [monolithReleaseId],
  );
  const getBrowserStoredJenkinsLogSnapshot = useCallback(
    () => getBrowserStoredReleaseLog(monolithReleaseId),
    [monolithReleaseId],
  );
  const browserStoredJenkinsLogText = useSyncExternalStore(
    subscribeBrowserStoredJenkinsLog,
    getBrowserStoredJenkinsLogSnapshot,
    () => null,
  );
  const storedJenkinsLogText =
    monolithJenkinsLogTarget?.release.logText || browserStoredJenkinsLogText;
  const storedJenkinsEntries = useMemo(
    () =>
      monolithJenkinsLogTarget
        ? createStoredJenkinsLogEntries(
            storedJenkinsLogText,
            monolithJenkinsLogTarget.release,
          )
        : [],
    [monolithJenkinsLogTarget, storedJenkinsLogText],
  );
  const isShowingStoredJenkinsLog = Boolean(
    monolithJenkinsLogTarget &&
    storedJenkinsEntries.length > 0 &&
    isTerminalReleaseStatus(monolithJenkinsLogTarget.release.status),
  );
  const currentJenkinsEntryState =
    jenkinsEntryState.key === jenkinsLogKey ? jenkinsEntryState : null;
  const fallbackJenkinsStatus = monolithJenkinsLogTarget
    ? isShowingStoredJenkinsLog
      ? "Stored Jenkins log"
      : streaming
        ? monolithJenkinsLogTarget.buildNumber
          ? `Opening Jenkins build #${monolithJenkinsLogTarget.buildNumber}`
          : `Waiting for Jenkins queue #${monolithJenkinsLogTarget.queueItemId}`
        : "Jenkins stream paused"
    : "Waiting for Jenkins";
  const liveJenkinsEntryState =
    streaming && !isShowingStoredJenkinsLog ? currentJenkinsEntryState : null;
  const microserviceLogKey = useMemo(() => {
    if (!microserviceProject?.id || !microserviceProject.workspaceNamespace) {
      return "";
    }

    return [
      microserviceProject.id,
      microserviceProject.workspaceNamespace,
      microserviceProject.updatedAt,
      microserviceProject.services.map((service) => service.name).join(","),
    ].join("|");
  }, [microserviceProject]);

  const shouldUseKubernetesLogs = Boolean(
    microserviceProject?.workspaceNamespace &&
    microserviceProject.services.length > 0,
  );
  const shouldUseDatabasePodLogs = Boolean(
    (latestDatabaseDeployment?.namespace &&
      latestDatabaseDeployment.releaseName) ||
      (latestClusterDeployment?.namespace &&
        (latestClusterDeployment.releaseName ||
          latestClusterDeployment.name ||
          latestClusterDeployment.clusterId)),
  );
  // const shouldUseJenkinsLogs =
  //   !isDatabaseProject && !shouldUseKubernetesLogs && Boolean(monolithJenkinsLogTarget);
  const shouldUseJenkinsLogs =
    !shouldUseDatabasePodLogs &&
    !shouldUseKubernetesLogs &&
    Boolean(monolithJenkinsLogTarget);
  const podTargets = useMemo(
    () =>
      podDiscoveryState.key === microserviceLogKey
        ? podDiscoveryState.targets
        : [],
    [microserviceLogKey, podDiscoveryState.key, podDiscoveryState.targets],
  );

  const kubernetesError =
    podDiscoveryState.key === microserviceLogKey
      ? podDiscoveryState.error
      : null;
  const databasePodTargets = useMemo(
    () =>
      databasePodDiscoveryState.key === databaseLogKey
        ? databasePodDiscoveryState.targets
        : [],
    [
      databaseLogKey,
      databasePodDiscoveryState.key,
      databasePodDiscoveryState.targets,
    ],
  );

  const kubernetesLoading =
    shouldUseKubernetesLogs && podDiscoveryState.key !== microserviceLogKey;

  const kubernetesEntries =
    kubernetesEntryState.key === microserviceLogKey
      ? kubernetesEntryState.entries
      : [];
  const databaseEntries =
    databaseStreamState.key === databaseLogKey
      ? databaseStreamState.entries
      : [];
  const jenkinsEntries = liveJenkinsEntryState
    ? liveJenkinsEntryState.entries
    : storedJenkinsEntries;
  const jenkinsStatus = liveJenkinsEntryState
    ? liveJenkinsEntryState.status
    : fallbackJenkinsStatus;
  const jenkinsError = liveJenkinsEntryState
    ? liveJenkinsEntryState.error
    : null;
  const deploymentOutcome =
    shouldUseJenkinsLogs && monolithJenkinsLogTarget
      ? (readDeploymentOutcome(buildResult?.key === jenkinsLogKey ? buildResult.result : null) ??
        readDeploymentOutcome(monolithJenkinsLogTarget.release.status))
      : null;
  const failureReason = useMemo(
    () =>
      deploymentOutcome === "failed"
        ? findBuildFailureReason(jenkinsEntries.map((entry) => entry.message).join("\n"))
        : null,
    [deploymentOutcome, jenkinsEntries],
  );
  const diagnosis = useDiagnosis(
    monolithDetail?.project.id ?? "",
    Boolean(monolithDetail) && (deploymentOutcome === "failed" || (deploymentOutcome === "success" && !isOlderBuild)),
    isOlderBuild ? monolithReleaseId : null,
  );
  const activeEntries = shouldUseKubernetesLogs
    ? kubernetesEntries
    : isDatabaseProject
      ? databaseEntries.length > 0
        ? databaseEntries
        : databaseStatusEntries
      : jenkinsEntries;
  // A database with no pod to follow can still have a saved status log.
  const isSavedLogOnly =
    !shouldUseKubernetesLogs &&
    !shouldUseDatabasePodLogs &&
    !shouldUseJenkinsLogs;
  const databaseError =
    databasePodDiscoveryState.key === databaseLogKey
      ? databasePodDiscoveryState.error
      : null;
  const databaseLoading =
    shouldUseDatabasePodLogs && databasePodDiscoveryState.key !== databaseLogKey;
  const streamSummaryLabel = shouldUseKubernetesLogs
    ? streaming
      ? podTargets.length > 0
        ? `Streaming ${podTargets.length} pod${podTargets.length === 1 ? "" : "s"}`
        : "Watching for pods"
      : "Pod stream paused"
    : shouldUseDatabasePodLogs
      ? streaming
        ? databasePodTargets.length > 0
          ? `Streaming ${databasePodTargets.length} database pod${databasePodTargets.length === 1 ? "" : "s"}`
          : "Watching for database pod"
        : "Database stream paused"
    : shouldUseJenkinsLogs
      ? isShowingStoredJenkinsLog
        ? "Stored Jenkins log"
        : streaming
          ? jenkinsStatus
          : "Jenkins stream paused"
      : "Saved status log";
  const sourceSummaryLabel = shouldUseKubernetesLogs
    ? podTargets.length > 0
      ? `${podTargets.length} active source${podTargets.length === 1 ? "" : "s"}`
      : "No runtime sources yet"
    : shouldUseDatabasePodLogs && latestDatabaseDeployment
      ? databasePodTargets.length > 0
        ? `${latestDatabaseDeployment.releaseName} runtime source`
        : `${latestDatabaseDeployment.releaseName} awaiting pod`
    : shouldUseDatabasePodLogs && latestClusterDeployment
      ? databasePodTargets.length > 0
        ? `${latestClusterDeployment.releaseName} runtime source`
        : `${latestClusterDeployment.releaseName} awaiting pod`
    : shouldUseJenkinsLogs && monolithJenkinsLogTarget
      ? monolithJenkinsLogTarget.buildNumber
        ? `Build #${monolithJenkinsLogTarget.buildNumber} on ${monolithJenkinsLogTarget.jobName}`
        : `Queue #${monolithJenkinsLogTarget.queueItemId} on ${monolithJenkinsLogTarget.jobName}`
      : latestDatabaseDeployment?.releaseName || "Saved status log";
  const streamHealthy =
    streaming &&
    deploymentOutcome !== "failed" &&
    !kubernetesError &&
    !jenkinsError &&
    !isShowingStoredJenkinsLog &&
    !isSavedLogOnly &&
    (!shouldUseDatabasePodLogs ||
      databaseEntries.length > 0 ||
      (databasePodTargets.length > 0 && !databaseError));
  const streamStateLabel =
    isSavedLogOnly || isShowingStoredJenkinsLog
      ? "Saved"
      : !streaming
        ? "Paused"
        : streamHealthy
          ? "Live"
          : "Waiting";

  useEffect(() => {
    const activeProject = microserviceProject;
    const namespace = activeProject?.workspaceNamespace?.trim() || "";

    if (!shouldUseKubernetesLogs || !activeProject || !namespace) {
      return;
    }

    const resolvedProject: LiveMicroserviceProjectRecord = activeProject;
    const resolvedNamespace = namespace;

    let cancelled = false;

    async function loadPods() {
      const result = await fetchNamespacePods(resolvedNamespace);
      if (cancelled) {
        return;
      }

      if (!result.ok) {
        setPodDiscoveryState({
          key: microserviceLogKey,
          targets: [],
          error: result.message,
        });
        return;
      }

      setPodDiscoveryState({
        key: microserviceLogKey,
        targets: matchProjectPods(resolvedProject, result.data.pods),
        error: null,
      });
    }

    void loadPods();
    const timer = window.setInterval(loadPods, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [microserviceLogKey, microserviceProject, shouldUseKubernetesLogs]);

  useEffect(() => {
    const deployment = latestDatabaseDeployment;
    const cluster = latestClusterDeployment;
    const namespace =
      deployment?.namespace?.trim() || cluster?.namespace?.trim() || "";
    const targetClusterName = cluster?.targetClusterName?.trim() || null;

    if (!shouldUseDatabasePodLogs || (!deployment && !cluster) || !namespace) {
      return;
    }

    const resolvedDeployment = deployment;
    const resolvedCluster = cluster;
    let cancelled = false;

    async function loadDatabasePods() {
      const result = await fetchNamespacePods(namespace, targetClusterName);
      if (cancelled) {
        return;
      }

      if (!result.ok) {
        setDatabasePodDiscoveryState({
          key: databaseLogKey,
          targets: [],
          error: result.message,
        });
        return;
      }

      const targets = resolvedDeployment
        ? matchDatabaseDeploymentPods(resolvedDeployment, result.data.pods)
        : resolvedCluster
          ? matchClusterDeploymentPods(resolvedCluster, result.data.pods)
          : [];
      // Keep the same list while the pods are unchanged. A new one reopens the
      // stream, which replays its last lines as if they had just arrived.
      setDatabasePodDiscoveryState((current) => ({
        key: databaseLogKey,
        targets:
          current.key === databaseLogKey &&
          JSON.stringify(current.targets) === JSON.stringify(targets)
            ? current.targets
            : targets,
        error: null,
      }));
    }

    void loadDatabasePods();
    const timer = window.setInterval(loadDatabasePods, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    databaseLogKey,
    latestClusterDeployment,
    latestDatabaseDeployment,
    shouldUseDatabasePodLogs,
  ]);

  useEffect(() => {
    kubernetesEventSourcesRef.current.forEach((eventSource) =>
      eventSource.close(),
    );
    kubernetesEventSourcesRef.current = [];

    if (
      !shouldUseKubernetesLogs ||
      !streaming ||
      !microserviceProject?.workspaceNamespace ||
      podTargets.length === 0
    ) {
      return;
    }

    const nextSources = podTargets.map((target) => {
      const streamUrl = new URL(
        `/api/kubernetes/namespaces/${encodeURIComponent(
          microserviceProject.workspaceNamespace!,
        )}/pods/${encodeURIComponent(target.podName)}/logs`,
        window.location.origin,
      );
      streamUrl.searchParams.set("tailLines", "40");

      const eventSource = new EventSource(streamUrl.toString());
      eventSource.addEventListener("log", (event) => {
        const rawMessage =
          typeof event.data === "string" ? event.data.trimEnd() : "";
        const message = sanitizeLogText(rawMessage, [
          microserviceProject.workspaceNamespace,
          target.podName,
        ]);
        if (!message) {
          return;
        }

        setKubernetesEntryState((currentState) => {
          const currentEntries =
            currentState.key === microserviceLogKey ? currentState.entries : [];
          logSequenceRef.current += 1;
          const nextEntry: LogEntry = {
            id: `pod-${logSequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            source: sanitizeLogText(target.sourceLabel, [target.podName]),
            level: inferLogLevel(message),
            message,
          };
          return {
            key: microserviceLogKey,
            entries: [...currentEntries.slice(-199), nextEntry],
          };
        });
      });
      return eventSource;
    });

    kubernetesEventSourcesRef.current = nextSources;

    return () => {
      nextSources.forEach((eventSource) => eventSource.close());
      kubernetesEventSourcesRef.current = [];
    };
  }, [
    kubernetesStreamResetKey,
    microserviceLogKey,
    microserviceProject?.workspaceNamespace,
    podTargets,
    shouldUseKubernetesLogs,
    streaming,
  ]);

  useEffect(() => {
    if (
      !shouldUseDatabasePodLogs ||
      !streaming ||
      (!latestDatabaseDeployment && !latestClusterDeployment)
    ) {
      return;
    }

    const namespace =
      latestDatabaseDeployment?.namespace?.trim() ||
      latestClusterDeployment?.namespace?.trim();
    const releaseName = latestClusterDeployment?.releaseName?.trim() || "";
    const targetClusterName =
      latestClusterDeployment?.targetClusterName?.trim() || null;
    if (!namespace || (!latestClusterDeployment && databasePodTargets.length === 0)) {
      return;
    }

    if (latestClusterDeployment) {
      if (!releaseName) {
        return;
      }

      const streamUrl = new URL(
        `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/releases/${encodeURIComponent(releaseName)}/deployment-stream`,
        window.location.origin,
      );

      if (targetClusterName) {
        streamUrl.searchParams.set("targetClusterName", targetClusterName);
      }

      const eventSource = new EventSource(streamUrl.toString());
      const appendStreamEntry = (
        eventName: string,
        event: MessageEvent<string>,
      ) => {
        const message = extractDeploymentStreamLogLine(eventName, event.data);
        if (!message) {
          return;
        }

        setDatabaseStreamState((currentState) => {
          const currentEntries =
            currentState.key === databaseLogKey
              ? currentState.entries
              : [];
          logSequenceRef.current += 1;
          const nextEntry: LogEntry = {
            id: `database-deployment-${logSequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            source: releaseName,
            level: inferLogLevel(message),
            message,
          };
          return {
            key: databaseLogKey,
            entries: [...currentEntries.slice(-299), nextEntry],
          };
        });
      };

      eventSource.addEventListener("open", (event) =>
        appendStreamEntry("console-log", event as MessageEvent<string>),
      );
      eventSource.addEventListener("console-log", (event) =>
        appendStreamEntry("console-log", event as MessageEvent<string>),
      );
      eventSource.addEventListener("deployment-event", (event) =>
        appendStreamEntry("deployment-event", event as MessageEvent<string>),
      );
      eventSource.addEventListener("pod-log", (event) =>
        appendStreamEntry("pod-log", event as MessageEvent<string>),
      );
      eventSource.onerror = () => {
        setDatabasePodDiscoveryState((currentState) =>
          currentState.key === databaseLogKey
            ? {
                ...currentState,
                error:
                  "Database cluster deployment stream paused. Refresh the stream to reconnect.",
              }
            : currentState,
        );
      };

      return () => {
        eventSource.close();
      };
    }

    const nextSources = databasePodTargets.map((target) => {
      const streamUrl = new URL(
        `/api/kubernetes/namespaces/${encodeURIComponent(
          namespace,
        )}/pods/${encodeURIComponent(target.podName)}/logs`,
        window.location.origin,
      );
      streamUrl.searchParams.set("tailLines", "80");
      if (target.containerName) {
        streamUrl.searchParams.set("container", target.containerName);
      }
      if (targetClusterName) {
        streamUrl.searchParams.set("targetClusterName", targetClusterName);
      }

      const eventSource = new EventSource(streamUrl.toString());
      eventSource.addEventListener("open", () => {
        setDatabasePodDiscoveryState((currentState) =>
          currentState.key === databaseLogKey
            ? { ...currentState, error: null }
            : currentState,
        );
      });
      eventSource.addEventListener("log", (event) => {
        const rawMessage =
          typeof event.data === "string" ? event.data.trimEnd() : "";
        const message = sanitizeLogText(rawMessage, [namespace, target.podName]);
        if (!message) {
          return;
        }

        setDatabaseStreamState((currentState) => {
          const currentEntries =
            currentState.key === databaseLogKey
              ? currentState.entries
              : [];
          logSequenceRef.current += 1;
          const nextEntry: LogEntry = {
            id: `database-pod-${logSequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            source: sanitizeLogText(target.sourceLabel, [target.podName]),
            level: inferLogLevel(message),
            message,
          };
          return {
            key: databaseLogKey,
            entries: [...currentEntries.slice(-299), nextEntry],
          };
        });
      });
      eventSource.onerror = () => {
        setDatabasePodDiscoveryState((currentState) =>
          currentState.key === databaseLogKey
            ? {
                ...currentState,
                error:
                  "Database pod log stream is not returning lines yet. Check the backend log stream route or try refreshing the stream.",
              }
            : currentState,
        );
      };
      return eventSource;
    });

    return () => {
      nextSources.forEach((eventSource) => eventSource.close());
    };
  }, [
    databaseLogKey,
    databasePodTargets,
    latestClusterDeployment,
    latestDatabaseDeployment,
    shouldUseDatabasePodLogs,
    streaming,
  ]);
  useEffect(() => {
    if (
      !shouldUseJenkinsLogs ||
      !monolithReleaseId ||
      !jenkinsJobName ||
      !streaming ||
      isShowingStoredJenkinsLog
    ) {
      return;
    }

    const currentKey = jenkinsLogKey;
    const streamUrl = jenkinsBuildNumber
      ? buildJenkinsSseUrl(jenkinsJobName, jenkinsBuildNumber)
      : jenkinsQueueItemId
        ? buildJenkinsQueueSseUrl(jenkinsJobName, jenkinsQueueItemId)
        : null;

    if (!streamUrl) {
      return;
    }

    let sequence = 0;
    let logText = "";

    return followJenkinsLog(streamUrl, {
      onWaiting: (message) =>
        setJenkinsEntryState((currentState) => ({
          ...currentState,
          key: currentKey,
          queueItemId: message?.queueItemId ?? currentState.queueItemId,
          status:
            message?.message ||
            `Waiting for Jenkins queue #${jenkinsQueueItemId}`,
        })),
      onLog: (chunk, build, fromStart) => {
        logText = fromStart ? chunk : logText + chunk;
        const nextEntries = createJenkinsLogEntries(
          chunk,
          monolithReleaseId,
          () => (sequence += 1),
        );

        setJenkinsEntryState((currentState) => ({
          ...currentState,
          buildNumber: build ?? currentState.buildNumber,
          entries: [
            ...(currentState.key === currentKey && !fromStart
              ? currentState.entries
              : []),
            ...nextEntries,
          ].slice(-500),
          error: null,
          key: currentKey,
          status: build
            ? `Streaming Jenkins build #${build}`
            : currentState.status,
        }));
      },
      onHeartbeat: () =>
        setJenkinsEntryState((currentState) => ({
          ...currentState,
          key: currentKey,
          status: currentState.buildNumber
            ? `Streaming Jenkins build #${currentState.buildNumber}`
            : currentState.status,
        })),
      onDone: (message) => {
        // Only a complete log is kept, so a replay never shows half of one.
        writeBrowserStoredReleaseLog(monolithReleaseId, logText);
        if (message?.result) {
          setBuildResult({ key: currentKey, result: message.result });
        }
        const outcome = readDeploymentOutcome(message?.result);
        setJenkinsEntryState((currentState) => ({
          ...currentState,
          buildNumber: message?.build ?? currentState.buildNumber,
          done: true,
          error: null,
          key: currentKey,
          status:
            outcome === "failed"
              ? "Jenkins build failed"
              : outcome === "canceled"
                ? "Jenkins build canceled"
                : "Jenkins build completed",
        }));
      },
      onError: (detail) =>
        setJenkinsEntryState((currentState) => ({
          ...currentState,
          done: true,
          entries: currentState.key === currentKey ? currentState.entries : [],
          error: detail,
          key: currentKey,
          status: "Jenkins stream failed",
        })),
    });
  }, [
    isShowingStoredJenkinsLog,
    jenkinsBuildNumber,
    jenkinsJobName,
    jenkinsLogKey,
    jenkinsQueueItemId,
    jenkinsStreamResetKey,
    monolithReleaseId,
    shouldUseJenkinsLogs,
    streaming,
  ]);

  const filteredEntries = useMemo(() => {
    const normalizedFilter = filter.trim().toLowerCase();
    return activeEntries.filter((entry) => {
      const matchesFilter = !normalizedFilter || 
        `${entry.source} ${entry.message} ${entry.level}`.toLowerCase().includes(normalizedFilter);
      const matchesLevel = selectedLevels.has(entry.level);
      return matchesFilter && matchesLevel;
    });
  }, [activeEntries, filter, selectedLevels]);
  const hasFilter = filter.trim().length > 0;
  const showDatabasePlaceholder =
    shouldUseDatabasePodLogs &&
    activeEntries.length === 0 &&
    (databaseLoading ||
      Boolean(databaseError) ||
      databasePodTargets.length === 0);
  const showEmptyBufferedState =
    !kubernetesLoading &&
    !kubernetesError &&
    !jenkinsError &&
    !showDatabasePlaceholder &&
    (!shouldUseKubernetesLogs || podTargets.length > 0) &&
    activeEntries.length === 0;
  const showEmptyFilteredState =
    activeEntries.length > 0 && filteredEntries.length === 0;
  const showRuntimePlaceholder =
    shouldUseKubernetesLogs &&
    (kubernetesLoading || Boolean(kubernetesError) || podTargets.length === 0);
  const showJenkinsErrorPlaceholder =
    shouldUseJenkinsLogs && Boolean(jenkinsError) && activeEntries.length === 0;

  if (isSavedLogOnly && activeEntries.length === 0) {
    return (
      <EmptySection
        title="No logs yet"
        body="There is no log source for this project yet. Logs appear here once it has been deployed."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {isOlderBuild && monolithDetail && monolithJenkinsLogTarget ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <p className="m-0 text-[13.5px] text-soft">
            {t("You are looking at build #{0}. It is not the newest one.", [monolithJenkinsLogTarget.buildNumber ?? "-"])}
          </p>
          <Link href={`/project/${monolithDetail.project.id}/logs`} className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
            {t("Show the newest build")}
          </Link>
        </div>
      ) : null}
      {deploymentOutcome && monolithDetail && monolithJenkinsLogTarget ? (
        <DeploymentResultBox
          key={jenkinsLogKey}
          projectId={monolithDetail.project.id}
          outcome={deploymentOutcome}
          buildNumber={liveJenkinsEntryState?.buildNumber ?? monolithJenkinsLogTarget.buildNumber}
          deployUrl={monolithDetail.project.deployUrl}
          reason={diagnosis ? "See below what went wrong and how to fix it." : failureReason}
          older={isOlderBuild}
        />
      ) : null}
      {deploymentOutcome && monolithDetail && diagnosis ? (
        <ProblemBox projectId={monolithDetail.project.id} diagnosis={diagnosis} linkToLog={diagnosis.source === "app"} older={isOlderBuild} />
      ) : null}
      <div className="a8s-glass-card grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl p-5 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
        <WorkspaceStat
          label={t("Entries")}
          value={activeEntries.length}
          description={t("Lines currently buffered")}
        />
        <WorkspaceStat
          label="Stream"
          value={streamStateLabel}
          description={
            shouldUseKubernetesLogs || shouldUseDatabasePodLogs
              ? t("Realtime Kubernetes pod stream status")
              : shouldUseJenkinsLogs
                ? t("Replayable Jenkins deployment stream")
                : t("Saved log, not a live stream")
          }
        />
        <WorkspaceStat
          label={t("Filter")}
          value={filter.trim() ? filteredEntries.length : "All"}
          description={t("Visible matching records")}
        />
      </div>

      <WorkspaceSurface className="grid grid-cols-1 gap-4" padding="16px">
        <WorkspaceSectionHeader
          title={
            isDatabaseProject
              ? t("Database runtime logs")
              : shouldUseJenkinsLogs
              ? t("Jenkins deployment log stream")
              : t("Live request and platform log stream")
          }
          description={
            isSavedLogOnly
              ? t("The status log saved with this deployment. There is no running pod to follow yet.")
              : isDatabaseProject
              ? latestClusterDeployment
                ? t("Streaming Kubernetes logs from the database cluster runtime pods and pooler pods for the selected deployment.")
                : t("Streaming Kubernetes logs from the single database pod. This follows the actual runtime container output for the selected deployment.")
              : shouldUseKubernetesLogs
              ? t("Streaming live Kubernetes pod logs for the project services. Once workloads exist, this view follows runtime logs instead of the earlier Jenkins deploy phase.")
              : isOlderBuild
                ? t("This is the log of an earlier build.")
                : t("Replaying Jenkins output for the latest monolith release. Refreshing this page reconnects to the stored queue item or build number.")
          }
          actions={
            <div className="relative" ref={actionsMenuRef}>
              <button
                type="button"
                onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
                style={{
                  ...actionButtonStyle(actionsMenuOpen ? "accent" : "default"),
                  width: 38,
                  height: 38,
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MoreHorizontal size={18} />
              </button>
              {actionsMenuOpen && (
                <div
                  className="a8s-pop absolute right-0 top-full mt-2 z-50 min-w-48 p-2 rounded-xl border border-(--dashboard-border) shadow-[var(--glass-panel-shadow)]"
                  style={{ background: "var(--dashboard-panel)" }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFollowLogs((current) => !current);
                      setActionsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-full hover:bg-[var(--glass-elevated-bg)] transition-colors text-sm text-(--dashboard-text)"
                  >
                    {followLogs ? <Pause size={14} /> : <Play size={14} />}
                    {followLogs ? t("Unfollow logs") : t("Follow logs")}
                  </button>
                  {isSavedLogOnly ? null : (
                  <>
                  <button
                    type="button"
                    onClick={() => {
                      setStreaming((current) => !current);
                      setActionsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-full hover:bg-[var(--glass-elevated-bg)] transition-colors text-sm text-(--dashboard-text)"
                  >
                    {streaming ? <Pause size={14} /> : <Play size={14} />}
                    {streaming ? t("Pause stream") : t("Resume stream")}
                  </button>
                  <div className="my-1 border-t border-(--dashboard-border)" />
                  <button
                    type="button"
                    onClick={() => {
                      if (shouldUseDatabasePodLogs) {
                        setDatabaseStreamState({
                          key: databaseLogKey,
                          entries: [],
                        });
                      } else if (shouldUseKubernetesLogs) {
                        setKubernetesEntryState({
                          key: microserviceLogKey,
                          entries: [],
                        });
                        setKubernetesStreamResetKey((current) => current + 1);
                      } else if (shouldUseJenkinsLogs) {
                        setJenkinsEntryState((currentState) => ({
                          ...currentState,
                          entries: [],
                          error: null,
                          key: jenkinsLogKey,
                          status: streaming ? "Reconnecting to Jenkins" : "Jenkins stream paused",
                        }));
                        setJenkinsStreamResetKey((current) => current + 1);
                      }
                      setActionsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-[var(--glass-elevated-bg)] transition-colors text-sm text-rose-700 dark:text-rose-300"
                  >
                    <RotateCcw size={14} />
                    {t("Clear logs")}
                  </button>
                  </>
                  )}
                </div>
              )}
            </div>
          }
        />

        <div
          className="grid grid-cols-1 gap-3"
          style={{
            minHeight: 440,
            gridTemplateRows: "auto minmax(0, 1fr)",
          }}
        >
          <div
            className="grid grid-cols-1 gap-2.5"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid var(--dashboard-border)",
              background:
                "var(--dashboard-panel)",
            }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="inline-flex items-center gap-2"
                  style={{
                    minHeight: 30,
                    padding: "0 11px",
                    borderRadius: 9999,
                    border: "1px solid var(--dashboard-border)",
                    background: streamHealthy
                      ? "var(--success-bg)"
                      : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                    color: streamHealthy ? "var(--success-fg)" : "var(--dashboard-muted)",
                    ...typography.caption,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "999px",
                      background: streamHealthy
                        ? "var(--success-fg)"
                        : "var(--dashboard-muted)",
                      boxShadow: streamHealthy
                        ? "0 0 0 4px color-mix(in srgb, var(--success-fg) 16%, transparent)"
                        : "none",
                      flexShrink: 0,
                    }}
                  />
                  {t(streamSummaryLabel)}
                </span>
                <span
                  className="inline-flex items-center"
                  style={{
                    minHeight: 30,
                    padding: "0 11px",
                    borderRadius: 9999,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                    ...typography.caption,
                  }}
                >
                  {t(sourceSummaryLabel)}
                </span>
              </div>
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                }}
              >
                {filter.trim()
                  ? t("{0} matching lines", [filteredEntries.length])
                  : t("{0} buffered lines", [activeEntries.length])}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--dashboard-muted)",
                  }}
                />
                <input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder={t("Search logs...")}
                  style={{
                    width: "100%",
                    minHeight: 42,
                    padding: "0 14px 0 38px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    outline: "none",
                    fontSize: 14,
                    boxShadow:
                      "inset 0 1px 0 color-mix(in srgb, #ffffff 18%, transparent)",
                  }}
                />
              </div>

              {/* Filters Dropdown */}
              <div className="relative" ref={filterMenuRef}>
                <button
                  type="button"
                  onClick={() => setFilterMenuOpen(!filterMenuOpen)}
                  style={{
                    ...actionButtonStyle(selectedLevels.size < 4 ? "accent" : "default"),
                    minHeight: 42,
                    padding: "0 14px",
                    flex: 1,
                  }}
                >
                  <Filter size={16} />
                  {t("Filters")}
                  {selectedLevels.size < 4 && (
                    <span className="flex items-center justify-center bg-white/20 rounded-full w-5 h-5 text-sm">
                      {selectedLevels.size}
                    </span>
                  )}
                </button>
                {filterMenuOpen && (
                  <div
                    className="a8s-pop absolute right-0 top-full mt-2 z-50 min-w-48 p-2 rounded-xl border border-(--dashboard-border) shadow-[var(--glass-panel-shadow)]"
                    style={{ background: "var(--dashboard-panel)" }}
                  >
                    {(["info", "warn", "error", "success"] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => {
                          const next = new Set(selectedLevels);
                          if (next.has(level)) next.delete(level);
                          else next.add(level);
                          setSelectedLevels(next);
                        }}
                        className="flex items-center justify-between w-full px-3 py-2 rounded-xl hover:bg-[var(--glass-elevated-bg)] transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: levelTone(level),
                            }}
                          />
                          <span className="capitalize text-sm text-(--dashboard-text)">
                            {t(levelLabel(level))}
                          </span>
                        </div>
                        {selectedLevels.has(level) && <Check size={14} className="text-(--dashboard-accent)" />}
                      </button>
                    ))}
                    {selectedLevels.size < 4 && (
                      <div className="mt-2 pt-2 border-t border-(--dashboard-border)">
                        <button
                          type="button"
                          onClick={() => setSelectedLevels(new Set(["info", "warn", "error", "success"]))}
                          className="flex items-center justify-center w-full px-3 py-1.5 rounded-full hover:bg-[var(--glass-elevated-bg)] transition-colors text-sm text-(--dashboard-accent) font-medium"
                        >
                          <RotateCcw size={12} className="mr-2" />
                          {t("Reset filters")}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Options Dropdown */}
              <div className="relative" ref={optionsMenuRef}>
                <button
                  type="button"
                  onClick={() => setOptionsMenuOpen(!optionsMenuOpen)}
                  style={{
                    ...actionButtonStyle(),
                    minHeight: 42,
                    padding: "0 14px",
                    flex: 1,
                  }}
                >
                  <Settings2 size={16} />
                  {t("Options")}
                </button>
                {optionsMenuOpen && (
                  <div
                    className="a8s-pop absolute right-0 top-full mt-2 z-50 min-w-48 p-2 rounded-xl border border-(--dashboard-border) shadow-[var(--glass-panel-shadow)]"
                    style={{ background: "var(--dashboard-panel)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setWrapText(!wrapText)}
                      className="flex items-center justify-between w-full px-3 py-2 rounded-xl hover:bg-[var(--glass-elevated-bg)] transition-colors"
                    >
                      <span className="text-sm text-(--dashboard-text)">{t("Wrap text")}</span>
                      {wrapText && <Check size={14} className="text-(--dashboard-accent)" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTimestamps(!showTimestamps)}
                      className="flex items-center justify-between w-full px-3 py-2 rounded-xl hover:bg-[var(--glass-elevated-bg)] transition-colors"
                    >
                      <span className="text-sm text-(--dashboard-text)">{t("Show timestamps")}</span>
                      {showTimestamps && <Check size={14} className="text-(--dashboard-accent)" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-1 gap-2"
            style={{
              height: 420,
              overflowY: filteredEntries.length > 0 ? "hidden" : "scroll",
              overscrollBehavior: "contain",
              scrollbarGutter: "stable",
              padding: filteredEntries.length > 0 ? 0 : "10px",
              borderRadius: borderRadius.lg,
              border: filteredEntries.length > 0 ? "none" : "1px solid var(--glass-subcard-border)",
              background:
                filteredEntries.length > 0
                  ? "transparent"
                  : "var(--glass-subcard-bg)",
              alignContent:
                showRuntimePlaceholder ||
                showDatabasePlaceholder ||
                showJenkinsErrorPlaceholder ||
                showEmptyBufferedState ||
                showEmptyFilteredState
                  ? "stretch"
                  : "start",
              boxShadow: "none",
            }}
          >
            {shouldUseKubernetesLogs && kubernetesLoading ? (
              <LogLinesSkeleton label={t("Connecting to live logs...")} />
            ) : null}

            {shouldUseKubernetesLogs &&
            !kubernetesLoading &&
            kubernetesError ? (
              <div
                className="grid gap-2.5 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "24px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid rgb(225 29 72 / 0.22)",
                  background: "var(--glass-subcard-bg)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <span className="a8s-glass-elevated w-11 h-11 rounded-xl inline-flex items-center justify-center text-rose-700 dark:text-rose-300">
                  <FileText size={20} />
                </span>
                <strong style={{ color: "var(--dashboard-text)" }}>
                  {t("Could not start runtime logs")}
                </strong>
                <span className="text-xs max-w-md">{t(kubernetesError)}</span>
              </div>
            ) : null}
            {shouldUseKubernetesLogs &&
            !kubernetesLoading &&
            !kubernetesError &&
            podTargets.length === 0 ? (
              <div
                className="grid gap-2 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "18px",
                  borderRadius: borderRadius.lg,
                  border: "1px dashed var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <strong style={{ color: "var(--dashboard-text)" }}>
                  {t("Waiting for matching pods")}
                </strong>
                <span>
                  {t("The deployment exists, but this view has not found the service pods yet.")}
                </span>
              </div>
            ) : null}
            {showDatabasePlaceholder ? (
              databaseLoading ? (
                <LogLinesSkeleton label={t("Connecting to live logs...")} />
              ) : (
                <EmptyState
                  className="h-full"
                  icon={FileText}
                  tone={databaseError ? "danger" : "default"}
                  title={
                    databaseError
                      ? t("Could not load database logs")
                      : t("Waiting for the database pod")
                  }
                  description={
                    databaseError
                      ? t(databaseError)
                      : t("No running pod was found for this database yet. Logs appear here once it starts.")
                  }
                />
              )
            ) : null}
            {showJenkinsErrorPlaceholder ? (
              <div
                className="grid gap-3 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "24px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid rgb(225 29 72 / 0.22)",
                  background: "var(--glass-subcard-bg)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <span className="a8s-glass-elevated w-11 h-11 rounded-xl inline-flex items-center justify-center text-rose-700 dark:text-rose-300">
                  <FileText size={20} />
                </span>
                <div className="grid grid-cols-1 gap-1">
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    {t("Could not replay Jenkins logs")}
                  </strong>
                  <span className="text-xs max-w-md">{t(jenkinsError)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setJenkinsEntryState((currentState) => ({
                      ...currentState,
                      done: false,
                      error: null,
                      status: "Reconnecting to Jenkins...",
                    }));
                    setJenkinsStreamResetKey((current) => current + 1);
                  }}
                  className="a8s-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  {t("Retry Stream")}
                </button>
              </div>
            ) : null}
            {filteredEntries.length > 0 ? (
              <EnterpriseLogViewer
                entries={filteredEntries}
                follow={followLogs}
                height={420}
                showTimestamps={showTimestamps}
                wrapText={wrapText}
              />
            ) : null}
            {showEmptyBufferedState || showEmptyFilteredState ? (
              <div
                className="grid gap-3 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "24px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px dashed var(--dashboard-border)",
                  background: "var(--glass-subcard-bg)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <div
                  className="grid place-items-center"
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: "999px",
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                    boxShadow:
                      "inset 0 1px 0 color-mix(in srgb, #ffffff 14%, transparent)",
                  }}
                >
                  <FileText size={20} />
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    {showEmptyBufferedState
                      ? hasFilter
                        ? t("No matching log lines")
                        : t("No log lines yet")
                      : t("No matching log lines")}
                  </strong>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted)",
                      maxWidth: 420,
                    }}
                  >
                    {showEmptyBufferedState
                      ? hasFilter
                        ? t("The current filter hides every buffered line. Clear the search or try a broader term.")
                        : shouldUseKubernetesLogs
                          ? t("The pod stream is connected, but no runtime lines have been buffered yet. New log output will appear here automatically.")
                          : shouldUseJenkinsLogs
                            ? t("Connected to Jenkins and waiting for log output. The full build log will replay here when Jenkins returns chunks.")
                            : streaming
                              ? t("The database pod is connected but has not written any log lines yet. New output appears here automatically.")
                              : t("The stream is paused. Resume it to receive new lines.")
                      : t("The current filter hides every buffered line. Clear the search or try a broader term.")}
                  </span>
                </div>
                {hasFilter ? (
                  <button
                    type="button"
                    onClick={() => setFilter("")}
                    style={actionButtonStyle()}
                  >
                    <RotateCcw size={14} />
                    {t("Clear search")}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </WorkspaceSurface>
    </div>
  );
}
