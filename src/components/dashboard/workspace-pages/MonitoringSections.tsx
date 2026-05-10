"use client";

import Link from "next/link";
import {
  Activity,
  Boxes,
  Database,
  ExternalLink,
  HardDrive,
  MemoryStick,
  Network,
  RotateCcw,
  Server,
  ShieldCheck,
} from "lucide-react";
import { borderRadius } from "@/styles/border";
import type {
  MonitoringMetricPoint,
  MonitoringNamespaceMetrics,
  MonitoringOverviewRecord,
  MonitoringProjectMetrics,
} from "@/types/monitoring";
import {
  WorkspaceMetricCard,
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

type CurrentVizKind = "capacity" | "health" | "severity" | "radial" | "throughput";

function safeNumber(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function compactNumber(value: number | null | undefined, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits,
  }).format(safeNumber(value));
}

function formatCpu(value: number | null | undefined) {
  const cpu = safeNumber(value);
  if (cpu < 1) {
    return `${Math.round(cpu * 1000)}m`;
  }
  return `${cpu.toFixed(cpu >= 10 ? 0 : 2)} cores`;
}

function formatBytes(value: number | null | undefined) {
  const bytes = safeNumber(value);
  if (bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function namespaceSeries(
  overview: MonitoringOverviewRecord | null,
  key: string,
) {
  return overview?.namespaceSeries?.find((series) => series.key === key)?.points ?? [];
}

function graphPath(points: MonitoringMetricPoint[], width: number, height: number) {
  if (points.length === 0) {
    return {
      line: `M 0 ${height - 8} L ${width} ${height - 8}`,
      area: `M 0 ${height - 8} L ${width} ${height - 8} L ${width} ${height} L 0 ${height} Z`,
    };
  }

  const values = points.map((point) => safeNumber(point.value));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 0.000001);
  const coordinates = values.map((value, index) => {
    const x = points.length === 1 ? width : (index / (points.length - 1)) * width;
    const normalized = (value - min) / range;
    const y = height - 8 - normalized * (height - 16);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  const line = `M ${coordinates.join(" L ")}`;
  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];
  const areaLine = coordinates.length > 1 ? coordinates.slice(1).join(" L ") : first;
  return {
    line,
    area: `M ${first} L ${areaLine} L ${last.split(" ")[0]} ${height} L 0 ${height} Z`,
  };
}

function hasRangeSeries(points: MonitoringMetricPoint[]) {
  if (points.length < 2) {
    return false;
  }
  return true;
}

function grafanaDashboardUid(namespace: string | null | undefined) {
  let sanitized = (namespace || "workspace").toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
  if (sanitized.length > 30) {
    sanitized = sanitized.slice(0, 30).replaceAll(/-+$/g, "");
  }
  return `ws-${sanitized || "workspace"}-overview`;
}

function grafanaNamespaceDashboardUrl(namespace: string | null | undefined) {
  const baseUrl = (process.env.NEXT_PUBLIC_GRAFANA_BASE_URL || "https://grafana.autonomous-istad.com").replace(/\/+$/g, "");
  const uid = grafanaDashboardUid(namespace);
  const params = new URLSearchParams({
    "var-namespace": namespace || "",
    from: "now-6h",
    to: "now",
  });
  return `${baseUrl}/d/${uid}/workspace-overview?${params.toString()}`;
}

function statusTone(project: MonitoringProjectMetrics) {
  if (project.failedPods > 0 || project.pendingPods > 0) {
    return {
      text: "#dc4b24",
      background: "rgba(220, 75, 36, 0.08)",
      border: "rgba(220, 75, 36, 0.2)",
      label: "Needs attention",
    };
  }

  if (project.totalPods > 0 && project.runningPods >= project.totalPods) {
    return {
      text: "#3d9e58",
      background: "rgba(61, 158, 88, 0.08)",
      border: "rgba(61, 158, 88, 0.2)",
      label: "Healthy",
    };
  }

  return {
    text: "var(--dashboard-accent)",
    background: "var(--dashboard-accent-soft)",
    border: "color-mix(in srgb, var(--dashboard-accent) 24%, transparent)",
    label: project.totalPods > 0 ? "Starting" : "No pods",
  };
}

function MetricLine({
  label,
  value,
  tone = "var(--dashboard-text)",
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="type-caption" style={{ color: "var(--dashboard-muted)" }}>
        {label}
      </span>
      <span className="type-body-sm" style={{ color: tone, fontWeight: 600 }}>
        {value}
      </span>
    </div>
  );
}

function PodBar({ project }: { project: MonitoringProjectMetrics }) {
  const total = Math.max(project.totalPods, 1);
  const running = Math.min(Math.max(project.runningPods, 0), total);
  const pending = Math.min(Math.max(project.pendingPods, 0), total - running);
  const failed = Math.min(Math.max(project.failedPods, 0), total - running - pending);
  const runningWidth = `${(running / total) * 100}%`;
  const pendingWidth = `${(pending / total) * 100}%`;
  const failedWidth = `${(failed / total) * 100}%`;

  return (
    <div
      className="flex overflow-hidden"
      style={{
        height: 8,
        borderRadius: borderRadius.md,
        background: "var(--dashboard-panel-soft)",
      }}
      aria-label={`${project.runningPods} running pods out of ${project.totalPods}`}
    >
      <span style={{ width: runningWidth, background: "#3d9e58" }} />
      <span style={{ width: pendingWidth, background: "var(--dashboard-accent)" }} />
      <span style={{ width: failedWidth, background: "#dc4b24" }} />
    </div>
  );
}

function CurrentValueViz({
  kind,
  percent,
  tone,
  height,
}: {
  kind: CurrentVizKind;
  percent: number;
  tone: string;
  height: number;
}) {
  if (kind === "radial") {
    const radius = 24;
    const circumference = 2 * Math.PI * radius;
    const dash = (percent / 100) * circumference;

    return (
      <div className="grid place-items-center" style={{ minHeight: height }}>
        <svg viewBox="0 0 74 74" style={{ width: Math.min(height + 4, 82), height: Math.min(height + 4, 82) }}>
          <circle cx="37" cy="37" r={radius} fill="none" stroke="var(--dashboard-border)" strokeWidth="7" opacity="0.75" />
          <circle
            cx="37"
            cy="37"
            r={radius}
            fill="none"
            stroke={tone}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            transform="rotate(-90 37 37)"
          />
          <text x="37" y="42" textAnchor="middle" fill={tone} style={{ fontSize: 14, fontWeight: 800 }}>
            {Math.round(percent)}%
          </text>
        </svg>
      </div>
    );
  }

  if (kind === "health") {
    return (
      <div className="grid gap-2.5" style={{ minHeight: height, alignContent: "center" }}>
        <div className="flex gap-1">
          {Array.from({ length: 8 }, (_, index) => {
            const active = (index + 1) * 10 <= percent;
            return (
              <span
                key={index}
                style={{
                  flex: 1,
                  height: 7,
                  borderRadius: borderRadius.pill,
                  background: active ? tone : "color-mix(in srgb, var(--dashboard-border) 75%, transparent)",
                  opacity: active ? 1 : 0.5,
                }}
              />
            );
          })}
        </div>
        <div style={{ height: 3, borderRadius: borderRadius.pill, background: "var(--dashboard-border)", overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", width: `${percent}%`, background: tone }} />
        </div>
      </div>
    );
  }

  if (kind === "severity") {
    return (
      <div className="grid gap-3" style={{ minHeight: height, alignContent: "center" }}>
        <div style={{ height: 8, borderRadius: borderRadius.pill, background: "var(--dashboard-border)", overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", width: `${percent}%`, background: tone }} />
        </div>
        <div className="flex gap-1">
          {[20, 40, 60, 80].map((level) => (
            <span
              key={level}
              style={{
                flex: 1,
                height: 2,
                borderRadius: borderRadius.pill,
                background: percent >= level ? tone : "var(--dashboard-border)",
                opacity: percent >= level ? 0.8 : 0.5,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "throughput") {
    return (
      <div className="grid gap-2.5" style={{ minHeight: height, alignContent: "center" }}>
        <div style={{ height: 9, borderRadius: borderRadius.pill, background: "var(--dashboard-border)", overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", width: `${percent}%`, background: tone }} />
        </div>
        <div className="flex justify-between">
          {[0, 25, 50, 75, 100].map((tick) => (
            <span key={tick} style={{ width: 1, height: 7, background: "var(--dashboard-border)", opacity: tick <= percent ? 0.9 : 0.45 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-2.5" style={{ minHeight: height, alignContent: "center" }}>
      <div style={{ height: 8, borderRadius: borderRadius.pill, background: "var(--dashboard-border)", overflow: "hidden" }}>
        <span style={{ display: "block", height: "100%", width: `${percent}%`, background: tone }} />
      </div>
      <div className="flex items-center justify-between" style={{ color: "var(--dashboard-muted)", fontSize: 10 }}>
        <span>0</span>
        <span>{Math.round(percent)}%</span>
        <span>max</span>
      </div>
    </div>
  );
}

function ProjectCurrentPanel({
  label,
  value,
  tone,
  rawValue,
  maxValue,
  kind = "capacity",
}: {
  label: string;
  value: string;
  tone: string;
  rawValue: number;
  maxValue: number;
  kind?: CurrentVizKind;
}) {
  const percent = Math.min(Math.max((safeNumber(rawValue) / Math.max(maxValue, 0.000001)) * 100, 0), 100);

  return (
    <div
      className="grid gap-2"
      style={{
        padding: "12px",
        borderRadius: borderRadius.md,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="type-caption" style={{ color: "var(--dashboard-muted)", fontWeight: 800 }}>
          {label}
        </span>
        <strong className="type-body-strong" style={{ color: tone, fontSize: 18, lineHeight: 1 }}>
          {value}
        </strong>
      </div>
      <CurrentValueViz kind={kind} percent={percent} tone={tone} height={54} />
    </div>
  );
}

export function MonitoringOverviewCards({
  overview,
  loading,
  detailsLoading = false,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  detailsLoading?: boolean;
}) {
  const metrics = overview?.namespaceMetrics;
  const projectCount = overview?.projects.length ?? 0;
  const totalPods = safeNumber(metrics?.totalPods);
  const runningPods = safeNumber(metrics?.runningPods);
  const restartCount = safeNumber(metrics?.restartsLastHour);
  const healthLabel = totalPods <= 0
    ? "No workloads"
    : runningPods >= totalPods
      ? "Healthy"
      : "Attention";

  return (
    <div
      className="grid gap-4"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
      }}
    >
      <WorkspaceMetricCard
        label="Health"
        value={loading ? "..." : healthLabel}
        tone={healthLabel === "Attention" ? "#dc4b24" : "#3d9e58"}
        icon={Server}
        compact
      />
      <WorkspaceMetricCard
        label="Projects"
        value={loading || detailsLoading ? "..." : projectCount}
        tone="var(--dashboard-text)"
        icon={Boxes}
        compact
      />
      <WorkspaceMetricCard
        label="Workloads"
        value={loading ? "..." : `${compactNumber(runningPods)} / ${compactNumber(totalPods)}`}
        tone="var(--dashboard-accent)"
        icon={ShieldCheck}
        compact
      />
      <WorkspaceMetricCard
        label="Restarts"
        value={loading || detailsLoading ? "..." : compactNumber(restartCount, 1)}
        tone={restartCount > 0 ? "#dc4b24" : "#3d9e58"}
        icon={RotateCcw}
        compact
      />
    </div>
  );
}

export function MonitoringClusterList({
  overview,
  loading,
  error,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  error: string | null;
}) {
  const updatedLabel = overview?.generatedAt
    ? `Updated ${new Date(overview.generatedAt).toLocaleTimeString()}`
    : "No metrics yet";

  return (
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-1">
          <span className="type-body-strong" style={{ color: "var(--dashboard-text)", fontSize: 18 }}>
            Multi-cluster health
          </span>
          <span className="type-body-sm" style={{ color: "var(--dashboard-muted)" }}>
            Namespace: {overview?.namespace ?? "loading"}
          </span>
        </div>
        <span className="type-body-sm" style={{ color: error ? "#dc4b24" : "var(--dashboard-muted)" }}>
          {error || (loading ? "Refreshing..." : updatedLabel)}
        </span>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))" }}>
        {(overview?.clusters ?? []).map((cluster) => (
          <div
            key={cluster.cluster}
            className="grid gap-3"
            style={{
              padding: "14px 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <div className="flex items-center gap-2">
              <Activity size={16} style={{ color: "var(--dashboard-accent)" }} />
              <span className="type-body-strong" style={{ color: "var(--dashboard-text)" }}>
                {cluster.cluster}
              </span>
            </div>
            <MetricLine label="Targets up" value={compactNumber(cluster.upTargets)} />
            <MetricLine label="Nodes" value={compactNumber(cluster.nodes)} />
          </div>
        ))}
        {!loading && !error && (overview?.clusters.length ?? 0) === 0 ? (
          <div className="type-body-sm" style={{ color: "var(--dashboard-muted)" }}>
            No cluster metrics returned yet.
          </div>
        ) : null}
      </div>
    </WorkspaceSurface>
  );
}

export function MonitoringNamespaceSummary({
  overview,
  loading,
  detailsLoading = false,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  detailsLoading?: boolean;
}) {
  const metrics: MonitoringNamespaceMetrics | null = overview?.namespaceMetrics ?? null;
  const dashboardUrl = grafanaNamespaceDashboardUrl(overview?.namespace);

  return (
    <WorkspaceSurface className="grid gap-4" padding="14px">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <span className="type-body-strong" style={{ color: "var(--dashboard-text)", fontSize: 15 }}>
            Namespace metrics
          </span>
          <span className="type-body-sm" style={{ color: "var(--dashboard-muted)" }}>
            Live workload, resource, restart, and network signals.
          </span>
        </div>
        <a
          href={dashboardUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 no-underline"
          style={{
            minHeight: 34,
            padding: "0 12px",
            borderRadius: borderRadius.md,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
            color: "var(--dashboard-muted-strong)",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Open Grafana
          <ExternalLink size={14} />
        </a>
      </div>

      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
        }}
      >
        <div className="col-span-12 md:col-span-4">
          <MetricGraphPanel icon={Database} label="Total pods" value={loading ? "..." : compactNumber(metrics?.totalPods)} points={namespaceSeries(overview, "totalPods")} currentValue={safeNumber(metrics?.totalPods)} maxValue={Math.max(safeNumber(metrics?.totalPods), 1)} tone="#5794f2" vizKind="capacity" />
        </div>
        <div className="col-span-12 md:col-span-4">
          <MetricGraphPanel icon={ShieldCheck} label="Running pods" value={loading ? "..." : compactNumber(metrics?.runningPods)} points={namespaceSeries(overview, "runningPods")} currentValue={safeNumber(metrics?.runningPods)} maxValue={Math.max(safeNumber(metrics?.totalPods), safeNumber(metrics?.runningPods), 1)} tone="#73bf69" vizKind="health" />
        </div>
        <div className="col-span-12 md:col-span-4">
          <MetricGraphPanel icon={RotateCcw} label="Restarts 1h" value={loading || detailsLoading ? "..." : compactNumber(metrics?.restartsLastHour, 1)} points={namespaceSeries(overview, "restartsLastHour")} currentValue={safeNumber(metrics?.restartsLastHour)} maxValue={Math.max(safeNumber(metrics?.restartsLastHour) * 1.25, 50)} tone={safeNumber(metrics?.restartsLastHour) > 0 ? "#e24d42" : "#73bf69"} vizKind="severity" />
        </div>
        <div className="col-span-12 lg:col-span-6">
          <MetricGraphPanel icon={MemoryStick} label="Memory working set" value={loading || detailsLoading ? "..." : formatBytes(metrics?.memoryBytes)} points={namespaceSeries(overview, "memoryBytes")} currentValue={safeNumber(metrics?.memoryBytes) / 1024 / 1024} maxValue={Math.max(safeNumber(metrics?.memoryBytes) / 1024 / 1024 * 1.25, 2048)} tone="#b877d9" vizKind="radial" />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-3">
          <MetricGraphPanel icon={Network} label="Network in" value={loading || detailsLoading ? "..." : `${formatBytes(metrics?.networkReceiveBytesPerSecond)}/s`} points={namespaceSeries(overview, "networkReceiveBytesPerSecond")} currentValue={safeNumber(metrics?.networkReceiveBytesPerSecond) / 1024} maxValue={Math.max(safeNumber(metrics?.networkReceiveBytesPerSecond) / 1024 * 1.25, 10)} tone="#5794f2" vizKind="throughput" />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-3">
          <MetricGraphPanel icon={HardDrive} label="Network out" value={loading || detailsLoading ? "..." : `${formatBytes(metrics?.networkTransmitBytesPerSecond)}/s`} points={namespaceSeries(overview, "networkTransmitBytesPerSecond")} currentValue={safeNumber(metrics?.networkTransmitBytesPerSecond) / 1024} maxValue={Math.max(safeNumber(metrics?.networkTransmitBytesPerSecond) / 1024 * 1.25, 10)} tone="#f2cc0c" vizKind="throughput" />
        </div>
      </div>
    </WorkspaceSurface>
  );
}

function MetricGraphPanel({
  icon: Icon,
  label,
  value,
  points,
  currentValue,
  maxValue,
  vizKind = "capacity",
  tone = "var(--dashboard-text)",
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  points: MonitoringMetricPoint[];
  currentValue: number;
  maxValue: number;
  vizKind?: CurrentVizKind;
  tone?: string;
}) {
  const chartHeight = 72;
  const viewHeight = 64;
  const realSeries = hasRangeSeries(points);
  const chart = graphPath(points, 180, viewHeight);
  const percent = Math.min(Math.max((safeNumber(currentValue) / Math.max(maxValue, 0.000001)) * 100, 0), 100);

  return (
    <div
      className="grid gap-3"
      style={{
        minHeight: 164,
        height: "100%",
        padding: "12px",
        borderRadius: borderRadius.md,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center justify-center"
            style={{
              width: 24,
              height: 24,
              borderRadius: borderRadius.md,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
              color: tone,
            }}
          >
            <Icon size={14} />
          </span>
          <span className="type-caption" style={{ color: "var(--dashboard-muted)", fontWeight: 800 }}>
            {label}
          </span>
        </div>
        <span className="type-caption" style={{ color: "var(--dashboard-muted)" }}>
          {realSeries ? "Trend" : "Current"}
        </span>
      </div>

      {realSeries ? (
        <svg
          viewBox={`0 0 180 ${viewHeight}`}
          role="img"
          aria-label={`${label} trend over the last 30 minutes`}
          preserveAspectRatio="none"
          style={{ width: "100%", height: chartHeight, display: "block" }}
        >
          <defs>
            <linearGradient id={`metric-area-${label.replace(/\s+/g, "-")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tone} stopOpacity="0.18" />
              <stop offset="100%" stopColor={tone} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 0.96].map((ratio) => {
            const lineY = Math.round(viewHeight * ratio);
            return (
              <line key={lineY} x1="0" y1={lineY} x2="180" y2={lineY} stroke="var(--dashboard-border)" strokeOpacity="0.34" />
            );
          })}
          {[45, 90, 135].map((lineX) => (
            <line key={lineX} x1={lineX} y1="0" x2={lineX} y2={viewHeight} stroke="var(--dashboard-border)" strokeOpacity="0.22" />
          ))}
          <path d={chart.area} fill={`url(#metric-area-${label.replace(/\s+/g, "-")})`} />
          <path d={chart.line} fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="0" y1={viewHeight - 1} x2="180" y2={viewHeight - 1} stroke="var(--dashboard-border)" strokeOpacity="0.7" />
        </svg>
      ) : (
        <div
          className="grid gap-3"
          style={{ height: chartHeight, alignContent: "center" }}
        >
          <CurrentValueViz kind={vizKind} percent={percent} tone={tone} height={chartHeight} />
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="type-caption" style={{ color: "var(--dashboard-muted)" }}>
          {realSeries ? "Last 30 minutes" : "Current telemetry"}
        </span>
        <span className="type-caption" style={{ color: tone, fontWeight: 700 }}>
          {value}
        </span>
      </div>
    </div>
  );
}

export function MonitoringProjectList({
  overview,
  loading,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
}) {
  const projects = (overview?.projects ?? []).slice().sort((left, right) => {
    const leftRisk = left.failedPods + left.pendingPods;
    const rightRisk = right.failedPods + right.pendingPods;
    return rightRisk - leftRisk || right.cpuCores - left.cpuCores;
  });

  return (
    <WorkspaceSurface className="grid gap-4" padding="14px">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-1">
          <span className="type-body-strong" style={{ color: "var(--dashboard-text)", fontSize: 16 }}>
            Project metrics
          </span>
          <span className="type-body-sm" style={{ color: "var(--dashboard-muted)" }}>
            CPU, memory, pods, and restarts grouped by project.
          </span>
        </div>
        {loading ? (
          <span className="type-body-sm" style={{ color: "var(--dashboard-muted)" }}>
            Refreshing...
          </span>
        ) : null}
      </div>

      <div className="grid gap-3">
        {projects.map((project) => {
          const tone = statusTone(project);
          return (
            <div
              key={`${project.kind}-${project.id}`}
              className="grid gap-3"
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
              }}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="grid gap-1 min-w-0">
                  <span className="type-body-strong" style={{ color: "var(--dashboard-text)", fontSize: 15 }}>
                    {project.name}
                  </span>
                  <span className="type-body-sm" style={{ color: "var(--dashboard-muted-strong)" }}>
                    {project.kind} · {project.namespace}
                  </span>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      minHeight: 26,
                      padding: "0 10px",
                      borderRadius: borderRadius.md,
                      border: `1px solid ${tone.border}`,
                      background: tone.background,
                      color: tone.text,
                      fontSize: 12,
                    }}
                  >
                    {tone.label}
                  </span>
                  <Link
                    href={`/project/${project.id}?kind=${encodeURIComponent(project.kind)}`}
                    className="inline-flex items-center gap-2 no-underline"
                    style={{
                      minHeight: 34,
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      color: "var(--dashboard-muted-strong)",
                      background: "var(--dashboard-panel-soft)",
                      fontSize: 13,
                    }}
                  >
                    Open
                    <ExternalLink size={14} />
                  </Link>
                </div>
              </div>

              <PodBar project={project} />

              <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))" }}>
                <ProjectCurrentPanel label="Pods" value={`${compactNumber(project.runningPods)} / ${compactNumber(project.totalPods)}`} tone={tone.text} rawValue={project.runningPods} maxValue={Math.max(project.totalPods, project.runningPods, 1)} kind="health" />
                <ProjectCurrentPanel label="CPU" value={formatCpu(project.cpuCores)} tone="#5794f2" rawValue={project.cpuCores} maxValue={Math.max(project.cpuCores * 1.25, 1)} kind="throughput" />
                <ProjectCurrentPanel label="Memory" value={formatBytes(project.memoryBytes)} tone="#b877d9" rawValue={project.memoryBytes / 1024 / 1024} maxValue={Math.max(project.memoryBytes / 1024 / 1024 * 1.25, 2048)} kind="radial" />
                <ProjectCurrentPanel label="Restarts 1h" value={compactNumber(project.restartsLastHour, 1)} tone={project.restartsLastHour > 0 ? "#dc4b24" : "#73bf69"} rawValue={project.restartsLastHour} maxValue={Math.max(project.restartsLastHour * 1.25, 50)} kind="severity" />
              </div>
            </div>
          );
        })}

        {!loading && projects.length === 0 ? (
          <div
            className="grid place-items-center"
            style={{
              minHeight: 180,
              borderRadius: borderRadius.lg,
              border: "1px dashed var(--dashboard-border)",
              color: "var(--dashboard-muted)",
            }}
          >
            No projects returned monitoring metrics yet.
          </div>
        ) : null}
      </div>
    </WorkspaceSurface>
  );
}
