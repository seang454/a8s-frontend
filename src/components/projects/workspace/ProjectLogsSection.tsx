"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
  parseStreamMessage,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import {
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type LogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  source: string;
  message: string;
};

type EntryState = {
  templateSignature: string;
  entries: LogEntry[];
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
      return "#f3b23c";
    case "error":
      return "#ff6b6b";
    case "success":
      return "#45d0bd";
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

function buildLogTemplates({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  if (databaseDeployments.length > 0) {
    const latest = databaseDeployments[0];
    return [
      [
        "",
        "info",
        `Accepted connection for ${latest.databaseName} on ${latest.serviceHost || "pending-host"}:${latest.servicePort || "pending-port"}`,
      ],
      [
        "",
        "success",
        `SELECT count(*) FROM ${latest.databaseName}.health_checks completed in 12ms`,
      ],
      ["", "info", `Client authenticated as ${latest.username}`],
      ["", "warn", `Credential fetch requested for ${latest.releaseName}`],
      ["", "success", `INSERT batch committed on ${latest.releaseName}`],
      [
        "",
        "info",
        `Network policy ${latest.networkPolicyEnabled ? "verified" : "not enabled"} for namespace ${latest.namespace}`,
      ],
    ] as const;
  }

  if (monolithDetail) {
    const latestRelease = monolithDetail.releases[0] || null;
    return [
      [
        "ingress",
        "info",
        `Traffic routed to ${monolithDetail.project.deployUrl || "pending-url"}`,
      ],
      [
        "build",
        "success",
        `Release ${latestRelease?.versionTag || latestRelease?.versionName || latestRelease?.appName || "pending"} passed smoke checks`,
      ],
      [
        "webhook",
        "info",
        `Webhook trigger received for branch ${monolithDetail.project.branch || "main"}`,
      ],
      [
        "deploy",
        "warn",
        `Rollout status ${latestRelease?.status || "PENDING"} on port ${latestRelease?.appPort || monolithDetail.project.appPort || "pending"}`,
      ],
      ["runtime", "success", "Application health endpoint returned 200 OK"],
      [
        "release",
        "info",
        `Auto deploy ${monolithDetail.project.autoDeployEnabled ? "enabled" : "disabled"}`,
      ],
    ] as const;
  }

  if (microserviceProject) {
    return microserviceProject.services.flatMap((service) => [
      [service.name, "info", `Dispatching request to ${service.name}`],
      [
        service.name,
        "success",
        `Service ${service.name} responded in ${12 + service.name.length}ms`,
      ],
      [
        service.name,
        "warn",
        `Dependency graph includes ${service.dependsOn.length} linked service(s)`,
      ],
    ]) as ReadonlyArray<readonly [string, LogEntry["level"], string]>;
  }

  return [] as const;
}

function buildSeedEntries(
  templates: ReadonlyArray<readonly [string, LogEntry["level"], string]>,
) {
  return templates
    .slice(0, Math.min(templates.length, 4))
    .map(([source, level, message], idx) => ({
      id: `seed-${idx}`,
      timestamp: new Date(Date.now() - (4 - idx) * 15000).toLocaleTimeString(),
      source,
      level,
      message,
    }));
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
      const timestamp = match ? match[1] : new Date().toLocaleTimeString();
      const message = match ? match[2] : line;

      return {
        // Use a more stable ID than index to prevent flickering on re-renders
        id: `db-log-${timestamp}-${message.slice(0, 20)}`,
        timestamp,
        source: "",
        level: inferLogLevel(message),
        message,
      };
    });
}

function resolveMonolithJenkinsLogTarget(
  monolithDetail: LiveMonolithProjectDetailRecord | null,
): JenkinsLogTarget | null {
  if (!monolithDetail) {
    return null;
  }

  for (const release of monolithDetail.releases) {
    const buildNumber = parsePositiveInteger(release.buildNumber);
    const queueItemId = parsePositiveInteger(release.queueItemId);

    if (!buildNumber && !queueItemId) {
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
    target.release.updatedAt,
  ].join("|");
}

function createJenkinsLogEntries(
  chunk: string,
  release: LiveMonolithProjectReleaseRecord,
  nextSequence: () => number,
) {
  return chunk
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const sequence = nextSequence();
      return {
        id: `jenkins-${release.id}-${sequence}`,
        timestamp: new Date().toLocaleTimeString(),
        source: "jenkins",
        level: inferLogLevel(line),
        message: line,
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
          message: line,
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

function appendBrowserStoredReleaseLog(
  releaseId: string | null | undefined,
  chunk: string,
) {
  if (!chunk) {
    return;
  }

  const currentLog = getBrowserStoredReleaseLog(releaseId) || "";
  writeBrowserStoredReleaseLog(releaseId, `${currentLog}${chunk}`);
}

function isTerminalReleaseStatus(status: string | null | undefined) {
  const normalizedStatus = status?.trim().toUpperCase();
  return normalizedStatus === "DEPLOYED" || normalizedStatus === "FAILED";
}

export function ProjectLogsSection({
  databaseDeployments,
  clusterProject,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  clusterProject?: ClusterConfigRecord | null;
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const templates = useMemo(
    () =>
      buildLogTemplates({
        databaseDeployments,
        monolithDetail,
        microserviceProject,
      }),
    [databaseDeployments, monolithDetail, microserviceProject],
  );
  const templateSignature = useMemo(
    () =>
      templates
        .map(
          ([source, level, message]) =>
            `${source}\u001f${level}\u001f${message}`,
        )
        .join("\u001e"),
    [templates],
  );
  const dbStatusLog = databaseDeployments[0]?.statusLog;
  const hasDatabaseDeployments = databaseDeployments.length > 0;
  const seedEntries = useMemo(() => {
    if (hasDatabaseDeployments && dbStatusLog) {
      return parseDatabaseStatusLogs(dbStatusLog);
    }
    return buildSeedEntries(templates);
  }, [hasDatabaseDeployments, dbStatusLog, templates]);
  const [entryState, setEntryState] = useState<EntryState>(() => ({
    templateSignature,
    entries: seedEntries,
  }));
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
  const counterRef = useRef(0);
  const logViewportRef = useRef<HTMLDivElement | null>(null);
  const kubernetesEventSourcesRef = useRef<EventSource[]>([]);
  const jenkinsEventSourceRef = useRef<EventSource | null>(null);
  const logSequenceRef = useRef(0);
  const jenkinsSequenceRef = useRef(0);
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
  const [databaseStreamState, setDatabaseStreamState] = useState<EntryState>({
    templateSignature: "",
    entries: [],
  });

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

  const entries: LogEntry[] = isDatabaseProject
    ? seedEntries
    : entryState.templateSignature === templateSignature
      ? entryState.entries
      : seedEntries;
  const monolithJenkinsLogTarget = useMemo(
    () => resolveMonolithJenkinsLogTarget(monolithDetail),
    [monolithDetail],
  );
  // const monolithJenkinsLogTarget = useMemo(
  //   () => resolveMonolithJenkinsLogTarget(monolithDetail),
  //   [monolithDetail],
  // );
  const jenkinsLogKey = useMemo(
    () => buildJenkinsLogTargetKey(monolithJenkinsLogTarget),
    [monolithJenkinsLogTarget],
  );
  const monolithReleaseId = monolithJenkinsLogTarget?.release.id;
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
  const databaseKubernetesLoading =
    shouldUseDatabasePodLogs &&
    databasePodDiscoveryState.key !== databaseLogKey;

  const kubernetesEntries =
    kubernetesEntryState.key === microserviceLogKey
      ? kubernetesEntryState.entries
      : [];
  const databaseEntries =
    databaseStreamState.templateSignature === databaseLogKey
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
  const activeEntries = shouldUseKubernetesLogs
    ? kubernetesEntries
    : isDatabaseProject
      ? databaseEntries.length > 0
        ? databaseEntries
        : seedEntries
    : shouldUseJenkinsLogs
      ? jenkinsEntries
      : entries;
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
      : streaming
        ? "Preview stream live"
        : "Preview stream paused";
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
      : `${templates.length} preview template${templates.length === 1 ? "" : "s"}`;
  const streamHealthy =
    streaming &&
    !kubernetesError &&
    !jenkinsError &&
    !isShowingStoredJenkinsLog &&
    (!shouldUseDatabasePodLogs || databasePodTargets.length > 0);

  useEffect(() => {
    counterRef.current = entries.length;
  }, [entries.length]);

  useEffect(() => {
    if (
      shouldUseKubernetesLogs ||
      shouldUseJenkinsLogs ||
      shouldUseDatabasePodLogs ||
      !streaming ||
      templates.length === 0
    ) {
      return;
    }

    // If we have real DB logs, we don't need the mock streamer
    if (databaseDeployments.length > 0 && databaseDeployments[0].statusLog) {
      return;
    }

    const timer = window.setInterval(() => {
      setEntryState((currentState) => {
        const currentEntries =
          currentState.templateSignature === templateSignature
            ? currentState.entries
            : seedEntries;
        counterRef.current += 1;
        const template = templates[counterRef.current % templates.length];
        const nextEntry: LogEntry = {
          id: `live-${counterRef.current}`,
          timestamp: new Date().toLocaleTimeString(),
          source: template[0],
          level: template[1],
          message: template[2],
        };
        return {
          templateSignature,
          entries: [...currentEntries.slice(-29), nextEntry],
        };
      });
    }, 1800);

    return () => window.clearInterval(timer);
  }, [
    databaseDeployments,
    seedEntries,
    shouldUseDatabasePodLogs,
    shouldUseJenkinsLogs,
    shouldUseKubernetesLogs,
    streaming,
    templateSignature,
    templates,
  ]);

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

      setDatabasePodDiscoveryState({
        key: databaseLogKey,
        targets: resolvedDeployment
          ? matchDatabaseDeploymentPods(resolvedDeployment, result.data.pods)
          : resolvedCluster
            ? matchClusterDeploymentPods(resolvedCluster, result.data.pods)
            : [],
        error: null,
      });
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
        const message =
          typeof event.data === "string" ? event.data.trimEnd() : "";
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
            source: target.sourceLabel,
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
            currentState.templateSignature === databaseLogKey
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
            templateSignature: databaseLogKey,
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
        const message =
          typeof event.data === "string" ? event.data.trimEnd() : "";
        if (!message) {
          return;
        }

        setDatabaseStreamState((currentState) => {
          const currentEntries =
            currentState.templateSignature === databaseLogKey
              ? currentState.entries
              : [];
          logSequenceRef.current += 1;
          const nextEntry: LogEntry = {
            id: `database-pod-${logSequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            source: target.sourceLabel,
            level: inferLogLevel(message),
            message,
          };
          return {
            templateSignature: databaseLogKey,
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
    if (jenkinsEventSourceRef.current) {
      jenkinsEventSourceRef.current.close();
      jenkinsEventSourceRef.current = null;
    }

    if (!shouldUseJenkinsLogs || !monolithJenkinsLogTarget) {
      return;
    }

    const target = monolithJenkinsLogTarget;
    const currentKey = jenkinsLogKey;
    const hasStoredTerminalLog =
      storedJenkinsEntries.length > 0 &&
      isTerminalReleaseStatus(target.release.status);

    if (!streaming || hasStoredTerminalLog) {
      return;
    }

    const streamUrl = target.buildNumber
      ? buildJenkinsSseUrl(target.jobName, target.buildNumber)
      : target.queueItemId
        ? buildJenkinsQueueSseUrl(target.jobName, target.queueItemId)
        : null;

    if (!streamUrl) {
      return;
    }

    jenkinsSequenceRef.current = storedJenkinsEntries.length;

    const eventSource = new EventSource(streamUrl);
    jenkinsEventSourceRef.current = eventSource;
    let streamDone = false;
    let receivedFirstLogChunk = false;

    eventSource.addEventListener("queued", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      setJenkinsEntryState((currentState) => ({
        ...currentState,
        key: currentKey,
        queueItemId:
          typeof message?.queueItemId === "number"
            ? message.queueItemId
            : currentState.queueItemId,
        status:
          message?.message ||
          `Waiting for Jenkins queue #${target.queueItemId}`,
      }));
    });

    eventSource.addEventListener("open", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      if (!message) {
        return;
      }

      setJenkinsEntryState((currentState) => ({
        ...currentState,
        buildNumber:
          typeof message.build === "number"
            ? message.build
            : currentState.buildNumber,
        jobName:
          typeof message.job === "string" && message.job.trim()
            ? message.job.trim()
            : currentState.jobName,
        key: currentKey,
        status:
          typeof message.build === "number"
            ? `Streaming Jenkins build #${message.build}`
            : "Streaming Jenkins logs",
      }));
    });

    eventSource.addEventListener("log", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      const chunk = message?.chunk || "";
      if (!chunk) {
        return;
      }
      appendBrowserStoredReleaseLog(target.release.id, chunk);

      const nextEntries = createJenkinsLogEntries(chunk, target.release, () => {
        jenkinsSequenceRef.current += 1;
        return jenkinsSequenceRef.current;
      });

      if (nextEntries.length === 0) {
        return;
      }

      setJenkinsEntryState((currentState) => {
        const currentEntries =
          currentState.key === currentKey && receivedFirstLogChunk
            ? currentState.entries
            : [];
        receivedFirstLogChunk = true;
        return {
          ...currentState,
          buildNumber:
            typeof message?.build === "number"
              ? message.build
              : currentState.buildNumber,
          entries: [...currentEntries, ...nextEntries].slice(-500),
          key: currentKey,
          status:
            typeof message?.build === "number"
              ? `Streaming Jenkins build #${message.build}`
              : currentState.status,
        };
      });
    });

    eventSource.addEventListener("heartbeat", () => {
      setJenkinsEntryState((currentState) => ({
        ...currentState,
        key: currentKey,
        status: currentState.buildNumber
          ? `Streaming Jenkins build #${currentState.buildNumber}`
          : currentState.status,
      }));
    });

    eventSource.addEventListener("done", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      streamDone = true;
      setJenkinsEntryState((currentState) => ({
        ...currentState,
        buildNumber:
          typeof message?.build === "number"
            ? message.build
            : currentState.buildNumber,
        done: true,
        error: null,
        key: currentKey,
        status: "Jenkins build completed",
      }));
      if (jenkinsEventSourceRef.current === eventSource) {
        eventSource.close();
        jenkinsEventSourceRef.current = null;
      }
    });

    eventSource.addEventListener("error", (event: Event) => {
      if (streamDone) {
        return;
      }

      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      const detail =
        message?.detail ||
        message?.message ||
        "The Jenkins log stream closed before completion.";

      setJenkinsEntryState((currentState) => ({
        ...currentState,
        done: true,
        error: detail,
        key: currentKey,
        status: "Jenkins stream failed",
      }));
      if (jenkinsEventSourceRef.current === eventSource) {
        eventSource.close();
        jenkinsEventSourceRef.current = null;
      }
    });

    return () => {
      streamDone = true;
      if (jenkinsEventSourceRef.current === eventSource) {
        jenkinsEventSourceRef.current = null;
      }
      eventSource.close();
    };
  }, [
    jenkinsLogKey,
    jenkinsStreamResetKey,
    monolithJenkinsLogTarget,
    shouldUseJenkinsLogs,
    storedJenkinsEntries,
    streaming,
  ]);

  const lastEntryId = activeEntries[activeEntries.length - 1]?.id;

  useEffect(() => {
    const element = logViewportRef.current;
    if (!element || !followLogs) {
      return;
    }

    // Only scroll if we actually have a new entry or the list grew
    element.scrollTo({
      top: element.scrollHeight,
      behavior: activeEntries.length > 50 ? "instant" : "smooth",
    });
  }, [lastEntryId, activeEntries.length, followLogs]);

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
  const showEmptyBufferedState =
    !kubernetesLoading &&
    !kubernetesError &&
    !jenkinsError &&
    (!shouldUseKubernetesLogs || podTargets.length > 0) &&
    (!shouldUseDatabasePodLogs || databasePodTargets.length > 0) &&
    activeEntries.length === 0;
  const showEmptyFilteredState =
    !kubernetesLoading &&
    !kubernetesError &&
    !jenkinsError &&
    (!shouldUseKubernetesLogs || podTargets.length > 0) &&
    (!shouldUseDatabasePodLogs || databasePodTargets.length > 0) &&
    activeEntries.length > 0 &&
    filteredEntries.length === 0;
  const showRuntimePlaceholder =
    shouldUseKubernetesLogs &&
    (kubernetesLoading || Boolean(kubernetesError) || podTargets.length === 0);
  const showDatabaseRuntimePlaceholder =
    shouldUseDatabasePodLogs &&
    activeEntries.length === 0 &&
    databasePodTargets.length === 0;
  const showJenkinsErrorPlaceholder =
    shouldUseJenkinsLogs && Boolean(jenkinsError) && activeEntries.length === 0;

  if (
    !shouldUseKubernetesLogs &&
    !shouldUseDatabasePodLogs &&
    !shouldUseJenkinsLogs &&
    templates.length === 0
  ) {
    return (
      <EmptySection
        title="No live logs available"
        body="This project does not have a log stream source yet."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
        }}
      >
        <WorkspaceStat
          label="Entries"
          value={activeEntries.length}
          description="Lines currently buffered"
        />
        <WorkspaceStat
          label="Stream"
          value={streaming ? "Live" : "Paused"}
          description={
            shouldUseKubernetesLogs
              ? "Realtime Kubernetes pod stream status"
              : shouldUseJenkinsLogs
                ? "Replayable Jenkins deployment stream"
                : "Preview feed status"
          }
        />
        <WorkspaceStat
          label="Filter"
          value={filter.trim() ? filteredEntries.length : "All"}
          description="Visible matching records"
        />
      </div>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title={
            isDatabaseProject
              ? "Database runtime logs"
              : shouldUseJenkinsLogs
              ? "Jenkins deployment log stream"
              : "Live request and platform log stream"
          }
          description={
            isDatabaseProject
              ? latestClusterDeployment
                ? "Streaming Kubernetes logs from the database cluster runtime pods and pooler pods for the selected deployment."
                : "Streaming Kubernetes logs from the single database pod. This follows the actual runtime container output for the selected deployment."
              : shouldUseKubernetesLogs
              ? "Streaming live Kubernetes pod logs for the project services. Once workloads exist, this view follows runtime logs instead of the earlier Jenkins deploy phase."
              : shouldUseJenkinsLogs
                ? "Replaying Jenkins output for the latest monolith release. Refreshing this page reconnects to the stored queue item or build number."
                : "Realtime request, deployment, and health events for this project. Backend streaming is still using preview log templates for this project type."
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
                  className="absolute right-0 top-full mt-2 z-50 min-w-48 p-2 rounded-xl border border-(--dashboard-border) shadow-2xl"
                  style={{ background: "var(--dashboard-panel)" }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFollowLogs((current) => !current);
                      setActionsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-sm text-(--dashboard-text)"
                  >
                    {followLogs ? <Pause size={14} /> : <Play size={14} />}
                    {followLogs ? "Unfollow logs" : "Follow logs"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStreaming((current) => !current);
                      setActionsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-sm text-(--dashboard-text)"
                  >
                    {streaming ? <Pause size={14} /> : <Play size={14} />}
                    {streaming ? "Pause stream" : "Resume stream"}
                  </button>
                  <div className="my-1 border-t border-(--dashboard-border)" />
                  <button
                    type="button"
                    onClick={() => {
                      if (shouldUseDatabasePodLogs) {
                        setDatabaseStreamState({
                          templateSignature: databaseLogKey,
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
                      } else {
                        setEntryState({
                          templateSignature,
                          entries: [],
                        });
                      }
                      setActionsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-sm text-red-400"
                  >
                    <RotateCcw size={14} />
                    Clear logs
                  </button>
                </div>
              )}
            </div>
          }
        />

        <div
          className="grid gap-3"
          style={{
            minHeight: 440,
            gridTemplateRows: "auto minmax(0, 1fr)",
          }}
        >
          <div
            className="grid gap-2.5"
            style={{
              padding: "10px 12px",
              borderRadius: borderRadius.md,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 100%)",
            }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="inline-flex items-center gap-2"
                  style={{
                    minHeight: 30,
                    padding: "0 11px",
                    borderRadius: borderRadius.pill,
                    border: "1px solid var(--dashboard-border)",
                    background: streamHealthy
                      ? "color-mix(in srgb, #45d0bd 10%, transparent)"
                      : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                    color: streamHealthy ? "#45d0bd" : "var(--dashboard-muted)",
                    ...typography.caption,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "999px",
                      background: streamHealthy
                        ? "#45d0bd"
                        : "var(--dashboard-muted)",
                      boxShadow: streamHealthy
                        ? "0 0 0 4px color-mix(in srgb, #45d0bd 16%, transparent)"
                        : "none",
                      flexShrink: 0,
                    }}
                  />
                  {streamSummaryLabel}
                </span>
                <span
                  className="inline-flex items-center"
                  style={{
                    minHeight: 30,
                    padding: "0 11px",
                    borderRadius: borderRadius.pill,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                    ...typography.caption,
                  }}
                >
                  {sourceSummaryLabel}
                </span>
              </div>
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                }}
              >
                {filter.trim()
                  ? `${filteredEntries.length} matching lines`
                  : `${activeEntries.length} buffered lines`}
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
                  placeholder="Search logs..."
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
                  Filters
                  {selectedLevels.size < 4 && (
                    <span className="flex items-center justify-center bg-white/20 rounded-full w-5 h-5 text-[10px]">
                      {selectedLevels.size}
                    </span>
                  )}
                </button>
                {filterMenuOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 z-50 min-w-48 p-2 rounded-xl border border-(--dashboard-border) shadow-2xl"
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
                        className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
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
                            {levelLabel(level)}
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
                          className="flex items-center justify-center w-full px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors text-xs text-(--dashboard-accent) font-medium"
                        >
                          <RotateCcw size={12} className="mr-2" />
                          Reset filters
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
                  Options
                </button>
                {optionsMenuOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 z-50 min-w-48 p-2 rounded-xl border border-(--dashboard-border) shadow-2xl"
                    style={{ background: "var(--dashboard-panel)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setWrapText(!wrapText)}
                      className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <span className="text-sm text-(--dashboard-text)">Wrap text</span>
                      {wrapText && <Check size={14} className="text-(--dashboard-accent)" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTimestamps(!showTimestamps)}
                      className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <span className="text-sm text-(--dashboard-text)">Show timestamps</span>
                      {showTimestamps && <Check size={14} className="text-(--dashboard-accent)" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            ref={logViewportRef}
            className="grid gap-2"
            style={{
              height: 420,
              overflowY: "scroll",
              overscrollBehavior: "contain",
              scrollbarGutter: "stable",
              padding: "10px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
              alignContent:
                showRuntimePlaceholder ||
                showDatabaseRuntimePlaceholder ||
                showJenkinsErrorPlaceholder ||
                showEmptyBufferedState ||
                showEmptyFilteredState
                  ? "stretch"
                  : "start",
              boxShadow:
                "inset 0 1px 0 color-mix(in srgb, #ffffff 6%, transparent)",
            }}
          >
            {shouldUseKubernetesLogs && kubernetesLoading ? (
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
                  Resolving runtime pods
                </strong>
                <span>
                  Looking for live Kubernetes workloads for this project.
                </span>
              </div>
            ) : null}
            {shouldUseDatabasePodLogs &&
            !databaseKubernetesLoading &&
            databasePodTargets.length === 0 ? (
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
                  Waiting for database pod
                </strong>
                <span>
                  The deployment exists, but this view has not found the
                  matching pod yet.
                </span>
              </div>
            ) : null}
            {shouldUseKubernetesLogs &&
            !kubernetesLoading &&
            kubernetesError ? (
              <div
                className="grid gap-2 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "18px",
                  borderRadius: borderRadius.lg,
                  border:
                    "1px solid color-mix(in srgb, #ff6b6b 20%, var(--dashboard-border) 80%)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, #ff6b6b 10%, var(--dashboard-panel) 90%) 0%, var(--dashboard-panel) 100%)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <strong style={{ color: "var(--dashboard-text)" }}>
                  Could not start runtime logs
                </strong>
                <span>{kubernetesError}</span>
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
                  Waiting for matching pods
                </strong>
                <span>
                  The deployment exists, but this view has not found the service
                  pods yet.
                </span>
              </div>
            ) : null}
            {showJenkinsErrorPlaceholder ? (
              <div
                className="grid gap-2 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "18px",
                  borderRadius: borderRadius.lg,
                  border:
                    "1px solid color-mix(in srgb, #ff6b6b 20%, var(--dashboard-border) 80%)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, #ff6b6b 10%, var(--dashboard-panel) 90%) 0%, var(--dashboard-panel) 100%)",
                  color: "var(--dashboard-muted)",
                }}
              >
                <strong style={{ color: "var(--dashboard-text)" }}>
                  Could not replay Jenkins logs
                </strong>
                <span>{jenkinsError}</span>
              </div>
            ) : null}
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="group flex gap-3 px-2 py-1 transition-colors hover:bg-white/[0.04]"
                style={{
                  fontFamily:
                    'var(--font-jetbrains-mono), ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                  fontSize: 13,
                  lineHeight: 1.5,
                  minWidth: 0,
                }}
              >
                {/* Timestamp */}
                {showTimestamps && (
                  <span
                    className="shrink-0 select-none opacity-40 group-hover:opacity-70"
                    style={{
                      color: "var(--dashboard-text)",
                      width: 70,
                      fontSize: 11,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {entry.timestamp}
                  </span>
                )}

                {/* Source/Label */}
                {entry.source ? (
                  <span
                    className="shrink-0 truncate opacity-50"
                    style={{
                      color: "var(--dashboard-muted)",
                      width: 64,
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {entry.source}
                  </span>
                ) : null}

                {/* Level Indicator (Subtle dot or letter) */}
                <span
                  className="shrink-0 font-bold"
                  style={{
                    color: levelTone(entry.level),
                    width: 12,
                    textAlign: "center",
                  }}
                >
                  {levelLabel(entry.level).charAt(0)}
                </span>

                {/* Message */}
                <span
                  className="min-w-0 flex-1 break-words"
                  style={{
                    color:
                      entry.level === "error"
                        ? "#fca5a5"
                        : entry.level === "warn"
                          ? "#fcd34d"
                          : entry.level === "success"
                            ? "#6ee7b7"
                            : "#e2e8f0",
                    whiteSpace: wrapText ? "pre-wrap" : "pre",
                    overflowWrap: wrapText ? "anywhere" : "normal",
                  }}
                >
                  {entry.message}
                </span>
              </div>
            ))}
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
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 100%)",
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
                <div className="grid gap-1.5">
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    {showEmptyBufferedState
                      ? hasFilter
                        ? "No matching log lines"
                        : "No log lines yet"
                      : "No matching log lines"}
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
                        ? "The current filter hides every buffered line. Clear the search or try a broader term."
                        : shouldUseKubernetesLogs
                          ? "The pod stream is connected, but no runtime lines have been buffered yet. New log output will appear here automatically."
                          : shouldUseJenkinsLogs
                            ? "Connected to Jenkins and waiting for log output. The full build log will replay here when Jenkins returns chunks."
                            : "This stream has not buffered any preview lines yet. Resume the stream or wait for new activity."
                      : "The current filter hides every buffered line. Clear the search or try a broader term."}
                  </span>
                </div>
                {hasFilter ? (
                  <button
                    type="button"
                    onClick={() => setFilter("")}
                    style={actionButtonStyle()}
                  >
                    <RotateCcw size={14} />
                    Clear search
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
