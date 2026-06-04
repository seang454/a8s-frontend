"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Filter,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings2,
  Check,
  MoreHorizontal,
} from "lucide-react";
import { fetchLiveMicroserviceProjectRuntimePods } from "@/lib/live-project-client";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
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
import {
  KubernetesEntryState,
  KubernetesPodRecord,
  KubernetesPodSummaryRecord,
  LogEntry,
  PodDiscoveryState,
  ProjectPodTarget,
  RuntimeServiceRecord,
} from "@/types/microserviceLog";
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
  subscribeMicroserviceStatusChanges,
  readMicroserviceJenkinsContext,
  readPendingMicroserviceJenkinsContext,
  storeMicroserviceDeploymentFailure,
} from "@/lib/microservice-jenkins-context";

const APPLICATION_CLUSTER_TARGET = "primary";
const PENDING_MICROSERVICE_LOG_STATUSES = new Set([
  "BUILDING",
  "DEPLOYING",
  "INITIALIZING",
  "STARTING",
  "PENDING",
  "WAITING",
]);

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

async function fetchNamespacePods(
  namespace: string,
  targetClusterName?: string,
): Promise<
  | { ok: true; data: KubernetesPodSummaryRecord }
  | { ok: false; message: string }
> {
  try {
    const response = await fetch(
      `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods${targetClusterName ? `?targetClusterName=${encodeURIComponent(targetClusterName)}` : ""}`,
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
        ok: false,
        message:
          (payload &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : null) || "Could not load Kubernetes pods for this namespace.",
      };
    }

    return {
      ok: true,
      data: payload,
    };
  } catch {
    return {
      ok: false,
      message: "Could not reach the Kubernetes pod list route.",
    };
  }
}

function matchServicePodsByName(
  microserviceProject: LiveMicroserviceProjectRecord,
  serviceName: string,
  pods: KubernetesPodRecord[],
) {
  const candidates = buildRuntimeServiceNameCandidates(
    microserviceProject.name,
    serviceName,
  );

  return pods
    .filter((pod) =>
      candidates.some(
        (candidate) =>
          pod.name === candidate || pod.name.startsWith(`${candidate}-`),
      ),
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((pod) => ({
      podName: pod.name,
      sourceLabel: serviceName,
    }));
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

function resolveMicroserviceJenkinsLogTarget(
  microserviceProject: LiveMicroserviceProjectRecord,
) {
  const normalizedStatus = microserviceProject.status.trim().toUpperCase();
  const pendingStoredContext = readPendingMicroserviceJenkinsContext(
    microserviceProject.id,
  );
  if (
    !PENDING_MICROSERVICE_LOG_STATUSES.has(normalizedStatus) &&
    !pendingStoredContext
  ) {
    return null;
  }

  const storedContext = readMicroserviceJenkinsContext(microserviceProject.id);
  const queueItemId =
    parsePositiveInteger(microserviceProject.queueItemId) ||
    storedContext?.queueItemId ||
    null;
  const jobName = resolveJenkinsJobName(
    microserviceProject.jenkinsJobName || storedContext?.jenkinsJobName,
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
        source: "jenkins",
        level: inferLogLevel(line),
        message: sanitizeLogText(line),
      } satisfies LogEntry;
    });
}

function getDeploymentCompletionStorageKey(
  projectId: string | null | undefined,
  queueItemId: number | null | undefined,
) {
  const normalizedProjectId = projectId?.trim();
  if (
    !normalizedProjectId ||
    typeof queueItemId !== "number" ||
    !Number.isInteger(queueItemId) ||
    queueItemId <= 0
  ) {
    return null;
  }

  return `a8s-microservice-deployment-complete:${normalizedProjectId}:${queueItemId}`;
}

function markMicroserviceDeploymentCompleted(
  projectId: string | null | undefined,
  queueItemId: number | null | undefined,
) {
  if (typeof window === "undefined") {
    return;
  }

  const key = getDeploymentCompletionStorageKey(projectId, queueItemId);
  if (!key) {
    return;
  }

  window.sessionStorage.setItem(key, "true");
  window.dispatchEvent(
    new CustomEvent("a8s:microservice-jenkins-status-changed", {
      detail: { projectId: projectId?.trim() || null },
    }),
  );
}

function normalizeJenkinsBuildResult(result: string | null | undefined) {
  const normalized = result?.trim().toUpperCase() || "";
  return normalized || "UNKNOWN";
}

function extractJenkinsFailureMessage(detail: string | null | undefined) {
  const content = detail?.trim();
  if (!content) {
    return null;
  }

  const finishedMatch = content.match(
    /finished with result\s+(FAILURE|ABORTED|UNSTABLE|NOT_BUILT)/i,
  );
  if (finishedMatch) {
    return `Jenkins finished with ${finishedMatch[1].toUpperCase()}.`;
  }

  if (/script returned exit code\s+\d+/i.test(content)) {
    return "Jenkins pipeline exited with a non-zero status.";
  }

  if (/NoSuchMethodError/i.test(content)) {
    return "Jenkins pipeline failed with a NoSuchMethodError.";
  }

  if (/Pipeline error/i.test(content)) {
    return "Jenkins reported a pipeline error.";
  }

  if (/BUILD FAILURE/i.test(content)) {
    return "Jenkins reported a build failure.";
  }

  if (/jenkins build failed|failure|failed|aborted|unstable|not_built/i.test(content)) {
    return content;
  }

  return null;
}

export function MicroserviceProjectLogsSection({
  microserviceProject,
}: {
  microserviceProject: LiveMicroserviceProjectRecord;
}) {
  const namespace = microserviceProject.workspaceNamespace?.trim() || "";
  const serviceLogKey = useMemo(
    () =>
      [
        microserviceProject.id,
        namespace,
        microserviceProject.updatedAt,
        microserviceProject.services.map((service) => service.id).join(","),
      ].join("|"),
    [
      microserviceProject.id,
      microserviceProject.services,
      microserviceProject.updatedAt,
      namespace,
    ],
  );

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [streaming, setStreaming] = useState(true);
  const [followLogs, setFollowLogs] = useState(true);
  const [filter, setFilter] = useState("");
  const [selectedLevels, setSelectedLevels] = useState<Set<LogEntry["level"]>>(
    new Set(["info", "warn", "error", "success"]),
  );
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
      if (
        filterMenuRef.current &&
        !filterMenuRef.current.contains(event.target as Node)
      ) {
        setFilterMenuOpen(false);
      }
      if (
        optionsMenuRef.current &&
        !optionsMenuRef.current.contains(event.target as Node)
      ) {
        setOptionsMenuOpen(false);
      }
      if (
        actionsMenuRef.current &&
        !actionsMenuRef.current.contains(event.target as Node)
      ) {
        setActionsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [kubernetesStreamResetKey, setKubernetesStreamResetKey] = useState(0);
  const [jenkinsStreamResetKey, setJenkinsStreamResetKey] = useState(0);
  const [, setStatusChangeVersion] = useState(0);
  const [podDiscoveryState, setPodDiscoveryState] = useState<PodDiscoveryState>(
    {
      key: "",
      targetsByServiceId: {},
      error: null,
    },
  );
  const [kubernetesEntryState, setKubernetesEntryState] =
    useState<KubernetesEntryState>({
      key: "",
      entriesByServiceId: {},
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
      status: "",
    },
  );
  const kubernetesEventSourcesRef = useRef<EventSource[]>([]);
  const jenkinsEventSourceRef = useRef<EventSource | null>(null);
  const logSequenceRef = useRef(0);
  const jenkinsSequenceRef = useRef(0);

  const microserviceJenkinsLogTarget = useMemo(
    () => resolveMicroserviceJenkinsLogTarget(microserviceProject),
    [microserviceProject],
  );
  const shouldUseJenkinsLogs = Boolean(microserviceJenkinsLogTarget);
  const jenkinsLogKey = microserviceJenkinsLogTarget?.key || "";
  const liveJenkinsEntryState =
    jenkinsEntryState.key === jenkinsLogKey ? jenkinsEntryState : null;
  const jenkinsStatus = liveJenkinsEntryState
    ? liveJenkinsEntryState.status
    : microserviceJenkinsLogTarget
      ? microserviceJenkinsLogTarget.queueItemId
        ? `Waiting for Jenkins`
        : "Waiting for Jenkins queue assignment"
      : "";
  const jenkinsError = liveJenkinsEntryState
    ? liveJenkinsEntryState.error
    : null;

  useEffect(() => {
    return subscribeMicroserviceStatusChanges(microserviceProject.id, () => {
      setStatusChangeVersion((current) => current + 1);
    });
  }, [microserviceProject.id]);

  useEffect(() => {
    if (shouldUseJenkinsLogs) {
      return;
    }

    clearMicroserviceJenkinsContext(microserviceProject.id);
  }, [microserviceProject.id, shouldUseJenkinsLogs]);

  useEffect(() => {
    if (
      shouldUseJenkinsLogs ||
      !namespace ||
      microserviceProject.services.length === 0
    ) {
      return;
    }

    let cancelled = false;

    async function loadPods() {
      const runtimePodsResult = await fetchLiveMicroserviceProjectRuntimePods(
        microserviceProject.id,
      );
      if (cancelled) {
        return;
      }

      if (!runtimePodsResult.ok) {
        setPodDiscoveryState({
          key: serviceLogKey,
          targetsByServiceId: {},
          error: runtimePodsResult.message,
        });
        return;
      }

      const targetsByServiceId: Record<string, ProjectPodTarget[]> = {};
      const runtimeServices = runtimePodsResult.data?.services || [];
      const runtimeServiceById = new Map<string, RuntimeServiceRecord>(
        runtimeServices.map((service: RuntimeServiceRecord) => [
          service.serviceId,
          service,
        ]),
      );
      const runtimeServiceByName = new Map<string, RuntimeServiceRecord>(
        runtimeServices.map((service: RuntimeServiceRecord) => [
          slugifyLogToken(service.serviceName),
          service,
        ]),
      );

      for (const service of microserviceProject.services) {
        const runtimeService =
          runtimeServiceById.get(service.id) ||
          runtimeServiceByName.get(slugifyLogToken(service.name)) ||
          null;

        if (runtimeService) {
          targetsByServiceId[service.id] = runtimeService.pods.map((pod) => ({
            podName: pod.name,
            sourceLabel: service.name,
          }));
        }
      }

      const missingServiceIds = microserviceProject.services
        .filter(
          (service) => (targetsByServiceId[service.id] || []).length === 0,
        )
        .map((service) => service.id);

      if (missingServiceIds.length > 0) {
        const namespacePodsResult = await fetchNamespacePods(
          namespace,
          APPLICATION_CLUSTER_TARGET,
        );
        if (!cancelled && namespacePodsResult.ok) {
          for (const service of microserviceProject.services) {
            if ((targetsByServiceId[service.id] || []).length > 0) {
              continue;
            }

            const matchedPods = matchServicePodsByName(
              microserviceProject,
              service.name,
              namespacePodsResult.data.pods,
            );
            if (matchedPods.length > 0) {
              targetsByServiceId[service.id] = matchedPods;
            }
          }
        }
      }

      setPodDiscoveryState({
        key: serviceLogKey,
        targetsByServiceId,
        error: null,
      });
    }

    void loadPods();
    const timer = window.setInterval(loadPods, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [microserviceProject, namespace, serviceLogKey, shouldUseJenkinsLogs]);

  const targetsByServiceId = useMemo(
    () =>
      podDiscoveryState.key === serviceLogKey
        ? podDiscoveryState.targetsByServiceId
        : {},
    [
      podDiscoveryState.key,
      podDiscoveryState.targetsByServiceId,
      serviceLogKey,
    ],
  );
  const firstServiceWithPods =
    microserviceProject.services.find(
      (service) => (targetsByServiceId[service.id] || []).length > 0,
    ) || null;
  const resolvedSelectedServiceId = microserviceProject.services.some(
    (service) => service.id === selectedServiceId,
  )
    ? selectedServiceId
    : firstServiceWithPods?.id || microserviceProject.services[0]?.id || "";
  const selectedService =
    microserviceProject.services.find(
      (service) => service.id === resolvedSelectedServiceId,
    ) ||
    microserviceProject.services[0] ||
    null;
  const podTargets = useMemo(
    () => (selectedService ? targetsByServiceId[selectedService.id] || [] : []),
    [selectedService, targetsByServiceId],
  );
  const kubernetesError =
    podDiscoveryState.key === serviceLogKey ? podDiscoveryState.error : null;
  const kubernetesLoading = podDiscoveryState.key !== serviceLogKey;

  useEffect(() => {
    kubernetesEventSourcesRef.current.forEach((eventSource) =>
      eventSource.close(),
    );
    kubernetesEventSourcesRef.current = [];

    if (
      shouldUseJenkinsLogs ||
      !streaming ||
      !namespace ||
      !selectedService ||
      podTargets.length === 0
    ) {
      return;
    }

    const nextSources = podTargets.map((target) => {
      const streamUrl = new URL(
        `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods/${encodeURIComponent(target.podName)}/logs/stream`,
        window.location.origin,
      );
      streamUrl.searchParams.set("tailLines", "40");
      streamUrl.searchParams.set(
        "targetClusterName",
        APPLICATION_CLUSTER_TARGET,
      );

      const eventSource = new EventSource(streamUrl.toString());
      eventSource.addEventListener("log", (event) => {
        const rawMessage =
          typeof event.data === "string" ? event.data.trimEnd() : "";
        const message = sanitizeLogText(rawMessage, [
          namespace,
          target.podName,
        ]);
        if (!message) {
          return;
        }

        setKubernetesEntryState((currentState) => {
          const currentEntries =
            currentState.key === serviceLogKey
              ? currentState.entriesByServiceId[selectedService.id] || []
              : [];
          logSequenceRef.current += 1;
          const nextEntry: LogEntry = {
            id: `pod-${selectedService.id}-${logSequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            source: sanitizeLogText(target.sourceLabel, [target.podName]),
            level: inferLogLevel(message),
            message,
          };

          return {
            key: serviceLogKey,
            entriesByServiceId: {
              ...(currentState.key === serviceLogKey
                ? currentState.entriesByServiceId
                : {}),
              [selectedService.id]: [...currentEntries.slice(-199), nextEntry],
            },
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
    namespace,
    podTargets,
    selectedService,
    serviceLogKey,
    streaming,
    shouldUseJenkinsLogs,
  ]);

  useEffect(() => {
    if (jenkinsEventSourceRef.current) {
      jenkinsEventSourceRef.current.close();
      jenkinsEventSourceRef.current = null;
    }

    if (!shouldUseJenkinsLogs || !microserviceJenkinsLogTarget || !streaming) {
      return;
    }

    if (!microserviceJenkinsLogTarget.queueItemId) {
      return;
    }

    const currentKey = jenkinsLogKey;
    const streamUrl = buildJenkinsQueueSseUrl(
      microserviceJenkinsLogTarget.jobName,
      microserviceJenkinsLogTarget.queueItemId,
    );
    jenkinsSequenceRef.current = 0;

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
        buildNumber: currentState.buildNumber,
        done: false,
        error: null,
        jobName: microserviceJenkinsLogTarget.jobName,
        key: currentKey,
        queueItemId:
          typeof message?.queueItemId === "number"
            ? message.queueItemId
            : microserviceJenkinsLogTarget.queueItemId,
        status: message?.message || `Waiting for Jenkins`,
      }));
    });

    eventSource.addEventListener("open", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      setJenkinsEntryState((currentState) => ({
        ...currentState,
        buildNumber:
          typeof message?.build === "number"
            ? message.build
            : currentState.buildNumber,
        done: false,
        error: null,
        jobName:
          typeof message?.job === "string" && message.job.trim()
            ? message.job.trim()
            : microserviceJenkinsLogTarget.jobName,
        key: currentKey,
        queueItemId: microserviceJenkinsLogTarget.queueItemId,
        status:
          typeof message?.build === "number"
            ? `Streaming Jenkins`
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

      const nextEntries = createJenkinsLogEntries(
        chunk,
        microserviceProject.id,
        () => {
          jenkinsSequenceRef.current += 1;
          return jenkinsSequenceRef.current;
        },
      );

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
          done: false,
          entries: [...currentEntries, ...nextEntries].slice(-500),
          error: null,
          jobName:
            typeof message?.job === "string" && message.job.trim()
              ? message.job.trim()
              : currentState.jobName,
          key: currentKey,
          queueItemId: microserviceJenkinsLogTarget.queueItemId,
          status:
            typeof message?.build === "number"
              ? `Streaming Jenkins`
              : currentState.status || "Streaming Jenkins logs",
        };
      });
    });

    eventSource.addEventListener("heartbeat", () => {
      setJenkinsEntryState((currentState) => ({
        ...currentState,
        key: currentKey,
        status: currentState.buildNumber
          ? `Streaming Jenkins`
          : currentState.status || "Streaming Jenkins logs",
      }));
    });

    eventSource.addEventListener("done", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      const buildResult = normalizeJenkinsBuildResult(message?.result);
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
          message: `Jenkins finished with ${buildResult}.`,
        });
      }
      setJenkinsEntryState((currentState) => ({
        ...currentState,
        buildNumber:
          typeof message?.build === "number"
            ? message.build
            : currentState.buildNumber,
        done: true,
        error: buildResult === "SUCCESS" ? null : `Jenkins finished with ${buildResult}.`,
        key: currentKey,
        status:
          buildResult === "SUCCESS"
            ? "Jenkins build completed"
            : "Jenkins build failed",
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
      const failureMessage = extractJenkinsFailureMessage(detail);

      if (failureMessage) {
        markMicroserviceDeploymentCompleted(
          microserviceProject.id,
          microserviceJenkinsLogTarget.queueItemId,
        );
        storeMicroserviceDeploymentFailure({
          projectId: microserviceProject.id,
          jenkinsJobName: microserviceJenkinsLogTarget.jobName,
          queueItemId: microserviceJenkinsLogTarget.queueItemId,
          message: failureMessage,
        });
      }

      setJenkinsEntryState((currentState) => ({
        ...currentState,
        done: true,
        error: detail,
        key: currentKey,
        status: failureMessage ? "Jenkins build failed" : "Jenkins stream failed",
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
    microserviceJenkinsLogTarget,
    microserviceProject.id,
    shouldUseJenkinsLogs,
    streaming,
  ]);

  const activeEntries = useMemo(() => {
    if (shouldUseJenkinsLogs) {
      return liveJenkinsEntryState?.entries || [];
    }

    return kubernetesEntryState.key === serviceLogKey && selectedService
      ? kubernetesEntryState.entriesByServiceId[selectedService.id] || []
      : [];
  }, [
    kubernetesEntryState.entriesByServiceId,
    kubernetesEntryState.key,
    liveJenkinsEntryState?.entries,
    selectedService,
    serviceLogKey,
    shouldUseJenkinsLogs,
  ]);

  const filteredEntries = useMemo(() => {
    const normalizedFilter = filter.trim().toLowerCase();
    return activeEntries.filter((entry) => {
      const matchesFilter =
        !normalizedFilter ||
        `${entry.source} ${entry.message} ${entry.level}`
          .toLowerCase()
          .includes(normalizedFilter);
      const matchesLevel = selectedLevels.has(entry.level);
      return matchesFilter && matchesLevel;
    });
  }, [activeEntries, filter, selectedLevels]);

  const hasFilter = filter.trim().length > 0;
  if (microserviceProject.services.length === 0) {
    return (
      <EmptySection
        title="No live logs available"
        body="This microservice project does not have any services to stream logs from yet."
      />
    );
  }
  if (!shouldUseJenkinsLogs && !namespace) {
    return (
      <EmptySection
        title="No live logs available"
        body="This microservice project does not have a runtime namespace yet."
      />
    );
  }

  const showRuntimePlaceholder =
    !shouldUseJenkinsLogs &&
    (kubernetesLoading || Boolean(kubernetesError) || podTargets.length === 0);
  const showEmptyBufferedState =
    !showRuntimePlaceholder && activeEntries.length === 0;
  const showEmptyFilteredState =
    !showRuntimePlaceholder &&
    activeEntries.length > 0 &&
    filteredEntries.length === 0;
  const streamSummaryLabel = shouldUseJenkinsLogs
    ? streaming
      ? jenkinsStatus || "Streaming Jenkins logs"
      : "Jenkins stream paused"
    : streaming
      ? podTargets.length > 0
        ? `Streaming ${podTargets.length} pod${podTargets.length === 1 ? "" : "s"}`
        : "Watching for pods"
      : "Pod stream paused";
  const sourceLabel = shouldUseJenkinsLogs
    ? microserviceJenkinsLogTarget?.jobName || "Jenkins"
    : selectedService?.name || "Pending";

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
          label={shouldUseJenkinsLogs ? "Source" : "Service"}
          value={sourceLabel}
          description={
            shouldUseJenkinsLogs
              ? "Current build pipeline source"
              : "Current runtime source"
          }
        />
        <WorkspaceStat
          label={shouldUseJenkinsLogs ? "Queue" : "Pods"}
          value={
            shouldUseJenkinsLogs
              ? microserviceJenkinsLogTarget?.queueItemId || "Pending"
              : podTargets.length
          }
          description={
            shouldUseJenkinsLogs
              ? "Active Jenkins queue item"
              : "Matched Kubernetes workloads"
          }
        />
        <WorkspaceStat
          label="Buffered"
          value={activeEntries.length}
          description="Log lines in memory"
        />
      </div>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title={shouldUseJenkinsLogs ? "Build logs" : "Service runtime logs"}
          description={
            shouldUseJenkinsLogs
              ? "While the project is still pending, this tab follows the live Jenkins deployment output. Once the project is ready, it switches back to per-service runtime logs."
              : "Live Kubernetes logs grouped by service. Pick a service to inspect its current runtime output."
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
                      if (shouldUseJenkinsLogs) {
                        setJenkinsEntryState({
                          buildNumber: null,
                          done: false,
                          entries: [],
                          error: null,
                          jobName:
                            microserviceJenkinsLogTarget?.jobName || null,
                          key: jenkinsLogKey,
                          queueItemId:
                            microserviceJenkinsLogTarget?.queueItemId || null,
                          status: microserviceJenkinsLogTarget?.queueItemId
                            ? `Waiting for Jenkins`
                            : "Waiting for Jenkins queue assignment",
                        });
                        if (jenkinsEventSourceRef.current) {
                          jenkinsEventSourceRef.current.close();
                          jenkinsEventSourceRef.current = null;
                        }
                        setJenkinsStreamResetKey((current) => current + 1);
                      } else if (selectedService) {
                        setKubernetesEntryState((currentState) => ({
                          key: serviceLogKey,
                          entriesByServiceId: {
                            ...(currentState.key === serviceLogKey
                              ? currentState.entriesByServiceId
                              : {}),
                            [selectedService.id]: [],
                          },
                        }));
                        setKubernetesStreamResetKey((current) => current + 1);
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
          className={`flex flex-col gap-4 ${shouldUseJenkinsLogs ? "" : "lg:flex-row"}`}
          style={{ minHeight: 0 }}
        >
          {!shouldUseJenkinsLogs ? (
            <div
              className="w-full lg:w-70 shrink-0 grid gap-3"
              style={{ alignContent: "start" }}
            >
              {microserviceProject.services.map((service) => {
                const matchedPods = targetsByServiceId[service.id] || [];
                const isActive = service.id === selectedService?.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelectedServiceId(service.id)}
                    className="grid gap-2 text-left"
                    style={{
                      padding: "14px",
                      borderRadius: borderRadius.lg,
                      border: `1px solid ${
                        isActive
                          ? "color-mix(in srgb, var(--dashboard-accent) 45%, var(--dashboard-border) 55%)"
                          : "var(--dashboard-border)"
                      }`,
                      background: isActive
                        ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent) 12%, var(--dashboard-panel) 88%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 96%, transparent) 100%)"
                        : "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      cursor: "pointer",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <strong style={{ ...typography.bodySm }}>
                        {service.name}
                      </strong>
                      <span
                        style={{
                          ...typography.caption,
                          color:
                            matchedPods.length > 0
                              ? "#45d0bd"
                              : "var(--dashboard-muted)",
                        }}
                      >
                        {matchedPods.length} pod
                        {matchedPods.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {service.framework || service.serviceType || "service"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Log Main View */}
          <div className="flex-1 min-w-0 grid gap-3">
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
                      background: streaming
                        ? "color-mix(in srgb, #45d0bd 10%, transparent)"
                        : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                      color: streaming ? "#45d0bd" : "var(--dashboard-muted)",
                      ...typography.caption,
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "999px",
                        background: streaming
                          ? "#45d0bd"
                          : "var(--dashboard-muted)",
                        boxShadow: streaming
                          ? "0 0 0 4px color-mix(in srgb, #45d0bd 16%, transparent)"
                          : "none",
                        flexShrink: 0,
                      }}
                    />
                    {streaming
                      ? streamSummaryLabel
                      : shouldUseJenkinsLogs
                        ? "Jenkins stream paused"
                        : "Pod stream paused"}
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
                    {shouldUseJenkinsLogs
                      ? microserviceJenkinsLogTarget?.jobName || "Jenkins"
                      : selectedService?.name || "Service"}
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

              <div className="flex items-center gap-2">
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
                      ...actionButtonStyle(
                        selectedLevels.size < 4 ? "accent" : "default",
                      ),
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
                      {(["info", "warn", "error", "success"] as const).map(
                        (level) => (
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
                            {selectedLevels.has(level) && (
                              <Check
                                size={14}
                                className="text-(--dashboard-accent)"
                              />
                            )}
                          </button>
                        ),
                      )}
                      {selectedLevels.size < 4 && (
                        <div className="mt-2 pt-2 border-t border-(--dashboard-border)">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedLevels(
                                new Set(["info", "warn", "error", "success"]),
                              )
                            }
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
                        <span className="text-sm text-(--dashboard-text)">
                          Wrap text
                        </span>
                        {wrapText && (
                          <Check
                            size={14}
                            className="text-(--dashboard-accent)"
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowTimestamps(!showTimestamps)}
                        className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                      >
                        <span className="text-sm text-(--dashboard-text)">
                          Show timestamps
                        </span>
                        {showTimestamps && (
                          <Check
                            size={14}
                            className="text-(--dashboard-accent)"
                          />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div
              className="grid gap-2"
              style={{
                height: 420,
                overflowY: "auto",
                overscrollBehavior: "contain",
                scrollbarGutter: "stable",
                padding: "10px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  filteredEntries.length > 0
                    ? "transparent"
                    : "linear-gradient(180deg, #090909 0%, #060606 100%)",
                alignContent: "start",
              }}
            >
              {shouldUseJenkinsLogs && jenkinsError ? (
                <div
                  className="grid gap-1 text-center"
                  style={{
                    padding: "12px 16px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid color-mix(in srgb, #ff6b6b 20%, var(--dashboard-border) 80%)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, #ff6b6b 10%, var(--dashboard-panel) 90%) 0%, var(--dashboard-panel) 100%)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    Jenkins logs warning
                  </strong>
                  <span style={{ ...typography.bodySm }}>{jenkinsError}</span>
                </div>
              ) : null}

              {!shouldUseJenkinsLogs && kubernetesLoading ? (
                <div
                  className="grid gap-2 place-items-center text-center"
                  style={{
                    minHeight: 400,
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
                    Looking for live Kubernetes workloads for this service.
                  </span>
                </div>
              ) : null}

              {!shouldUseJenkinsLogs &&
              !kubernetesLoading &&
              kubernetesError ? (
                <div
                  className="grid gap-1 text-center"
                  style={{
                    padding: "12px 16px",
                    borderRadius: borderRadius.lg,
                    border:
                      "1px solid color-mix(in srgb, #ff6b6b 35%, var(--dashboard-border) 65%)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, #ff6b6b 16%, var(--dashboard-panel) 84%) 0%, color-mix(in srgb, #ff6b6b 8%, var(--dashboard-panel) 92%) 100%)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    Runtime logs warning
                  </strong>
                  <span style={{ ...typography.bodySm }}>
                    {kubernetesError}
                  </span>
                </div>
              ) : null}

              {!shouldUseJenkinsLogs &&
              !kubernetesLoading &&
              !kubernetesError &&
              podTargets.length === 0 ? (
                <div
                  className="grid gap-2 place-items-center text-center"
                  style={{
                    minHeight: 320,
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
                    This service does not have any matched runtime pods yet.
                  </span>
                </div>
              ) : null}

              {filteredEntries.length > 0 ? (
                <EnterpriseLogViewer
                  entries={filteredEntries}
                  follow={followLogs}
                  height={shouldUseJenkinsLogs && jenkinsError ? 350 : 400}
                  showTimestamps={showTimestamps}
                  wrapText={wrapText}
                />
              ) : null}

              {filteredEntries.length === 0 &&
              (showEmptyBufferedState || showEmptyFilteredState) ? (
                <div
                  className="grid gap-3 place-items-center text-center"
                  style={{
                    minHeight: 400,
                    alignContent: "center",
                    padding: "24px 18px",
                    borderRadius: borderRadius.lg,
                    border: "1px dashed var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <FileText size={20} />

                  <strong style={{ color: "var(--dashboard-text)" }}>
                    {showEmptyBufferedState
                      ? "No log lines yet"
                      : "No matching log lines"}
                  </strong>

                  <span style={{ ...typography.bodySm, maxWidth: 420 }}>
                    {showEmptyBufferedState
                      ? shouldUseJenkinsLogs
                        ? "The Jenkins stream is connected, but no build lines have been buffered yet."
                        : "The stream is connected, but no runtime lines have been buffered for this service yet."
                      : "The current filter hides every buffered line. Clear the search or try a broader term."}
                  </span>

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
        </div>
      </WorkspaceSurface>
    </div>
  );
}
