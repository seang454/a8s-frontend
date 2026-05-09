"use client";

import Link from "next/link";
import {
  Activity,
  Boxes,
  Cpu,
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
  MonitoringNamespaceMetrics,
  MonitoringOverviewRecord,
  MonitoringProjectMetrics,
} from "@/types/monitoring";
import {
  WorkspaceMetricCard,
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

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

export function MonitoringOverviewCards({
  overview,
  loading,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
}) {
  const metrics = overview?.namespaceMetrics;
  const projectCount = overview?.projects.length ?? 0;
  const clusterCount = overview?.clusters.length ?? 0;

  return (
    <div
      className="grid gap-4"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
      }}
    >
      <WorkspaceMetricCard
        label="Clusters"
        value={loading ? "..." : clusterCount}
        tone="var(--dashboard-text)"
        icon={Server}
      />
      <WorkspaceMetricCard
        label="Projects"
        value={loading ? "..." : projectCount}
        tone="var(--dashboard-text)"
        icon={Boxes}
      />
      <WorkspaceMetricCard
        label="Running pods"
        value={loading ? "..." : compactNumber(metrics?.runningPods)}
        tone="#3d9e58"
        icon={ShieldCheck}
      />
      <WorkspaceMetricCard
        label="CPU"
        value={loading ? "..." : formatCpu(metrics?.cpuCores)}
        tone="var(--dashboard-accent)"
        icon={Cpu}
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
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
}) {
  const metrics: MonitoringNamespaceMetrics | null = overview?.namespaceMetrics ?? null;

  return (
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <div className="grid gap-1">
        <span className="type-body-strong" style={{ color: "var(--dashboard-text)", fontSize: 18 }}>
          Workspace namespace
        </span>
        <span className="type-body-sm" style={{ color: "var(--dashboard-muted)" }}>
          {overview?.namespace ?? "Loading namespace metrics"}
        </span>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))" }}>
        <MetricTile icon={Database} label="Total pods" value={loading ? "..." : compactNumber(metrics?.totalPods)} />
        <MetricTile icon={ShieldCheck} label="Running" value={loading ? "..." : compactNumber(metrics?.runningPods)} tone="#3d9e58" />
        <MetricTile icon={MemoryStick} label="Memory" value={loading ? "..." : formatBytes(metrics?.memoryBytes)} />
        <MetricTile icon={RotateCcw} label="Restarts 1h" value={loading ? "..." : compactNumber(metrics?.restartsLastHour, 1)} tone={safeNumber(metrics?.restartsLastHour) > 0 ? "#dc4b24" : "var(--dashboard-text)"} />
        <MetricTile icon={Network} label="Network in" value={loading ? "..." : `${formatBytes(metrics?.networkReceiveBytesPerSecond)}/s`} />
        <MetricTile icon={HardDrive} label="Network out" value={loading ? "..." : `${formatBytes(metrics?.networkTransmitBytesPerSecond)}/s`} />
      </div>
    </WorkspaceSurface>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
  tone = "var(--dashboard-text)",
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        padding: "14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <Icon size={16} style={{ color: tone }} />
      <span className="type-caption uppercase" style={{ color: "var(--dashboard-muted)", letterSpacing: "0.08em" }}>
        {label}
      </span>
      <span className="type-body-strong" style={{ color: tone, fontSize: 18 }}>
        {value}
      </span>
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
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-1">
          <span className="type-body-strong" style={{ color: "var(--dashboard-text)", fontSize: 18 }}>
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
                    href={`/project/${project.id}`}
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

              <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))" }}>
                <MetricLine label="Pods" value={`${compactNumber(project.runningPods)} / ${compactNumber(project.totalPods)}`} tone={tone.text} />
                <MetricLine label="CPU" value={formatCpu(project.cpuCores)} />
                <MetricLine label="Memory" value={formatBytes(project.memoryBytes)} />
                <MetricLine label="Restarts 1h" value={compactNumber(project.restartsLastHour, 1)} tone={project.restartsLastHour > 0 ? "#dc4b24" : "var(--dashboard-text)"} />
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
