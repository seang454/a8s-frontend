"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  FileTerminal,
  Filter,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useProjects } from "@/hooks/use-projects";
import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import { borderRadius } from "@/styles/border";
import { actionButtonStyle } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { EnterpriseLogViewer } from "@/components/logs/EnterpriseLogViewer";
import { MultiStepLoader } from "@/components/ui/multi-step-loader";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type { LiveProjectListItemRecord } from "@/types/live-project";
import {
  buildJenkinsQueueSseUrl,
  buildJenkinsSseUrl,
  parseStreamMessage,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import type {
  NamespacePodRecord,
  NamespacePodSummaryRecord,
  NamespaceLogEntry,
  ProjectLogOption,
} from "./LogsSections.types";
import {
  inferLogLevel,
  levelTone,
  isRunningPod,
  projectMatchesNamespace,
  matchProjectPods,
  sanitizeLogText,
} from "./LogsSections.helpers";
import ProjectPicker from "./ProjectPicker";
import LogsOverviewCards from "./LogsOverviewCards";

const NAMESPACE_PODS_CACHE_PREFIX = "a8s.namespacePods:";
const NAMESPACE_PODS_CACHE_TTL_MS = 45_000;

function isNamespacePodSummaryRecord(value: unknown): value is NamespacePodSummaryRecord {
  return Boolean(
    value &&
      typeof value === "object" &&
      "namespace" in value &&
      "total" in value &&
      "pods" in value &&
      Array.isArray((value as NamespacePodSummaryRecord).pods),
  );
}

function namespacePodsCacheKey(namespace: string) {
  return `${NAMESPACE_PODS_CACHE_PREFIX}${namespace}`;
}

function readCachedNamespacePods(namespace: string | null) {
  if (typeof window === "undefined" || !namespace) {
    return [];
  }

  try {
    const rawValue = window.sessionStorage.getItem(namespacePodsCacheKey(namespace));
    if (!rawValue) {
      return [];
    }

    const payload = JSON.parse(rawValue) as {
      cachedAt?: number;
      pods?: unknown;
    };
    if (
      typeof payload.cachedAt !== "number" ||
      Date.now() - payload.cachedAt > NAMESPACE_PODS_CACHE_TTL_MS ||
      !Array.isArray(payload.pods)
    ) {
      return [];
    }

    return payload.pods.filter((pod): pod is NamespacePodRecord =>
      Boolean(
        pod &&
          typeof pod === "object" &&
          "name" in pod &&
          typeof pod.name === "string" &&
          "phase" in pod &&
          typeof pod.phase === "string",
      ),
    );
  } catch {
    return [];
  }
}

function writeCachedNamespacePods(namespace: string, pods: NamespacePodRecord[]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      namespacePodsCacheKey(namespace),
      JSON.stringify({
        cachedAt: Date.now(),
        pods,
      }),
    );
  } catch {
    // Cache is a speed hint only.
  }
}

async function fetchNamespacePods(namespace: string) {
  const url = new URL(
    `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods`,
    window.location.origin,
  );
  url.searchParams.set("targetClusterName", "primary");

  const response = await fetch(url.toString(), {
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok || !isNamespacePodSummaryRecord(payload)) {
    return {
      ok: false as const,
      message:
        payload &&
        typeof payload === "object" &&
        "message" in payload &&
        typeof payload.message === "string"
          ? payload.message
          : "Could not load namespace pods.",
    };
  }

  return {
    ok: true as const,
    data: payload,
  };
}

function databaseDeploymentToLogProject(
  deployment: DatabaseDeploymentRecord,
): LiveProjectListItemRecord {
  return {
    kind: "database",
    id: deployment.id,
    name:
      deployment.projectName ||
      deployment.databaseName ||
      deployment.releaseName ||
      "Database deployment",
    status: deployment.status || "PENDING",
    createdAt: deployment.createdAt,
    updatedAt: deployment.updatedAt || deployment.createdAt,
    engine: deployment.engine || null,
    deploymentMode: deployment.deploymentMode || "single-instance",
    version: deployment.version || null,
    projectName: deployment.projectName || null,
    databaseName: deployment.databaseName || null,
    namespace: deployment.namespace || null,
    deploymentCount: 1,
    databaseDeploymentIds: [deployment.id],
    architectureType: "single-database",
    repoUrl: null,
    repoFullName: null,
    repoProvider: null,
    branch: null,
    framework: null,
    appPort: null,
    deployUrl: deployment.publicHostnames?.[0] || null,
    currentReleaseId: deployment.id,
    autoDeployEnabled: false,
    autoDeployTrigger: "BRANCH",
    releaseTagPattern: null,
    deletable: true,
    clusterReleaseName: deployment.releaseName || null,
    targetClusterName: null,
    protectFromDelete: deployment.protectFromDelete,
    maintenanceMode: deployment.maintenanceMode,
  };
}

export function NamespaceLogsWorkspace({
  namespace,
}: {
  namespace: string | null;
}) {
  const { projects } = useProjects({
    namespace,
    ensureWorkspaceNamespace: false,
  });
  const [pods, setPods] = useState<NamespacePodRecord[]>(() =>
    readCachedNamespacePods(namespace),
  );
  const [databaseDeployments, setDatabaseDeployments] = useState<
    DatabaseDeploymentRecord[]
  >([]);
  const [podsLoading, setPodsLoading] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [entryState, setEntryState] = useState<{
    entries: NamespaceLogEntry[];
    key: string;
  }>({
    entries: [],
    key: "",
  });
  const [streaming, setStreaming] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [filter, setFilter] = useState("");
  const [streamConnecting, setStreamConnecting] = useState(false);
  const [selectedLevels, setSelectedLevels] = useState<Set<NamespaceLogEntry["level"]>>(new Set(["info", "warn", "error", "success"]));
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  const sequenceRef = useRef(0);

  const [activeJenkinsBuild, setActiveJenkinsBuild] = useState<{
    jobName: string;
    buildNumber: number | null;
    queueItemId: number | null;
    status: string;
    releaseId?: string;
  } | null>(null);
  const [jenkinsEntries, setJenkinsEntries] = useState<NamespaceLogEntry[]>([]);
  const [jenkinsConnecting, setJenkinsConnecting] = useState(false);
  const [jenkinsStatus, setJenkinsStatus] = useState("");

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setFilterMenuOpen(false);
      }
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setActionsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadDatabaseDeployments() {
      const result = await fetchDatabaseDeployments();
      if (!cancelled && result.ok && result.data) {
        setDatabaseDeployments(result.data);
      }
    }

    void loadDatabaseDeployments();

    return () => {
      cancelled = true;
    };
  }, []);

  // Re-fetch database deployments when the selected project has pods but no matched pods yet.
  // This resolves a race condition where pods load before databaseDeployments.
  useEffect(() => {
    if (
      databaseDeployments.length > 0 ||
      podsLoading ||
      pods.length === 0
    ) {
      return;
    }
    let cancelled = false;
    async function reloadDeployments() {
      const result = await fetchDatabaseDeployments();
      if (!cancelled && result.ok && result.data) {
        setDatabaseDeployments(result.data);
      }
    }
    void reloadDeployments();
    return () => { cancelled = true; };
  }, [databaseDeployments.length, pods.length, podsLoading]);

  const databaseDeploymentNamespace = useMemo(
    () =>
      databaseDeployments.find((deployment) => deployment.namespace?.trim())
        ?.namespace ?? null,
    [databaseDeployments],
  );
  const effectiveNamespace = namespace || databaseDeploymentNamespace;

  useEffect(() => {
    if (!effectiveNamespace) {
      return;
    }

    const resolvedNamespace = effectiveNamespace;
    let cancelled = false;

    async function loadPods() {
      const cachedPods = readCachedNamespacePods(resolvedNamespace);
      if (cachedPods.length > 0) {
        setPods(cachedPods);
      }
      setPodsLoading(cachedPods.length === 0);
      const result = await fetchNamespacePods(resolvedNamespace);
      if (cancelled) {
        return;
      }

      setPodsLoading(false);
      if (result.ok) {
        setPods(result.data.pods);
        writeCachedNamespacePods(resolvedNamespace, result.data.pods);
      } else if (cachedPods.length === 0) {
        setPods([]);
      }
    }

    void loadPods();
    const timer = window.setInterval(loadPods, 12000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [effectiveNamespace]);

  const sortedPods = useMemo(
    () =>
      [...pods].sort((left, right) => {
        const leftRunning = isRunningPod(left) ? 0 : 1;
        const rightRunning = isRunningPod(right) ? 0 : 1;
        if (leftRunning !== rightRunning) {
          return leftRunning - rightRunning;
        }
        return left.name.localeCompare(right.name);
      }),
    [pods],
  );

  const logProjects = useMemo(() => {
    const existingDatabaseDeploymentIds = new Set(
      projects.flatMap((project) => [
        project.id,
        ...project.databaseDeploymentIds,
      ]),
    );
    const fallbackDatabaseProjects = databaseDeployments
      .filter((deployment) => !existingDatabaseDeploymentIds.has(deployment.id))
      .map(databaseDeploymentToLogProject);

    return [...projects, ...fallbackDatabaseProjects];
  }, [databaseDeployments, projects]);

  const projectOptions = useMemo<ProjectLogOption[]>(
    () =>
      logProjects
        .filter((project) => projectMatchesNamespace(project, effectiveNamespace))
        .map((project) => ({
          project,
          pods: matchProjectPods(project, sortedPods, databaseDeployments),
        }))
        .sort((left, right) => left.project.name.localeCompare(right.project.name)),
    [databaseDeployments, effectiveNamespace, logProjects, sortedPods],
  );

  const selectedProjectOption =
    projectOptions.find((option) => option.project.id === selectedProjectId) ??
    projectOptions.find((option) => option.pods.some(isRunningPod)) ??
    projectOptions[0] ??
    null;
  const streamPods = useMemo(
    () =>
      selectedProjectOption
        ? selectedProjectOption.pods.filter(isRunningPod).slice(0, 8)
        : [],
    [selectedProjectOption],
  );
  const streamPodNamesString = useMemo(
    () => streamPods.map((pod) => pod.name).join(","),
    [streamPods]
  );

  const logKey = useMemo(
    () =>
      [
        effectiveNamespace || "",
        selectedProjectOption?.project.id || "none",
        streamPodNamesString,
      ].join("|"),
    [effectiveNamespace, selectedProjectOption?.project.id, streamPodNamesString],
  );

  const entries = useMemo(
    () => (entryState.key === logKey ? entryState.entries : []),
    [entryState.entries, entryState.key, logKey]
  );

  const shouldUseJenkinsLogs = useMemo(() => {
    return (
      selectedProjectOption !== null &&
      streamPods.length === 0 &&
      activeJenkinsBuild !== null
    );
  }, [selectedProjectOption, streamPods.length, activeJenkinsBuild]);

  const displayEntries = useMemo(() => {
    if (shouldUseJenkinsLogs) {
      return jenkinsEntries;
    }
    return entries;
  }, [shouldUseJenkinsLogs, jenkinsEntries, entries]);

  const filteredEntries = useMemo(() => {
    const normalizedFilter = filter.trim().toLowerCase();
    return displayEntries.filter((entry) => {
      const matchesFilter = !normalizedFilter || 
        `${entry.pod} ${entry.message} ${entry.level}`.toLowerCase().includes(normalizedFilter);
      const matchesLevel = selectedLevels.has(entry.level);
      return matchesFilter && matchesLevel;
    });
  }, [displayEntries, filter, selectedLevels]);

  useEffect(() => {
    if (!selectedProjectOption) {
      setTimeout(() => setActiveJenkinsBuild(null), 0);
      return;
    }

    const project = selectedProjectOption.project;
    if (project.kind !== "monolith" && project.kind !== "microservices") {
      setTimeout(() => setActiveJenkinsBuild(null), 0);
      return;
    }

    let cancelled = false;
    async function loadProjectDetails() {
      try {
        const response = await fetch(`/api/projects/live/${encodeURIComponent(project.id)}`, {
          method: "GET",
          cache: "no-store",
        });
        if (cancelled) return;
        if (!response.ok) return;
        const payload = await response.json();

        if (project.kind === "monolith") {
          const releases = Array.isArray(payload.releases) ? payload.releases : [];
          for (const release of releases) {
            const statusUpper = (release.status || "").toUpperCase();
            if (statusUpper === "BUILDING" || statusUpper === "DEPLOYING") {
              const buildNumber = typeof release.buildNumber === 'number' ? release.buildNumber : parseInt(release.buildNumber, 10);
              const queueItemId = typeof release.queueItemId === 'number' ? release.queueItemId : parseInt(release.queueItemId, 10);
              
              setActiveJenkinsBuild({
                buildNumber: isNaN(buildNumber) ? null : buildNumber,
                jobName: resolveJenkinsJobName(release.jenkinsJobName),
                queueItemId: isNaN(queueItemId) ? null : queueItemId,
                status: release.status,
                releaseId: release.id,
              });
              return;
            }
          }
        } else if (project.kind === "microservices") {
          const proj = payload.project || payload;
          const statusUpper = (proj.status || "").toUpperCase();
          if (statusUpper === "BUILDING" || statusUpper === "DEPLOYING") {
            const queueItemId = parseInt(proj.queueItemId, 10);
            setActiveJenkinsBuild({
              buildNumber: null,
              jobName: resolveJenkinsJobName(proj.jenkinsJobName),
              queueItemId: isNaN(queueItemId) ? null : queueItemId,
              status: proj.status,
            });
            return;
          }
        }
        setActiveJenkinsBuild(null);
      } catch (err) {
        console.error("Failed to load project details for logs page", err);
      }
    }

    void loadProjectDetails();
    const interval = setInterval(loadProjectDetails, 8000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [selectedProjectOption]);

  useEffect(() => {
    if (!shouldUseJenkinsLogs || !activeJenkinsBuild || !streaming) {
      setTimeout(() => {
        setJenkinsEntries([]);
        setJenkinsStatus("");
        setJenkinsConnecting(false);
      }, 0);
      return;
    }

    const target = activeJenkinsBuild;
    const streamUrl = target.buildNumber
      ? buildJenkinsSseUrl(target.jobName, target.buildNumber)
      : target.queueItemId
        ? buildJenkinsQueueSseUrl(target.jobName, target.queueItemId)
        : null;

    if (!streamUrl) {
      return;
    }

    setTimeout(() => {
      setJenkinsConnecting(true);
      setJenkinsStatus(
        target.buildNumber
          ? `Opening Jenkins build #${target.buildNumber}...`
          : `Waiting for Jenkins queue #${target.queueItemId}...`
      );
    }, 0);

    const eventSource = new EventSource(streamUrl);
    let streamDone = false;
    let receivedFirstLogChunk = false;

    eventSource.addEventListener("queued", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      setJenkinsStatus(
        message?.message ||
        `Waiting for Jenkins queue #${target.queueItemId}`,
      );
    });

    eventSource.addEventListener("open", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      setJenkinsStatus(
        typeof message?.build === "number"
          ? `Streaming Jenkins build #${message.build}`
          : "Streaming Jenkins logs",
      );
    });

    eventSource.addEventListener("log", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      const chunk = message?.chunk || "";
      if (!chunk) {
        return;
      }
      setJenkinsConnecting(false);

      const nextEntries = chunk
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0)
        .map((line) => {
          const sanitizedLine = sanitizeLogText(line);
          sequenceRef.current += 1;
          return {
            id: `jenkins-${sequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            level: inferLogLevel(sanitizedLine),
            pod: "jenkins-pipeline",
            message: sanitizedLine,
          };
        });

      setJenkinsEntries((current) => {
        const currentEntries = receivedFirstLogChunk ? current : [];
        receivedFirstLogChunk = true;
        return [...currentEntries, ...nextEntries].slice(-500);
      });
    });

    eventSource.addEventListener("done", () => {
      streamDone = true;
      setJenkinsStatus("Jenkins build completed");
      setJenkinsConnecting(false);
      eventSource.close();
    });

    eventSource.addEventListener("error", () => {
      if (streamDone) return;
      setJenkinsStatus("Jenkins stream failed");
      setJenkinsConnecting(false);
      eventSource.close();
    });

    return () => {
      streamDone = true;
      eventSource.close();
    };
  }, [shouldUseJenkinsLogs, activeJenkinsBuild, streaming]);

  useEffect(() => {
    if (!effectiveNamespace || !streaming || !streamPodNamesString) {
      return;
    }

    const resolvedNamespace = effectiveNamespace;
    const connectingTimeout = setTimeout(() => setStreamConnecting(true), 0);

    const podNames = streamPodNamesString.split(",");
    // Track cleanup handles per pod
    const cleanupFns: (() => void)[] = [];

    podNames.forEach((podName) => {
      let source: EventSource | null = null;
      let retryDelay = 1500;
      let retryTimeout: ReturnType<typeof setTimeout> | null = null;
      let destroyed = false;

      function buildUrl() {
        const streamUrl = new URL(
            `/api/kubernetes/namespaces/${encodeURIComponent(
              resolvedNamespace,
            )}/pods/${encodeURIComponent(podName)}/logs/stream`,
          window.location.origin,
        );
        streamUrl.searchParams.set("tailLines", "160");
        streamUrl.searchParams.set("targetClusterName", "primary");
        return streamUrl.toString();
      }

      function connect() {
        if (destroyed) return;
        source = new EventSource(buildUrl());

        source.addEventListener("log", (event) => {
          const rawMessage =
            typeof event.data === "string" ? event.data.trimEnd() : "";
          const message = sanitizeLogText(rawMessage, [resolvedNamespace, podName]);
          if (!message) return;

          // First message received — no longer connecting
          setStreamConnecting(false);
          // Reset backoff on successful messages
          retryDelay = 1500;

          sequenceRef.current += 1;
          setEntryState((current) => {
            const currentEntries = current.key === logKey ? current.entries : [];
            return {
              key: logKey,
              entries: [
                ...currentEntries.slice(-499),
                {
                  id: `${podName}-${sequenceRef.current}`,
                  timestamp: new Date().toLocaleTimeString(),
                  level: inferLogLevel(message),
                  pod: "runtime source",
                  message,
                },
              ],
            };
          });
        });

        source.addEventListener("error", () => {
          if (destroyed) return;
          source?.close();
          source = null;
          // Exponential backoff up to 30s
          retryDelay = Math.min(retryDelay * 2, 30_000);
          retryTimeout = setTimeout(connect, retryDelay);
        });
      }

      connect();

      cleanupFns.push(() => {
        destroyed = true;
        if (retryTimeout) clearTimeout(retryTimeout);
        source?.close();
      });
    });

    // If no log events arrive within 6s, stop showing "Connecting…" and fall through to "No recent logs"
    const connectingFallbackTimeout = setTimeout(() => setStreamConnecting(false), 6000);

    return () => {
      clearTimeout(connectingTimeout);
      clearTimeout(connectingFallbackTimeout);
      cleanupFns.forEach((fn) => fn());
    };
  }, [effectiveNamespace, logKey, resetKey, streamPodNamesString, streaming]);

  return (
    <div className="grid gap-5">
      <LogsOverviewCards loading={podsLoading || !effectiveNamespace} pods={pods} projectOptions={projectOptions} />

        <WorkspaceSurface className="grid gap-0 min-w-0" padding="0">
          <div 
            className="flex flex-col gap-3 p-3 border-b border-(--dashboard-border)"
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="a8s-glass-elevated flex items-center gap-2 px-2.5 py-1 rounded-full">
                  <div className={`w-2 h-2 rounded-full ${shouldUseJenkinsLogs || streamPods.length > 0 ? 'bg-[#45d0bd] animate-pulse' : 'bg-red-400'}`} />
                  <span className="text-base font-bold tracking-tight text-(--dashboard-muted) uppercase">
                    {shouldUseJenkinsLogs || streamPods.length > 0 ? 'Live Stream' : 'Offline'}
                  </span>
                </div>
                <div className="grid gap-0 min-w-0">
                  <span
                    className="truncate type-body-strong"
                    style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                  >
                    {selectedProjectOption?.project.name ?? "Select Project"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPodsLoading(true);
                    setResetKey((prev) => prev + 1);
                  }}
                  className="a8s-btn-glass inline-flex items-center justify-center transition-colors rounded-full"
                  style={{
                    width: 28,
                    height: 28,
                    color: "var(--dashboard-muted)",
                  }}
                  title="Refresh pods and restart stream"
                >
                  <RotateCcw size={14} className={podsLoading ? "animate-spin" : ""} />
                </button>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="a8s-glass-tray hidden sm:flex items-center gap-3 px-3 py-1 rounded-full mr-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base text-(--dashboard-muted) uppercase font-bold">Health</span>
                    <span className={`text-base font-bold ${shouldUseJenkinsLogs || streamPods.length > 0 ? 'text-[#45d0bd]' : 'text-red-400'}`}>
                      {shouldUseJenkinsLogs || streamPods.length > 0 ? '100%' : '0%'}
                    </span>
                  </div>
                  <div className="w-px h-3 bg-(--dashboard-border)" />
                  <div className="flex items-center gap-1.5">
                    <span className="text-base text-(--dashboard-muted) uppercase font-bold">Errors</span>
                    <span className={`text-base font-bold ${filteredEntries.filter(e => e.level === 'error').length > 0 ? 'text-red-400' : 'text-(--dashboard-text)'}`}>
                      {filteredEntries.filter(e => e.level === 'error').length}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="relative" ref={filterMenuRef}>
                    <button
                      type="button"
                      onClick={() => setFilterMenuOpen(!filterMenuOpen)}
                      style={{
                        ...actionButtonStyle(selectedLevels.size < 4 ? "accent" : "default"),
                        width: 32,
                        height: 32,
                        padding: 0,
                        borderRadius: 999,
                      }}
                      title="Filter Levels"
                    >
                      <Filter size={14} />
                    </button>
                    {filterMenuOpen && (
                      <div
                        className="a8s-glass-panel absolute right-0 top-full mt-2 z-50 min-w-40 p-1.5 rounded-[18px]"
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
                            className="flex items-center justify-between w-full px-2.5 py-1.5 rounded-[12px] hover:bg-[var(--glass-elevated-bg)] transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <div
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  background: levelTone(level),
                                }}
                              />
                              <span className="text-base capitalize text-(--dashboard-text)">{level}</span>
                            </div>
                            {selectedLevels.has(level) && <Check size={12} className="text-(--dashboard-accent)" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative" ref={actionsMenuRef}>
                    <button
                      type="button"
                      onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
                      style={{
                        ...actionButtonStyle(actionsMenuOpen ? "accent" : "default"),
                        width: 32,
                        height: 32,
                        padding: 0,
                        borderRadius: 999,
                      }}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    {actionsMenuOpen && (
                      <div
                        className="a8s-glass-panel absolute right-0 top-full mt-2 z-50 min-w-56 p-1.5 rounded-[18px] animate-in fade-in slide-in-from-top-2 duration-200"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setStreaming((current) => !current);
                            setActionsMenuOpen(false);
                          }}
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-[12px] hover:bg-[var(--glass-elevated-bg)] transition-colors text-base text-(--dashboard-text) whitespace-nowrap"
                        >
                          {streaming ? <Pause size={14} /> : <Play size={14} />}
                          {streaming ? "Pause stream" : "Resume stream"}
                        </button>
                        <div className="my-1 border-t border-(--dashboard-border)" />
                        <button
                          type="button"
                          onClick={() => {
                            setEntryState({
                              entries: [],
                              key: logKey,
                            });
                            setResetKey((prev) => prev + 1);
                            setActionsMenuOpen(false);
                          }}
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-[12px] hover:bg-[var(--glass-elevated-bg)] transition-colors text-base text-red-400 whitespace-nowrap"
                        >
                          <RotateCcw size={14} />
                          Clear & Restart
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1">
                <ProjectPicker
                  options={projectOptions}
                  selectedId={selectedProjectId ?? selectedProjectOption?.project.id ?? null}
                  onSelect={(id) => {
                    setSelectedProjectId(id);
                    setEntryState({
                      entries: [],
                      key: "",
                    });
                  }}
                />
              </div>
              <div className="relative w-48 sm:w-64">
                <Search
                  size={14}
                  style={{
                    position: "absolute",
                    left: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--dashboard-muted)",
                  }}
                />
                <input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder="Search logs..."
                  className="a8s-form-input"
                  style={{
                    width: "100%",
                    height: 36,
                    padding: "0 12px 0 32px",
                    outline: "none",
                    fontSize: 16,
                  }}
                />
              </div>
            </div>
          </div>

          <div 
            className="p-4 pt-0"
          >

          <div
            className="grid gap-2"
            style={{
              height: 460,
              overflowY: filteredEntries.length > 0 ? "hidden" : "auto",
              overscrollBehavior: "contain",
              scrollbarGutter: "stable",
              padding: filteredEntries.length > 0 ? 0 : "10px",
              borderRadius: borderRadius.lg,
              border: filteredEntries.length > 0 ? "none" : "1px solid var(--dashboard-border)",
              background:
                filteredEntries.length > 0
                  ? "transparent"
                  : "#1F2937",
              boxShadow:
                filteredEntries.length > 0
                  ? "none"
                  : "inset 0 1px 0 color-mix(in srgb, #ffffff 6%, transparent)",
              alignContent: filteredEntries.length === 0 ? "stretch" : "start",
            }}
          >
            {filteredEntries.length === 0 &&
            (podsLoading ||
              (shouldUseJenkinsLogs && jenkinsConnecting) ||
              (streamPods.length > 0 && streamConnecting)) ? (
              <MultiStepLoader
                contained
                loading
                duration={1000}
                loadingStates={[
                  { text: "Resolving workspace namespace" },
                  { text: "Discovering active Kubernetes pods" },
                  { text: shouldUseJenkinsLogs ? "Connecting to Jenkins build stream" : "Attaching live container log stream" },
                  { text: "Streaming container stdout & stderr" },
                ]}
              />
            ) : filteredEntries.length === 0 ? (
              <div
                className="grid gap-2 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  alignContent: "center",
                  padding: "18px",
                  color: "#a1a1aa",
                }}
              >
                <FileTerminal size={24} color="var(--dashboard-accent)" />
                <strong style={{ color: "#e4e4e7" }}>
                  {selectedProjectOption
                    ? shouldUseJenkinsLogs
                      ? jenkinsConnecting
                        ? "Connecting to build stream..."
                        : jenkinsStatus || "Waiting for build logs..."
                      : streamPods.length > 0
                        ? streamConnecting
                          ? "Connecting to log stream…"
                          : filter.trim() || selectedLevels.size < 4
                            ? "No logs match your filters"
                            : "No recent logs"
                        : "No runtime pods found for this project"
                    : "No project selected"}
                </strong>
                <span className="type-body-sm">
                  {selectedProjectOption
                    ? shouldUseJenkinsLogs
                      ? "Streaming real-time docker build and pipeline logs directly from Jenkins."
                      : streamPods.length > 0
                        ? streamConnecting
                          ? "Fetching the last 160 lines from the pod log — this will appear shortly."
                          : filter.trim() || selectedLevels.size < 4
                            ? "Try adjusting your search or level filters."
                            : "The pod is running but produced no recent output. New lines will appear here in real time."
                        : "The selected project exists, but no matching running pod was found in this namespace."
                    : "Select a project above to stream its runtime logs here."}
                </span>
              </div>
            ) : null}

            {filteredEntries.length > 0 ? (
              <EnterpriseLogViewer
                entries={filteredEntries}
                height={460}
                showTimestamps
                wrapText
              />
            ) : null}
          </div>
        </div>
      </WorkspaceSurface>
    </div>
  );
}

export type { NamespacePodRecord };
