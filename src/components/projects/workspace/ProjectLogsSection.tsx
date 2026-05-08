"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Pause, Play, RotateCcw, Search } from "lucide-react";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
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

function isKubernetesPodSummaryRecord(
  value: KubernetesPodSummaryRecord | { message?: string } | null,
): value is KubernetesPodSummaryRecord {
  return Boolean(
    value
      && typeof value === "object"
      && "namespace" in value
      && "total" in value
      && "pods" in value
      && Array.isArray(value.pods),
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

function buildRuntimeServiceNameCandidates(projectName: string, serviceName: string) {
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
    normalizedMessage.includes(" error")
    || normalizedMessage.startsWith("error")
    || normalizedMessage.includes(" exception")
    || normalizedMessage.includes(" failed")
    || normalizedMessage.includes(" failure")
    || normalizedMessage.includes("refused")
    || normalizedMessage.includes("unhealthy")
  ) {
    return "error";
  }

  if (
    normalizedMessage.includes(" warn")
    || normalizedMessage.startsWith("warn")
    || normalizedMessage.includes(" waiting")
    || normalizedMessage.includes("retry")
  ) {
    return "warn";
  }

  if (
    normalizedMessage.includes(" started")
    || normalizedMessage.includes(" ready")
    || normalizedMessage.includes("registered")
    || normalizedMessage.includes("success")
    || normalizedMessage.includes(" 200 ")
    || normalizedMessage.includes(" up")
  ) {
    return "success";
  }

  return "info";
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

async function fetchNamespacePods(
  namespace: string,
): Promise<
  | { ok: true; data: KubernetesPodSummaryRecord }
  | { ok: false; message: string }
> {
  try {
    const response = await fetch(
      `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods`,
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
          (payload && "message" in payload && typeof payload.message === "string"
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
      ["proxy", "info", `Accepted connection for ${latest.databaseName} on ${latest.serviceHost || "pending-host"}:${latest.servicePort || "pending-port"}`],
      ["sql", "success", `SELECT count(*) FROM ${latest.databaseName}.health_checks completed in 12ms`],
      ["driver", "info", `Client authenticated as ${latest.username}`],
      ["audit", "warn", `Credential fetch requested for ${latest.releaseName}`],
      ["query", "success", `INSERT batch committed on ${latest.releaseName}`],
      ["policy", "info", `Network policy ${latest.networkPolicyEnabled ? "verified" : "not enabled"} for namespace ${latest.namespace}`],
    ] as const;
  }

  if (monolithDetail) {
    const latestRelease = monolithDetail.releases[0] || null;
    return [
      ["ingress", "info", `Traffic routed to ${monolithDetail.project.deployUrl || "pending-url"}`],
      ["build", "success", `Release ${latestRelease?.versionTag || latestRelease?.versionName || latestRelease?.appName || "pending"} passed smoke checks`],
      ["webhook", "info", `Webhook trigger received for branch ${monolithDetail.project.branch || "main"}`],
      ["deploy", "warn", `Rollout status ${latestRelease?.status || "PENDING"} on port ${latestRelease?.appPort || monolithDetail.project.appPort || "pending"}`],
      ["runtime", "success", "Application health endpoint returned 200 OK"],
      ["release", "info", `Auto deploy ${monolithDetail.project.autoDeployEnabled ? "enabled" : "disabled"}`],
    ] as const;
  }

  if (microserviceProject) {
    return microserviceProject.services.flatMap((service) => [
      [service.name, "info", `Dispatching request to ${service.name}`],
      [service.name, "success", `Service ${service.name} responded in ${12 + service.name.length}ms`],
      [service.name, "warn", `Dependency graph includes ${service.dependsOn.length} linked service(s)`],
    ]) as ReadonlyArray<readonly [string, LogEntry["level"], string]>;
  }

  return [] as const;
}

function buildSeedEntries(
  templates: ReadonlyArray<readonly [string, LogEntry["level"], string]>,
) {
  return templates.slice(0, Math.min(templates.length, 4)).map(
    ([source, level, message], idx) => ({
      id: `seed-${idx}`,
      timestamp: new Date(Date.now() - (4 - idx) * 15000).toLocaleTimeString(),
      source,
      level,
      message,
    }),
  );
}

function parseDatabaseStatusLogs(statusLog: string | null | undefined): LogEntry[] {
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
        source: "platform",
        level: inferLogLevel(message),
        message,
      };
    });
}

export function ProjectLogsSection({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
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
        .map(([source, level, message]) => `${source}\u001f${level}\u001f${message}`)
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
  const [kubernetesStreamResetKey, setKubernetesStreamResetKey] = useState(0);
  const counterRef = useRef(0);
  const logViewportRef = useRef<HTMLDivElement | null>(null);
  const kubernetesEventSourcesRef = useRef<EventSource[]>([]);
  const logSequenceRef = useRef(0);
  const [podDiscoveryState, setPodDiscoveryState] = useState<PodDiscoveryState>({
    key: "",
    targets: [],
    error: null,
  });
  const [kubernetesEntryState, setKubernetesEntryState] =
    useState<KubernetesEntryState>({
      key: "",
      entries: [],
    });
  const [databaseStreamState, setDatabaseStreamState] =
    useState<EntryState>({
      templateSignature: "",
      entries: [],
    });

  const isDatabaseProject = databaseDeployments.length > 0;

  const databaseLogKey = useMemo(() => {
    if (!isDatabaseProject) return "";
    const latest = databaseDeployments[0];
    return `${latest.id}|${latest.updatedAt}`;
  }, [databaseDeployments, isDatabaseProject]);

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
    microserviceProject?.workspaceNamespace && microserviceProject.services.length > 0,
  );

  const podTargets = useMemo(
    () =>
      podDiscoveryState.key === microserviceLogKey
        ? podDiscoveryState.targets
        : [],
    [microserviceLogKey, podDiscoveryState.key, podDiscoveryState.targets],
  );

  const kubernetesError =
    podDiscoveryState.key === microserviceLogKey ? podDiscoveryState.error : null;

  const kubernetesLoading =
    shouldUseKubernetesLogs && podDiscoveryState.key !== microserviceLogKey;


  const entries: LogEntry[] = isDatabaseProject ? seedEntries : (
    entryState.templateSignature === templateSignature
      ? entryState.entries
      : seedEntries
  );

  const activeEntries = useMemo<LogEntry[]>(() => {
    if (shouldUseKubernetesLogs) {
      return kubernetesEntryState.key === microserviceLogKey
        ? kubernetesEntryState.entries
        : [];
    }
    if (isDatabaseProject) {
      if (databaseStreamState.entries.length > 0) {
        return databaseStreamState.entries;
      }
      return seedEntries;
    }
    return entries;
  }, [shouldUseKubernetesLogs, kubernetesEntryState, microserviceLogKey, isDatabaseProject, databaseStreamState.entries, seedEntries, entries]);
  const streamSummaryLabel = shouldUseKubernetesLogs
    ? streaming
      ? podTargets.length > 0
        ? `Streaming ${podTargets.length} pod${podTargets.length === 1 ? "" : "s"}`
        : "Watching for pods"
      : "Pod stream paused"
    : streaming
      ? "Preview stream live"
      : "Preview stream paused";
  const sourceSummaryLabel = shouldUseKubernetesLogs
    ? podTargets.length > 0
      ? `${podTargets.length} active source${podTargets.length === 1 ? "" : "s"}`
      : "No runtime sources yet"
    : `${templates.length} preview template${templates.length === 1 ? "" : "s"}`;

  useEffect(() => {
    counterRef.current = entries.length;
  }, [entries.length]);

  useEffect(() => {
    if (shouldUseKubernetesLogs || !streaming || templates.length === 0) {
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
  }, [databaseDeployments, seedEntries, shouldUseKubernetesLogs, streaming, templateSignature, templates]);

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
    kubernetesEventSourcesRef.current.forEach((eventSource) => eventSource.close());
    kubernetesEventSourcesRef.current = [];

    if (
      !shouldUseKubernetesLogs
      || !streaming
      || !microserviceProject?.workspaceNamespace
      || podTargets.length === 0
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

  // Effect for Unified Database Deployment Stream
  useEffect(() => {
    if (!isDatabaseProject || !streaming) return;
    const latest = databaseDeployments[0];
    if (!latest.namespace || !latest.releaseName) return;

    const streamUrl = new URL(
      `/api/kubernetes/namespaces/${encodeURIComponent(latest.namespace)}/releases/${encodeURIComponent(latest.releaseName)}/deployment-stream`,
      window.location.origin
    );

    const eventSource = new EventSource(streamUrl.toString());

    eventSource.addEventListener("deployment-event", (event) => {
      try {
        const data = JSON.parse(event.data);
        const nextEntry: LogEntry = {
          id: `db-event-${Date.now()}-${Math.random()}`,
          timestamp: new Date(data.timestamp).toLocaleTimeString(),
          source: "platform",
          level: data.type === "Warning" ? "warn" : "info",
          message: `[${data.reason}] ${data.message}`,
        };

        setDatabaseStreamState(prev => ({
          templateSignature: databaseLogKey,
          entries: [...prev.entries.slice(-299), nextEntry]
        }));
      } catch (e) {
        console.error("Failed to parse deployment event", e);
      }
    });

    eventSource.addEventListener("pod-log", (event) => {
      try {
        const data = JSON.parse(event.data);
        const nextEntry: LogEntry = {
          id: `db-pod-log-${Date.now()}-${Math.random()}`,
          timestamp: new Date().toLocaleTimeString(),
          source: data.pod,
          level: inferLogLevel(data.content),
          message: data.content,
        };

        setDatabaseStreamState(prev => ({
          templateSignature: databaseLogKey,
          entries: [...prev.entries.slice(-299), nextEntry]
        }));
      } catch (e) {
        console.error("Failed to parse pod log", e);
      }
    });

    eventSource.addEventListener("console-log", (event) => {
      try {
        const data = JSON.parse(event.data);
        const nextEntry: LogEntry = {
          id: `db-console-${Date.now()}-${Math.random()}`,
          timestamp: new Date().toLocaleTimeString(),
          source: "engine",
          level: inferLogLevel(data.content),
          message: data.content,
        };

        setDatabaseStreamState(prev => ({
          templateSignature: databaseLogKey,
          entries: [...prev.entries.slice(-299), nextEntry]
        }));
      } catch (e) {
        console.error("Failed to parse console log", e);
      }
    });

    return () => eventSource.close();
  }, [isDatabaseProject, databaseDeployments, databaseLogKey, streaming]);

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
    if (!normalizedFilter) {
      return activeEntries;
    }

    return activeEntries.filter((entry) =>
      `${entry.source} ${entry.message} ${entry.level}`
        .toLowerCase()
        .includes(normalizedFilter),
    );
  }, [activeEntries, filter]);
  const hasFilter = filter.trim().length > 0;
  const showEmptyBufferedState =
    !kubernetesLoading
    && !kubernetesError
    && (!shouldUseKubernetesLogs || podTargets.length > 0)
    && activeEntries.length === 0;
  const showEmptyFilteredState =
    !kubernetesLoading
    && !kubernetesError
    && (!shouldUseKubernetesLogs || podTargets.length > 0)
    && activeEntries.length > 0
    && filteredEntries.length === 0;
  const showRuntimePlaceholder =
    shouldUseKubernetesLogs
    && (kubernetesLoading || Boolean(kubernetesError) || podTargets.length === 0);

  if (!shouldUseKubernetesLogs && templates.length === 0) {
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
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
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
          title="Live request and platform log stream"
          description={
            shouldUseKubernetesLogs
              ? "Streaming live Kubernetes pod logs for the project services. Once workloads exist, this view follows runtime logs instead of the earlier Jenkins deploy phase."
              : "Realtime request, deployment, and health events for this project. Backend streaming is still using preview log templates for this project type."
          }
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setFollowLogs((current) => !current)}
                style={actionButtonStyle(followLogs ? "accent" : "default")}
              >
                {followLogs ? <Play size={14} /> : <Pause size={14} />}
                {followLogs ? "Following" : "Follow"}
              </button>
              <button
                type="button"
                onClick={() => setStreaming((current) => !current)}
                style={actionButtonStyle(streaming ? "accent" : "default")}
              >
                {streaming ? <Pause size={14} /> : <Play size={14} />}
                {streaming ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() =>
                  shouldUseKubernetesLogs
                    ? (() => {
                        setKubernetesEntryState({
                          key: microserviceLogKey,
                          entries: [],
                        });
                        setKubernetesStreamResetKey((current) => current + 1);
                      })()
                    : setEntryState({
                        templateSignature,
                        entries: [],
                      })
                }
                style={actionButtonStyle()}
              >
                <RotateCcw size={14} />
                Clear
              </button>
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
                      background: streaming ? "#45d0bd" : "var(--dashboard-muted)",
                      boxShadow: streaming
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

            <div className="relative">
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
                placeholder="Filter by service, level, or message..."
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
                  boxShadow: "inset 0 1px 0 color-mix(in srgb, #ffffff 18%, transparent)",
                }}
              />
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
              background:
                "linear-gradient(180deg, #090909 0%, #060606 100%)",
              alignContent:
                showRuntimePlaceholder
                || showEmptyBufferedState
                || showEmptyFilteredState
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
                <span>Looking for live Kubernetes workloads for this project.</span>
              </div>
            ) : null}
            {shouldUseKubernetesLogs && !kubernetesLoading && kubernetesError ? (
              <div
                className="grid gap-2 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  height: "100%",
                  alignContent: "center",
                  padding: "18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid color-mix(in srgb, #ff6b6b 20%, var(--dashboard-border) 80%)",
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
            {shouldUseKubernetesLogs
            && !kubernetesLoading
            && !kubernetesError
            && podTargets.length === 0 ? (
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
                  The deployment exists, but this view has not found the service pods yet.
                </span>
              </div>
            ) : null}
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="grid gap-2 relative"
                style={{
                  padding: "12px 14px",
                  borderRadius: borderRadius.md,
                  border: `1px solid ${entry.level !== "info" ? `color-mix(in srgb, ${levelTone(entry.level)} 16%, #ffffff08)` : "#ffffff08"}`,
                  background: entry.level !== "info" ? `color-mix(in srgb, ${levelTone(entry.level)} 6%, #ffffff05)` : "#ffffff05",
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    insetBlock: 0,
                    insetInlineStart: 0,
                    width: 3,
                    background: levelTone(entry.level),
                    borderRadius: `${borderRadius.md} 0 0 ${borderRadius.md}`,
                  }}
                />
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="inline-flex items-center"
                      style={{
                        minHeight: 22,
                        padding: "0 8px",
                        borderRadius: borderRadius.pill,
                        background: "#ffffff10",
                        color: "#a0a0a0",
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {entry.source}
                    </span>
                    <span
                      className="inline-flex items-center"
                      style={{
                        minHeight: 22,
                        padding: "0 8px",
                        borderRadius: borderRadius.pill,
                        border: `1px solid color-mix(in srgb, ${levelTone(entry.level)} 30%, transparent)`,
                        color: levelTone(entry.level),
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                      }}
                    >
                      {levelLabel(entry.level)}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      color: "#808080",
                      fontFamily: "ui-monospace, monospace",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {entry.timestamp}
                  </span>
                </div>
                <span
                  style={{
                    color: entry.level === "error" ? "#ff8c8c" : entry.level === "warn" ? "#ffe0a3" : entry.level === "success" ? "#a3f0e5" : "#e0e0e0",
                    fontFamily:
                      'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                    fontSize: 13,
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.6,
                    paddingInlineStart: 2,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                    minWidth: 0,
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
