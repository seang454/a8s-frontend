"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Database,
  FileTerminal,
  Filter,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Search,
  Server,
} from "lucide-react";
import {
  WorkspaceMetricCard,
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useProjects } from "@/hooks/use-projects";
import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import { borderRadius } from "@/styles/border";
import { actionButtonStyle } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type { LiveProjectListItemRecord } from "@/types/live-project";
import {
  buildJenkinsQueueSseUrl,
  buildJenkinsSseUrl,
  parseStreamMessage,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";

type NamespacePodRecord = {
  name: string;
  phase: string;
  podIP: string | null;
  nodeName: string | null;
};

type NamespacePodSummaryRecord = {
  namespace: string;
  total: number;
  pods: NamespacePodRecord[];
};

type NamespaceLogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  pod: string;
  message: string;
};

type ProjectLogOption = {
  project: LiveProjectListItemRecord;
  pods: NamespacePodRecord[];
};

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

function inferLogLevel(message: string): NamespaceLogEntry["level"] {
  const normalized = message.trim().toLowerCase();

  if (
    normalized.includes("error") ||
    normalized.includes("exception") ||
    normalized.includes("failed") ||
    normalized.includes("refused") ||
    normalized.includes("fatal")
  ) {
    return "error";
  }

  if (
    normalized.includes("warn") ||
    normalized.includes("retry") ||
    normalized.includes("waiting") ||
    normalized.includes("back-off")
  ) {
    return "warn";
  }

  if (
    normalized.includes("ready") ||
    normalized.includes("started") ||
    normalized.includes("listening") ||
    normalized.includes("success") ||
    normalized.includes("healthy")
  ) {
    return "success";
  }

  return "info";
}

function levelTone(level: NamespaceLogEntry["level"]) {
  switch (level) {
    case "error":
      return "#fca5a5";
    case "warn":
      return "#fcd34d";
    case "success":
      return "#6ee7b7";
    default:
      return "#e2e8f0";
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

function isRunningPod(pod: NamespacePodRecord) {
  return pod.phase?.toLowerCase() === "running";
}

function isProblemPod(pod: NamespacePodRecord) {
  const phase = pod.phase?.toLowerCase();
  return phase !== "running" && phase !== "succeeded";
}

function projectKindLabel(project: LiveProjectListItemRecord) {
  switch (project.kind) {
    case "database":
      return project.engine ? `${project.engine} database` : "Database";
    case "dbcluster":
      return project.engine ? `${project.engine} cluster` : "Database cluster";
    case "microservices":
      return "Microservices";
    default:
      return "Application";
  }
}

function formatProjectOptionLabel(option: ProjectLogOption) {
  const runningPods = option.pods.filter(isRunningPod).length;
  const podSummary =
    option.pods.length > 0
      ? `${runningPods}/${option.pods.length} pods`
      : "no runtime pods";
  return `${option.project.name} · ${projectKindLabel(option.project)} · ${podSummary}`;
}

function projectMatchesNamespace(
  project: LiveProjectListItemRecord,
  namespace: string | null,
) {
  if (!namespace || !project.namespace) {
    return true;
  }
  return project.namespace === namespace;
}

function matchProjectPods(
  project: LiveProjectListItemRecord,
  pods: NamespacePodRecord[],
  databaseDeployments: DatabaseDeploymentRecord[],
) {
  if (project.kind === "database") {
    const deploymentIds = new Set(project.databaseDeploymentIds);
    const projectDeployments = databaseDeployments.filter(
      (deployment) =>
        deploymentIds.has(deployment.id) ||
        deployment.projectName === project.name ||
        deployment.projectName === project.projectName,
    );

    // Strictly match the releaseName to prevent matching clone/other project pods or generic database/postgres terms
    const databaseCandidates = new Set(
      projectDeployments
        .flatMap((deployment) => [
          deployment.releaseName,
        ])
        .map(slugifyLogToken)
        .filter(Boolean),
    );

    // Fallback if no deployments found in state
    if (databaseCandidates.size === 0) {
      if (project.clusterReleaseName) databaseCandidates.add(slugifyLogToken(project.clusterReleaseName));
      else databaseCandidates.add(slugifyLogToken(project.name));
    }

    return pods.filter((pod) => {
      const podName = pod.name.toLowerCase();
      return Array.from(databaseCandidates).some(
        (candidate) =>
          podName === candidate ||
          podName.startsWith(`${candidate}-`) ||
          podName.includes(`-${candidate}-`),
      );
    });
  }

  const nameSlug = slugifyLogToken(project.name);
  const releaseNameSlug = slugifyLogToken(project.clusterReleaseName);
  const repoNameSlug = slugifyLogToken(project.repoFullName?.split("/").pop());
  const candidates = new Set(
    [
      releaseNameSlug,
      nameSlug,
      repoNameSlug,
    ].filter(Boolean),
  );

  return pods.filter((pod) => {
    const podName = pod.name.toLowerCase();
    return Array.from(candidates).some(
      (candidate) =>
        podName === candidate ||
        podName.startsWith(`${candidate}-`) ||
        podName.includes(`-${candidate}-`),
    );
  });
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

function ProjectPicker({
  options,
  selectedId,
  onSelect,
}: {
  options: ProjectLogOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = useMemo(
    () => options.find((opt) => opt.project.id === selectedId) || options[0],
    [options, selectedId],
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-3.5 py-1.5 rounded-lg border transition-all duration-200 group"
        style={{
          minHeight: 38,
          background: "var(--dashboard-panel)",
          borderColor: isOpen ? "var(--dashboard-accent)" : "var(--dashboard-border)",
          boxShadow: isOpen ? "0 0 0 3px color-mix(in srgb, var(--dashboard-accent) 10%, transparent)" : "none",
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="truncate font-medium text-[13px] text-(--dashboard-text)">
            {selectedOption?.project.name || "Select project"}
          </span>
          <span
            className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shrink-0"
            style={{
              background: "color-mix(in srgb, var(--dashboard-accent) 12%, transparent)",
              color: "var(--dashboard-accent)",
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 20%, transparent)",
            }}
          >
            {selectedOption ? projectKindLabel(selectedOption.project) : "N/A"}
          </span>
          <span className="truncate text-[11px] text-(--dashboard-muted) hidden sm:inline">
            {selectedOption ? formatProjectOptionLabel(selectedOption).split(" · ").pop() : ""}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
          style={{ color: "var(--dashboard-muted)" }}
        />
      </button>

      {isOpen && (
        <div
          className="absolute left-0 right-0 top-full mt-2 z-50 overflow-hidden rounded-2xl border border-(--dashboard-border) shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
          style={{ background: "var(--dashboard-panel)", backdropFilter: "blur(12px)" }}
        >
          <div className="max-h-72 overflow-y-auto p-1.5 custom-scrollbar">
            {options.map((option) => {
              const isActive = option.project.id === selectedId;
              return (
                <button
                  key={option.project.id}
                  type="button"
                  onClick={() => {
                    onSelect(option.project.id);
                    setIsOpen(false);
                  }}
                  className="flex flex-col w-full px-3 py-2.5 rounded-xl transition-all text-left hover:bg-white/5 active:scale-[0.98]"
                  style={{
                    background: isActive ? "color-mix(in srgb, var(--dashboard-accent) 8%, transparent)" : "transparent",
                  }}
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <span className={`truncate text-sm font-medium ${isActive ? "text-(--dashboard-accent)" : "text-(--dashboard-text)"}`}>
                      {option.project.name}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: option.pods.some(isRunningPod) ? "#45d0bd" : "var(--dashboard-muted)",
                        fontSize: 10,
                      }}
                    >
                      {option.pods.filter(isRunningPod).length}/{option.pods.length} active
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-(--dashboard-muted) font-medium">
                      {projectKindLabel(option.project)}
                    </span>
                    <div className="w-1 h-1 rounded-full bg-(--dashboard-border)" />
                    <span className="text-[10px] text-(--dashboard-muted)">
                      {option.project.namespace || "no namespace"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function LogsOverviewCards({
  loading,
  pods,
  projectOptions,
}: {
  loading: boolean;
  pods: NamespacePodRecord[];
  projectOptions?: ProjectLogOption[];
}) {
  const running = pods.filter(isRunningPod).length;
  const problems = pods.filter(isProblemPod).length;
  
  const databasePodNames = new Set<string>();
  if (projectOptions) {
    projectOptions.forEach((option) => {
      if (option.project.kind === "database" || option.project.kind === "dbcluster") {
        option.pods.forEach((p) => databasePodNames.add(p.name));
      }
    });
  }

  const database = pods.filter(p => 
    databasePodNames.has(p.name) ||
    p.name.includes('postgres') || 
    p.name.includes('mysql') || 
    p.name.includes('mongodb') || 
    p.name.includes('redis') || 
    p.name.includes('cassandra') || 
    p.name.includes('oracle') || 
    p.name.includes('sqlserver')
  ).length;

  return (
    <div
      className="grid gap-3"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))",
      }}
    >
      <WorkspaceMetricCard
        label="Pods"
        value={loading && pods.length === 0 ? "0" : pods.length}
        tone="var(--dashboard-text)"
        icon={Server}
        compact
      />
      <WorkspaceMetricCard
        label="Running"
        value={loading && pods.length === 0 ? "0" : running}
        tone="#45d0bd"
        icon={CheckCircle2}
        compact
      />
      <WorkspaceMetricCard
        label="Database"
        value={loading && pods.length === 0 ? "0" : database}
        tone="var(--dashboard-accent)"
        icon={Database}
        compact
      />
      <WorkspaceMetricCard
        label="Needs attention"
        value={loading && pods.length === 0 ? "0" : problems}
        tone={problems > 0 ? "#ff6b6b" : "var(--dashboard-muted)"}
        icon={CircleAlert}
        compact
      />
    </div>
  );
}

export function NamespaceLogsWorkspace({
  namespace,
}: {
  namespace: string | null;
}) {
  const { projects } = useProjects();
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
  const viewportRef = useRef<HTMLDivElement | null>(null);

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
    const hasDatabaseProjects = projects.some(
      (project) => project.kind === "database",
    );
    if (!hasDatabaseProjects) {
      return;
    }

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
  }, [projects]);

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
    const hasDatabaseProjects = projects.some((p) => p.kind === "database");
    if (!hasDatabaseProjects) return;

    let cancelled = false;
    async function reloadDeployments() {
      const result = await fetchDatabaseDeployments();
      if (!cancelled && result.ok && result.data) {
        setDatabaseDeployments(result.data);
      }
    }
    void reloadDeployments();
    return () => { cancelled = true; };
  }, [databaseDeployments.length, pods.length, podsLoading, projects]);

  useEffect(() => {
    if (!namespace) {
      return;
    }

    const resolvedNamespace = namespace;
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
  }, [namespace]);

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

  const projectOptions = useMemo<ProjectLogOption[]>(
    () =>
      projects
        .filter((project) => projectMatchesNamespace(project, namespace))
        .map((project) => ({
          project,
          pods: matchProjectPods(project, sortedPods, databaseDeployments),
        }))
        .sort((left, right) => left.project.name.localeCompare(right.project.name)),
    [databaseDeployments, namespace, projects, sortedPods],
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
        namespace || "",
        selectedProjectOption?.project.id || "none",
        streamPodNamesString,
      ].join("|"),
    [namespace, selectedProjectOption?.project.id, streamPodNamesString],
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
          sequenceRef.current += 1;
          return {
            id: `jenkins-${sequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            level: inferLogLevel(line),
            pod: "jenkins-pipeline",
            message: line,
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
    if (!namespace || !streaming || !streamPodNamesString) {
      return;
    }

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
            namespace as string,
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
          const message =
            typeof event.data === "string" ? event.data.trimEnd() : "";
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
                  pod: podName,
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
  }, [logKey, namespace, resetKey, streamPodNamesString, streaming]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) {
      return;
    }
    // Instant scroll to bottom on first load or when entries length is small, 
    // otherwise smooth scroll to follow.
    if (displayEntries.length > 0) {
      const isAtBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 100;
      if (isAtBottom || displayEntries.length < 10) {
        element.scrollTo({ 
          top: element.scrollHeight, 
          behavior: displayEntries.length < 5 ? "instant" : "smooth" 
        });
      }
    }
  }, [displayEntries.length]);

  return (
    <div className="grid gap-5">
      <LogsOverviewCards loading={podsLoading || !namespace} pods={pods} projectOptions={projectOptions} />

        <WorkspaceSurface className="grid gap-0 min-w-0" padding="0">
          <div 
            className="flex flex-col gap-3 p-3 border-b border-(--dashboard-border)"
            style={{ background: "rgba(0,0,0,0.2)" }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-2 px-2 py-1 bg-black/30 rounded-md border border-(--dashboard-border)">
                  <div className={`w-2 h-2 rounded-full ${shouldUseJenkinsLogs || streamPods.length > 0 ? 'bg-[#45d0bd] animate-pulse' : 'bg-red-400'}`} />
                  <span className="text-[10px] font-bold tracking-tight text-(--dashboard-muted) uppercase">
                    {shouldUseJenkinsLogs || streamPods.length > 0 ? 'Live Stream' : 'Offline'}
                  </span>
                </div>
                <div className="grid gap-0 min-w-0">
                  <span
                    className="truncate type-body-strong"
                    style={{ color: "var(--dashboard-text)", fontSize: 14 }}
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
                  className="inline-flex items-center justify-center hover:bg-white/10 transition-colors"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: borderRadius.md,
                    color: "var(--dashboard-muted)",
                  }}
                  title="Refresh pods and restart stream"
                >
                  <RotateCcw size={14} className={podsLoading ? "animate-spin" : ""} />
                </button>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-3 px-3 py-1 bg-black/20 rounded-lg border border-(--dashboard-border)/50 mr-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-(--dashboard-muted) uppercase font-bold">Health</span>
                    <span className={`text-xs font-bold ${shouldUseJenkinsLogs || streamPods.length > 0 ? 'text-[#45d0bd]' : 'text-red-400'}`}>
                      {shouldUseJenkinsLogs || streamPods.length > 0 ? '100%' : '0%'}
                    </span>
                  </div>
                  <div className="w-px h-3 bg-(--dashboard-border)/50" />
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-(--dashboard-muted) uppercase font-bold">Errors</span>
                    <span className={`text-xs font-bold ${filteredEntries.filter(e => e.level === 'error').length > 0 ? 'text-red-400' : 'text-(--dashboard-text)'}`}>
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
                        borderRadius: borderRadius.md,
                      }}
                      title="Filter Levels"
                    >
                      <Filter size={14} />
                    </button>
                    {filterMenuOpen && (
                      <div
                        className="absolute right-0 top-full mt-2 z-50 min-w-40 p-1.5 rounded-xl border border-(--dashboard-border) shadow-2xl"
                        style={{ background: "var(--dashboard-panel)", backdropFilter: "blur(16px)" }}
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
                            className="flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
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
                              <span className="text-[11px] capitalize text-(--dashboard-text)">{level}</span>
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
                        borderRadius: borderRadius.md,
                      }}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    {actionsMenuOpen && (
                      <div
                        className="absolute right-0 top-full mt-2 z-50 min-w-44 p-1.5 rounded-xl border border-(--dashboard-border) shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
                        style={{ background: "var(--dashboard-panel)", backdropFilter: "blur(16px)" }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setStreaming((current) => !current);
                            setActionsMenuOpen(false);
                          }}
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-[11px] text-(--dashboard-text)"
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
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-[11px] text-red-400"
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
                  style={{
                    width: "100%",
                    height: 36,
                    padding: "0 12px 0 32px",
                    borderRadius: borderRadius.md,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    outline: "none",
                    fontSize: 12,
                  }}
                />
              </div>
            </div>
          </div>

          <div 
            className="p-4 pt-0"
          >

          <div
            ref={viewportRef}
            className="grid gap-2"
            style={{
              height: 460,
              overflowY: "auto",
              overscrollBehavior: "contain",
              scrollbarGutter: "stable",
              padding: "10px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
              boxShadow:
                "inset 0 1px 0 color-mix(in srgb, #ffffff 6%, transparent)",
              alignContent: filteredEntries.length === 0 ? "stretch" : "start",
            }}
          >
            {filteredEntries.length === 0 ? (
              <div
                className="grid gap-2 place-items-center text-center"
                style={{
                  minHeight: "100%",
                  alignContent: "center",
                  padding: "18px",
                  color: "var(--dashboard-muted)",
                }}
              >
                <FileTerminal size={24} color="var(--dashboard-accent)" />
                <strong style={{ color: "var(--dashboard-text)" }}>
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

            {filteredEntries.map((entry) => {
              const color = levelTone(entry.level);
              return (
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
                  <span
                    className="shrink-0 truncate opacity-55"
                    style={{
                      color: "var(--dashboard-muted)",
                      width: 150,
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {entry.pod}
                  </span>
                  <span
                    className="shrink-0 font-bold"
                    style={{ color, width: 12, textAlign: "center" }}
                  >
                    {entry.level.charAt(0).toUpperCase()}
                  </span>
                  <span
                    className="min-w-0 flex-1 break-words"
                    style={{
                      color,
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {entry.message}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </WorkspaceSurface>
    </div>
  );
}

export type { NamespacePodRecord };
