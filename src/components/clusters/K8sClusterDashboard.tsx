"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useK8sSidebarStore } from "@/lib/k8sSidebarStore";
import { ACTIONS_BY_KIND, K8sRowActions, type K8sActionItem } from "./K8sRowActions";
import { K8sExecTerminal } from "./K8sExecTerminal";
import { K8sResourceCharts } from "./K8sResourceCharts";
import {
  Activity,
  AlertTriangle,
  Box,
  Check,
  Clock,
  Copy,
  Database,
  FileCode2,
  FolderTree,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Network,
  RefreshCcw,
  Search,
  Server,
  Shield,
  Terminal,
  UserCheck,
  X,
} from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { DashboardText } from "@/components/DashboardText";

type WorkloadStatusCount = {
  kind: string;
  total: number;
  healthy: number;
  pending: number;
  failed: number;
};

type K8sOverviewData = {
  connected: boolean;
  metricsServerAvailable: boolean;
  totalCpuUsageCores: number;
  totalCpuCapacityCores: number;
  totalMemoryUsageBytes: number;
  totalMemoryCapacityBytes: number;
  namespaces: string[];
  workloadStatuses: WorkloadStatusCount[];
  errorMessage?: string | null;
};

type K8sResourceItem = Record<string, unknown> & {
  name?: string;
  namespace?: string;
  creationTimestamp?: string;
  labels?: Record<string, string>;
  status?: string;
};

type K8sResourceResponse = {
  connected: boolean;
  kind: string;
  items: K8sResourceItem[];
  errorMessage?: string | null;
};

type K8sPodLogsResponse = {
  connected: boolean;
  namespace: string;
  podName: string;
  container: string;
  containers: string[];
  logs: string;
  errorMessage?: string | null;
};

type MetricPoint = {
  time: string;
  cpuCores: number;
  memoryMiB: number;
};

type NavSection = {
  title: string;
  items: { key: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
};

const CLUSTER_SCOPED_KINDS = new Set([
  "clusterrolebindings",
  "clusterroles",
  "crds",
  "ingressclasses",
  "namespaces",
  "nodes",
  "persistentvolumes",
  "storageclasses",
]);

const NAV_SECTIONS: NavSection[] = [
  {
    title: "Dashboard",
    items: [{ key: "overview", label: "Overview", icon: Activity }],
  },
  {
    title: "Workloads",
    items: [
      { key: "cronjobs", label: "Cron Jobs", icon: Clock },
      { key: "daemonsets", label: "Daemon Sets", icon: Layers },
      { key: "deployments", label: "Deployments", icon: Box },
      { key: "jobs", label: "Jobs", icon: Activity },
      { key: "pods", label: "Pods", icon: Box },
      { key: "replicasets", label: "Replica Sets", icon: Layers },
      { key: "replicationcontrollers", label: "Replication Controllers", icon: Layers },
      { key: "statefulsets", label: "Stateful Sets", icon: Database },
    ],
  },
  {
    title: "Service",
    items: [
      { key: "ingresses", label: "Ingresses", icon: Globe },
      { key: "ingressclasses", label: "Ingress Classes", icon: Globe },
      { key: "services", label: "Services", icon: Network },
    ],
  },
  {
    title: "Config and Storage",
    items: [
      { key: "configmaps", label: "Config Maps", icon: FileCode2 },
      { key: "persistentvolumeclaims", label: "Persistent Volume Claims", icon: HardDrive },
      { key: "secrets", label: "Secrets", icon: KeyRound },
      { key: "storageclasses", label: "Storage Classes", icon: Database },
    ],
  },
  {
    title: "Cluster",
    items: [
      { key: "clusterrolebindings", label: "Cluster Role Bindings", icon: Shield },
      { key: "clusterroles", label: "Cluster Roles", icon: Shield },
      { key: "events", label: "Events", icon: AlertTriangle },
      { key: "namespaces", label: "Namespaces", icon: FolderTree },
      { key: "networkpolicies", label: "Network Policies", icon: Shield },
      { key: "nodes", label: "Nodes", icon: Server },
      { key: "persistentvolumes", label: "Persistent Volumes", icon: HardDrive },
      { key: "rolebindings", label: "Role Bindings", icon: UserCheck },
      { key: "roles", label: "Roles", icon: Shield },
      { key: "serviceaccounts", label: "Service Accounts", icon: UserCheck },
    ],
  },
  {
    title: "Definitions",
    items: [{ key: "crds", label: "Custom Resource Definitions", icon: FileCode2 }],
  },
];

function formatAge(iso?: string): string {
  if (!iso) return "—";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.floor(diffHr / 24)}d`;
}

function formatMemory(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 Mi";
  const mib = bytes / (1024 * 1024);
  if (mib >= 1024) return `${(mib / 1024).toFixed(2)} Gi`;
  return `${mib.toFixed(1)} Mi`;
}

function StatusBadge({ status }: { status?: string }) {
  const { t } = useDashboardI18n();
  const s = (status || "Unknown").toLowerCase();
  const isGood = ["running", "ready", "active", "succeeded", "bound", "available", "established", "normal"].includes(s);
  const isBad = ["failed", "notready", "error", "crashloopbackoff", "warning"].includes(s);
  const cls = isGood
    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
    : isBad
    ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25"
    : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
      {t(status) || t("Unknown")}
    </span>
  );
}

function AreaMetricChart({
  title,
  unitLabel,
  points,
  valueSelector,
  strokeColor,
  fillColor,
  subtitle,
}: {
  title: string;
  unitLabel: string;
  points: MetricPoint[];
  valueSelector: (p: MetricPoint) => number;
  strokeColor: string;
  fillColor: string;
  subtitle: string;
}) {
  const { t } = useDashboardI18n();
  const width = 420;
  const height = 130;
  const padX = 8;
  const padY = 14;
  const values = points.map(valueSelector);
  const maxVal = Math.max(...values, 0.01) * 1.2;

  const coords = points.map((p, idx) => {
    const x = points.length <= 1 ? width - padX : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (valueSelector(p) / maxVal) * (height - padY * 2);
    return { x, y };
  });

  const linePath =
    coords.length > 0
      ? coords.map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")
      : `M${padX},${height - padY} L${width - padX},${height - padY}`;
  const areaPath =
    coords.length > 0
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${height - padY} L${coords[0].x.toFixed(1)},${height - padY} Z`
      : "";

  const latest = values.length > 0 ? values[values.length - 1] : 0;

  return (
    <div className="a8s-glass-subcard rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h4 className="text-xs font-semibold text-content">{t(title)}</h4>
          <p className="text-[11px] text-muted">{t(subtitle)}</p>
        </div>
        <span className="text-xs font-mono font-semibold text-content">
          {latest.toFixed(2)} {t(unitLabel)}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32 overflow-visible">
        <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="currentColor" className="text-line opacity-30" strokeDasharray="3 3" />
        <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="currentColor" className="text-line opacity-30" strokeDasharray="3 3" />
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="currentColor" className="text-line opacity-50" />
        {areaPath && <path d={areaPath} fill={fillColor} />}
        <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between text-[11px] font-mono text-muted mt-1">
        <span>{points[0]?.time || "—"}</span>
        <span>{points[Math.floor(points.length / 2)]?.time || ""}</span>
        <span>{points[points.length - 1]?.time || "—"}</span>
      </div>
    </div>
  );
}

function WorkloadDonut({ item }: { item: WorkloadStatusCount }) {
  const { t } = useDashboardI18n();
  const size = 84;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(item.total, 0);

  const healthyPct = total > 0 ? item.healthy / total : 1;
  const pendingPct = total > 0 ? item.pending / total : 0;
  const failedPct = total > 0 ? item.failed / total : 0;

  const healthyLen = healthyPct * circumference;
  const pendingLen = pendingPct * circumference;
  const failedLen = failedPct * circumference;

  return (
    <div className="flex flex-col items-center gap-2 p-2">
      <div className="relative flex items-center justify-center">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            className="text-line opacity-25"
            strokeWidth={strokeWidth}
          />
          {total > 0 ? (
            <>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke="#10b981"
                strokeWidth={strokeWidth}
                strokeDasharray={`${healthyLen} ${circumference}`}
                strokeDashoffset={0}
              />
              {pendingLen > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke="#065f46"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${pendingLen} ${circumference}`}
                  strokeDashoffset={-healthyLen}
                />
              )}
              {failedLen > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke="#e11d48"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${failedLen} ${circumference}`}
                  strokeDashoffset={-(healthyLen + pendingLen)}
                />
              )}
            </>
          ) : (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#10b981"
              strokeOpacity={0.35}
              strokeWidth={strokeWidth}
            />
          )}
        </svg>
        <span className="absolute text-xs font-semibold text-content">{item.total}</span>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-content">{item.kind}</p>
        <p className="text-[11px] text-muted">
          {item.healthy}/{item.total}{" "}{t("ready")}
        </p>
      </div>
    </div>
  );
}

export function K8sClusterDashboard({ clusterId }: { clusterId: string }) {
  const { t } = useDashboardI18n();
  const { activeKind } = useK8sSidebarStore();
  const [namespace, setNamespace] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  const [overview, setOverview] = useState<K8sOverviewData | null>(null);
  const [resources, setResources] = useState<K8sResourceItem[]>([]);
  const [cronJobsPreview, setCronJobsPreview] = useState<K8sResourceItem[]>([]);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<MetricPoint[]>([]);

  // Pod Logs Drawer State
  const [logTarget, setLogTarget] = useState<{ namespace: string; podName: string; containers: string[] } | null>(null);
  const [selectedContainer, setSelectedContainer] = useState<string>("");
  const [tailLines, setTailLines] = useState<number>(200);
  const [podLogs, setPodLogs] = useState<string>("");
  const [logsLoading, setLogsLoading] = useState<boolean>(false);
  const [copiedLogs, setCopiedLogs] = useState<boolean>(false);

  // Workload logs: pods belonging to the selected Deployment/ReplicaSet/...
  const [logPods, setLogPods] = useState<{ name: string; namespace: string; containers: string[] }[]>([]);

  // Exec terminal
  const [execTarget, setExecTarget] = useState<{ namespace: string; pod: string; containers: string[] } | null>(null);

  // Action result banner
  const [notice, setNotice] = useState<{ message: string; ok: boolean } | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const qs = namespace && namespace !== "ALL" ? `?namespace=${encodeURIComponent(namespace)}` : "";
      const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/k8s/overview${qs}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as K8sOverviewData;
      setOverview(data);
      if (data.connected) {
        const now = new Date();
        const label = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        setHistory((prev) => [
          ...prev.slice(-29),
          {
            time: label,
            cpuCores: Number(data.totalCpuUsageCores || 0),
            memoryMiB: Number(data.totalMemoryUsageBytes || 0) / (1024 * 1024),
          },
        ]);
      }
    } catch {
      // Ignore transient errors
    }
  }, [clusterId, namespace]);

  const loadResources = useCallback(
    async (kindToLoad: string) => {
      setLoading(true);
      setResourceError(null);
      try {
        const nsParam = namespace && namespace !== "ALL" ? `&namespace=${encodeURIComponent(namespace)}` : "";
        const res = await fetch(
          `/api/clusters/${encodeURIComponent(clusterId)}/k8s/resources?kind=${encodeURIComponent(kindToLoad)}${nsParam}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          setResourceError(`HTTP ${res.status} loading ${kindToLoad}`);
          return;
        }
        const data = (await res.json()) as K8sResourceResponse;
        if (kindToLoad === "cronjobs" && activeKind === "overview") {
          setCronJobsPreview(data.items || []);
        } else {
          setResources(data.items || []);
        }
        if (data.errorMessage) {
          setResourceError(data.errorMessage);
        }
      } catch (err) {
        setResourceError(err instanceof Error ? err.message : "Failed to load resources");
      } finally {
        setLoading(false);
      }
    },
    [clusterId, namespace, activeKind]
  );

  // Reset history when switching cluster or namespace
  useEffect(() => {
    setHistory([]);
    setResources([]);
    setCronJobsPreview([]);
    setStatusFilter("ALL");
  }, [clusterId, namespace]);

  useEffect(() => {
    setStatusFilter("ALL");
  }, [activeKind]);

  useEffect(() => {
    void loadOverview();
    if (activeKind === "overview") {
      void loadResources("cronjobs");
    } else {
      void loadResources(activeKind);
    }

    const timer = window.setInterval(() => {
      void loadOverview();
      if (activeKind !== "overview") {
        void loadResources(activeKind);
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [activeKind, loadOverview, loadResources]);

  const fetchLogs = useCallback(
    async (ns: string, podName: string, container?: string, lines = tailLines) => {
      setLogsLoading(true);
      try {
        const cParam = container ? `&container=${encodeURIComponent(container)}` : "";
        const res = await fetch(
          `/api/clusters/${encodeURIComponent(clusterId)}/k8s/pods/${encodeURIComponent(ns)}/${encodeURIComponent(
            podName
          )}/logs?tailLines=${lines}${cParam}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as K8sPodLogsResponse;
          setPodLogs(data.logs || data.errorMessage || "No log output.");
          if (data.container && !selectedContainer) {
            setSelectedContainer(data.container);
          }
        }
      } finally {
        setLogsLoading(false);
      }
    },
    [clusterId, tailLines, selectedContainer]
  );

  const openPodLogs = (ns: string, podName: string, containers: string[]) => {
    const firstContainer = containers[0] || "";
    setLogTarget({ namespace: ns, podName, containers });
    setSelectedContainer(firstContainer);
    setPodLogs("Loading logs...");
    void fetchLogs(ns, podName, firstContainer, tailLines);
  };

  const handleOpenLogs = async (kind: string, item: K8sActionItem) => {
    const ns = String(item.namespace || "default");
    const name = String(item.name || "");
    if (kind === "pods") {
      setLogPods([]);
      openPodLogs(ns, name, Array.isArray(item.containers) ? (item.containers as unknown[]).map(String) : []);
      return;
    }
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/k8s/workloads/${encodeURIComponent(kind)}/${encodeURIComponent(
          ns
        )}/${encodeURIComponent(name)}/pods`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as K8sResourceResponse;
      const pods = (data.items || []).map((p) => ({
        name: String(p.name || ""),
        namespace: String(p.namespace || ns),
        containers: Array.isArray(p.containers) ? (p.containers as unknown[]).map(String) : [],
      }));
      if (pods.length === 0) {
        setNotice({ message: data.errorMessage || `No pods found for ${name}.`, ok: false });
        return;
      }
      setLogPods(pods);
      openPodLogs(pods[0].namespace, pods[0].name, pods[0].containers);
    } catch (err) {
      setNotice({ message: err instanceof Error ? err.message : "Failed to load workload pods", ok: false });
    }
  };

  const handleActionDone = (message: string, ok: boolean) => {
    setNotice({ message, ok });
    void loadOverview();
    void loadResources(activeKind === "overview" ? "cronjobs" : activeKind);
    window.setTimeout(() => setNotice(null), 6000);
  };

  const availableStatuses = useMemo(() => {
    const list = activeKind === "overview" ? cronJobsPreview : resources;
    const set = new Set<string>();
    for (const item of list) {
      const s = String(item.status || "Active").trim();
      if (s) set.add(s);
    }
    return Array.from(set).sort();
  }, [activeKind, cronJobsPreview, resources]);

  const filteredItems = useMemo(() => {
    const list = activeKind === "overview" ? cronJobsPreview : resources;
    const q = search.trim().toLowerCase();
    return list.filter((item) => {
      if (statusFilter !== "ALL") {
        const s = String(item.status || "Active").trim();
        if (s !== statusFilter) return false;
      }
      if (!q) return true;
      return JSON.stringify(item).toLowerCase().includes(q);
    });
  }, [activeKind, cronJobsPreview, resources, search, statusFilter]);

  const activeLabel =
    NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.key === activeKind)?.label || "Overview";

  return (
    <div className="mt-6 space-y-4 border-t border-line/60 pt-5">
      {/* Top Bar: Title + Namespace Selector + Search + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-content flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            {t("Kubernetes Dashboard Explorer")}
          </h3>
          <p className="text-[11px] text-muted">
            {t("Works for all cluster types (Provisioned & Imported BYOK) via a8s-agent")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CLUSTER_SCOPED_KINDS.has(activeKind) && (
            <span className="rounded-full bg-slate-500/15 px-2.5 py-1 text-[11px] font-semibold text-muted">
              {t("Cluster-scoped (shows all)")}
            </span>
          )}
          <div className="min-w-[180px]">
            <SearchableSelect
              size="sm"
              value={namespace}
              onChange={(val) => setNamespace(val)}
              searchPlaceholder={t("Select namespace...")}
              aria-label={t("Filter by namespace")}
              options={[
                { value: "ALL", label: "All Namespaces" },
                ...(overview?.namespaces || []).map((ns) => ({ value: ns, label: ns })),
              ]}
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger size="sm" aria-label={t("Filter by status")} className="min-w-[135px]">
              <SelectValue placeholder={t("All Statuses")} />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="ALL">{t("All Statuses")}</SelectItem>
              {availableStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative">
            <Search className="pointer-events-none h-3.5 w-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search resources...")}
              className="h-9 w-52 rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={t("Clear resource search")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              void loadOverview();
              void loadResources(activeKind === "overview" ? "cronjobs" : activeKind);
            }}
            className="a8s-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-content hover:opacity-90"
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {t("Refresh")}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium ${
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span>{t(notice.message)}</span>
          <button type="button" onClick={() => setNotice(null)} className="ml-3 text-muted hover:text-content">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Full-Width Content (Sidebar is handled by AdminSidebar) */}
      <div className="space-y-4 min-w-0">
          {activeKind === "overview" && (
            <>
              {/* CPU & Memory Area Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <AreaMetricChart
                  title={t("CPU Usage")}
                  unitLabel="cores"
                  points={history}
                  valueSelector={(p) => p.cpuCores}
                  strokeColor="#10b981"
                  fillColor="rgba(16, 185, 129, 0.18)"
                  subtitle={
                    overview
                      ? t("Capacity: {0} cores{1}", [overview.totalCpuCapacityCores.toFixed(1), overview.metricsServerAvailable ? "" : " (Metrics Server missing)"])
                      : t("Loading...")
                  }
                />
                <AreaMetricChart
                  title={t("Memory Usage")}
                  unitLabel="MiB"
                  points={history}
                  valueSelector={(p) => p.memoryMiB}
                  strokeColor="#3b82f6"
                  fillColor="rgba(59, 130, 246, 0.18)"
                  subtitle={
                    overview
                      ? t("Capacity: {0}{1}", [formatMemory(overview.totalMemoryCapacityBytes), overview.metricsServerAvailable ? "" : " (Metrics Server missing)"])
                      : t("Loading...")
                  }
                />
              </div>

              {/* Workload Status Donut Charts */}
              <div className="a8s-glass-subcard rounded-xl p-4">
                <h4 className="text-xs font-semibold text-content mb-3">{t("Workload Status")}</h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(overview?.workloadStatuses || []).map((ws) => (
                    <WorkloadDonut key={ws.kind} item={ws} />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Real-time Shadcn Resource Charts for Active Workload / Object Kind */}
          {activeKind !== "overview" && filteredItems.length > 0 && (
            <K8sResourceCharts
              kind={activeKind}
              label={activeLabel}
              items={filteredItems}
            />
          )}

          {/* Resource Table Card */}
          <div className="a8s-table-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-content">
                {activeKind === "overview" ? "Cron Jobs" : t(activeLabel)}{" "}
                <span className="text-muted font-normal">({filteredItems.length})</span>
              </h4>
              {resourceError && <span className="text-[11px] text-amber-700 dark:text-amber-300">{t(resourceError)}</span>}
            </div>

            <div className="max-h-[62vh] overflow-auto pr-1 [scrollbar-width:thin]">
              <table className="a8s-table">
                <thead className="sticky top-0 z-10 bg-[var(--app-surface)]/95">
                  <tr>
                    <th>{t("Name")}</th>
                    {!CLUSTER_SCOPED_KINDS.has(activeKind) && <th>Namespace</th>}
                    {renderExtraHeaders(activeKind === "overview" ? "cronjobs" : activeKind)}
                    <th>{t("Status")}</th>
                    <th>{t("Age")}</th>
                    {(ACTIONS_BY_KIND[activeKind === "overview" ? "cronjobs" : activeKind] ?? ["edit"]).length > 0 && (
                      <th className="text-right">{t("Actions")}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-muted">
                        {loading ? t("Loading...") : t("No resources found.")}
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item, idx) => {
                      const effectiveKind = activeKind === "overview" ? "cronjobs" : activeKind;
                      const key = `${item.namespace || "cluster"}-${item.name || idx}`;
                      return (
                        <tr key={key}>
                          <td className="font-medium text-content max-w-[220px] truncate" title={String(item.name || "")}>
                            {String(item.name || "—")}
                          </td>
                          {!CLUSTER_SCOPED_KINDS.has(activeKind) && (
                            <td className="text-soft">{String(item.namespace || "—")}</td>
                          )}
                          {renderExtraCells(effectiveKind, item)}
                          <td>
                            <StatusBadge status={String(item.status || "Active")} />
                          </td>
                          <td className="font-mono tabular-nums text-muted">
                            {formatAge(String(item.creationTimestamp || ""))}
                          </td>
                          {(ACTIONS_BY_KIND[effectiveKind] ?? ["edit"]).length > 0 && (
                            <td className="text-right whitespace-nowrap">
                              <K8sRowActions
                                clusterId={clusterId}
                                kind={effectiveKind}
                                item={item}
                                onLogs={(kind, row) => void handleOpenLogs(kind, row)}
                                onExec={(row) =>
                                  setExecTarget({
                                    namespace: String(row.namespace || "default"),
                                    pod: String(row.name || ""),
                                    containers: Array.isArray(row.containers) ? (row.containers as unknown[]).map(String) : [],
                                  })
                                }
                                onDone={handleActionDone}
                              />
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      {execTarget && (
        <K8sExecTerminal
          key={`${execTarget.namespace}/${execTarget.pod}`}
          clusterId={clusterId}
          namespace={execTarget.namespace}
          pod={execTarget.pod}
          containers={execTarget.containers}
          onClose={() => setExecTarget(null)}
        />
      )}

      {/* Pod Logs Modal / Drawer */}
      {logTarget && (
        <ViewportPortal>
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLogTarget(null);
            }}
          >
            <div className="relative overflow-hidden w-full max-w-4xl rounded-2xl a8s-glass-panel p-6">
              <FormGridBackdrop />
              <div className="relative z-10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-content flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-primary" />
                      {t("Pod Logs:")}{" "}{logTarget.namespace}/{logTarget.podName}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {logPods.length > 1 && (
                      <div className="min-w-[170px]">
                        <SearchableSelect
                          size="sm"
                          value={logTarget.podName}
                          onChange={(val) => {
                            const pod = logPods.find((p) => p.name === val);
                            if (pod) openPodLogs(pod.namespace, pod.name, pod.containers);
                          }}
                          searchPlaceholder={t("Select pod...")}
                          options={logPods.map((p) => ({ value: p.name, label: p.name }))}
                        />
                      </div>
                    )}
                    {logTarget.containers.length > 0 && (
                      <div className="min-w-[140px]">
                        <SearchableSelect
                          size="sm"
                          searchable={logTarget.containers.length > 5}
                          value={selectedContainer}
                          onChange={(next) => {
                            setSelectedContainer(next);
                            void fetchLogs(logTarget.namespace, logTarget.podName, next, tailLines);
                          }}
                          options={logTarget.containers.map((c) => ({ value: c, label: c }))}
                        />
                      </div>
                    )}
                    <div className="min-w-[115px]">
                      <SearchableSelect
                        size="sm"
                        searchable={false}
                        value={String(tailLines)}
                        onChange={(val) => {
                          const next = Number(val);
                          setTailLines(next);
                          void fetchLogs(logTarget.namespace, logTarget.podName, selectedContainer, next);
                        }}
                        options={[
                          { value: "100", label: "100 lines" },
                          { value: "200", label: "200 lines" },
                          { value: "500", label: "500 lines" },
                        ]}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchLogs(logTarget.namespace, logTarget.podName, selectedContainer, tailLines)}
                      className="a8s-glass-pill rounded-full px-2.5 py-1 text-xs font-semibold text-content inline-flex items-center gap-1"
                    >
                      <RefreshCcw className={`h-3 w-3 ${logsLoading ? "animate-spin" : ""}`} />
                      {t("Refresh")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(podLogs);
                        setCopiedLogs(true);
                        setTimeout(() => setCopiedLogs(false), 1500);
                      }}
                      className="a8s-glass-pill rounded-full px-2.5 py-1 text-xs font-semibold text-content inline-flex items-center gap-1"
                    >
                      {copiedLogs ? <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-300" /> : <Copy className="h-3 w-3" />}
                      {copiedLogs ? t("Copied") : t("Copy")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLogTarget(null)}
                      className="rounded-full p-1 text-muted hover:text-content"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <pre className="max-h-[60vh] overflow-auto rounded-xl bg-slate-950 p-4 text-[11px] font-mono text-slate-200 whitespace-pre-wrap break-all">
                  {podLogs || "No log output."}
                </pre>
              </div>
            </div>
          </div>
        </ViewportPortal>
      )}
    </div>
  );
}

function renderExtraHeaders(kind: string) {
  switch (kind) {
    case "pods":
      return (
        <>
          <th className="py-2 pr-3">Node</th>
          <th className="py-2 pr-3">Restarts</th>
          <th className="py-2 pr-3">CPU</th>
          <th className="py-2 pr-3">Memory</th>
        </>
      );
    case "cronjobs":
      return (
        <>
          <th className="py-2 pr-3">Labels</th>
          <th className="py-2 pr-3"><DashboardText text="Schedule" /></th>
          <th className="py-2 pr-3"><DashboardText text="Suspend" /></th>
          <th className="py-2 pr-3"><DashboardText text="Active" /></th>
          <th className="py-2 pr-3"><DashboardText text="Last Schedule" /></th>
        </>
      );
    case "deployments":
    case "statefulsets":
    case "replicasets":
    case "replicationcontrollers":
    case "daemonsets":
      return <th className="py-2 pr-3"><DashboardText text="Ready" /></th>;
    case "jobs":
      return <th className="py-2 pr-3">Completions</th>;
    case "services":
      return (
        <>
          <th className="py-2 pr-3"><DashboardText text="Type" /></th>
          <th className="py-2 pr-3">Cluster IP</th>
          <th className="py-2 pr-3">Ports</th>
        </>
      );
    case "ingresses":
      return (
        <>
          <th className="py-2 pr-3">Class</th>
          <th className="py-2 pr-3">Hosts</th>
        </>
      );
    case "ingressclasses":
      return (
        <>
          <th className="py-2 pr-3">Controller</th>
          <th className="py-2 pr-3"><DashboardText text="Default" /></th>
        </>
      );
    case "clusterroles":
    case "roles":
      return <th className="py-2 pr-3">Rules</th>;
    case "clusterrolebindings":
    case "rolebindings":
      return (
        <>
          <th className="py-2 pr-3">Role Ref</th>
          <th className="py-2 pr-3">Subjects</th>
        </>
      );
    case "networkpolicies":
      return (
        <>
          <th className="py-2 pr-3">Policy Types</th>
          <th className="py-2 pr-3">Pod Selector</th>
        </>
      );
    case "persistentvolumeclaims":
    case "persistentvolumes":
      return (
        <>
          <th className="py-2 pr-3">Storage Class</th>
          <th className="py-2 pr-3"><DashboardText text="Capacity" /></th>
        </>
      );
    case "storageclasses":
      return (
        <>
          <th className="py-2 pr-3">Provisioner</th>
          <th className="py-2 pr-3">Reclaim Policy</th>
        </>
      );
    case "configmaps":
    case "secrets":
      return (
        <>
          <th className="py-2 pr-3"><DashboardText text="Type" /></th>
          <th className="py-2 pr-3">Keys</th>
        </>
      );
    case "crds":
      return (
        <>
          <th className="py-2 pr-3"><DashboardText text="Group" /></th>
          <th className="py-2 pr-3"><DashboardText text="Scope" /></th>
        </>
      );
    case "events":
      return (
        <>
          <th className="py-2 pr-3"><DashboardText text="Reason" /></th>
          <th className="py-2 pr-3">Object</th>
          <th className="py-2 pr-3"><DashboardText text="Message" /></th>
        </>
      );
    default:
      return null;
  }
}

function renderExtraCells(kind: string, item: K8sResourceItem) {
  switch (kind) {
    case "pods": {
      const cpuCores = Number(item.cpuUsageCores || 0);
      const memBytes = Number(item.memoryUsageBytes || 0);
      return (
        <>
          <td className="py-2.5 pr-3 text-soft">{String(item.nodeName || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.restarts ?? 0)}</td>
          <td className="py-2.5 pr-3 font-mono text-emerald-700 dark:text-emerald-300">
            {cpuCores > 0 ? `${Math.round(cpuCores * 1000)}m` : "0m"}
          </td>
          <td className="py-2.5 pr-3 font-mono text-sky-700 dark:text-sky-300">{formatMemory(memBytes)}</td>
        </>
      );
    }
    case "cronjobs": {
      const labels = (item.labels || {}) as Record<string, string>;
      const entries = Object.entries(labels).slice(0, 2);
      return (
        <>
          <td className="py-2.5 pr-3">
            <div className="flex flex-wrap gap-1">
              {entries.length === 0 ? (
                <span className="text-muted">—</span>
              ) : (
                entries.map(([k, v]) => (
                  <span key={k} className="rounded-full bg-[var(--glass-tray-bg)] px-1.5 py-0.5 text-[11px] font-mono text-soft">
                    {k}: {v}
                  </span>
                ))
              )}
            </div>
          </td>
          <td className="py-2.5 pr-3 font-mono text-content">{String(item.schedule || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.suspend ?? false)}</td>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.active ?? 0)}</td>
          <td className="py-2.5 pr-3 font-mono text-muted">
            {item.lastScheduleTime ? formatAge(String(item.lastScheduleTime)) + " ago" : "—"}
          </td>
        </>
      );
    }
    case "deployments":
    case "statefulsets":
    case "replicasets":
    case "replicationcontrollers":
    case "daemonsets":
      return <td className="py-2.5 pr-3 font-mono text-content">{String(item.ready || "0/0")}</td>;
    case "jobs":
      return <td className="py-2.5 pr-3 font-mono text-content">{String(item.completions || "0/1")}</td>;
    case "services":
      return (
        <>
          <td className="py-2.5 pr-3 text-soft">{String(item.type || "ClusterIP")}</td>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.clusterIP || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-muted max-w-[180px] truncate">{String(item.ports || "—")}</td>
        </>
      );
    case "ingresses":
      return (
        <>
          <td className="py-2.5 pr-3 text-soft">{String(item.className || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-content">{String(item.hosts || "*")}</td>
        </>
      );
    case "ingressclasses":
      return (
        <>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.controller || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-content">{String(item.isDefault || "No")}</td>
        </>
      );
    case "clusterroles":
    case "roles":
      return <td className="py-2.5 pr-3 font-mono text-soft">{String(item.rulesCount ?? 0)}</td>;
    case "clusterrolebindings":
    case "rolebindings":
      return (
        <>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.roleRef || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-content">{String(item.subjectsCount ?? 0)}</td>
        </>
      );
    case "networkpolicies":
      return (
        <>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.policyTypes || "Ingress")}</td>
          <td className="py-2.5 pr-3 font-mono text-muted max-w-[200px] truncate">{String(item.podSelector || "All Pods")}</td>
        </>
      );
    case "persistentvolumeclaims":
    case "persistentvolumes":
      return (
        <>
          <td className="py-2.5 pr-3 text-soft">{String(item.storageClass || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-content">{String(item.capacity || "—")}</td>
        </>
      );
    case "storageclasses":
      return (
        <>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.provisioner || "—")}</td>
          <td className="py-2.5 pr-3 text-soft">{String(item.reclaimPolicy || "Delete")}</td>
        </>
      );
    case "configmaps":
    case "secrets":
      return (
        <>
          <td className="py-2.5 pr-3 text-soft">{String(item.type || "Opaque")}</td>
          <td className="py-2.5 pr-3 font-mono text-muted">{String(item.keyCount ?? 0)}{" "}<DashboardText text="keys (masked)" /></td>
        </>
      );
    case "crds":
      return (
        <>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.group || "—")}</td>
          <td className="py-2.5 pr-3 text-soft">{String(item.scope || "Namespaced")}</td>
        </>
      );
    case "events":
      return (
        <>
          <td className="py-2.5 pr-3 font-semibold text-content">{String(item.reason || "—")}</td>
          <td className="py-2.5 pr-3 font-mono text-soft">{String(item.involvedObject || "—")}</td>
          <td className="py-2.5 pr-3 text-muted max-w-[260px] truncate" title={String(item.message || "")}>
            {String(item.message || "—")}
          </td>
        </>
      );
    default:
      return null;
  }
}
