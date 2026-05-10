"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Cpu, MemoryStick, RotateCcw, ShieldCheck } from "lucide-react";
import { fetchMonitoringOverview } from "@/lib/monitoring-client";
import type { MonitoringProjectMetrics } from "@/types/monitoring";
import {
  WorkspaceSectionHeader,
  WorkspaceSurface,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type ProjectMonitoringCardProps = {
  projectIds?: Array<string | null | undefined>;
  projectName?: string | null;
};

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

function normalizeText(value: string | null | undefined) {
  return (value || "").trim().toLowerCase();
}

function findProjectMetrics(
  projects: MonitoringProjectMetrics[],
  ids: string[],
  projectName: string,
) {
  const idSet = new Set(ids.map(normalizeText).filter(Boolean));
  const normalizedName = normalizeText(projectName);

  return projects.find((project) => idSet.has(normalizeText(project.id)))
    ?? projects.find((project) => normalizedName && normalizeText(project.name) === normalizedName)
    ?? null;
}

function healthMeta(project: MonitoringProjectMetrics) {
  const failed = safeNumber(project.failedPods);
  const pending = safeNumber(project.pendingPods);
  const total = safeNumber(project.totalPods);
  const running = safeNumber(project.runningPods);
  if (failed > 0 || pending > 0) {
    return { label: "Attention", tone: "#e24d42" };
  }
  if (total > 0 && running >= total) {
    return { label: "Healthy", tone: "#73bf69" };
  }
  if (total > 0) {
    return { label: "Starting", tone: "#f2cc0c" };
  }
  return { label: "No pods", tone: "#5794f2" };
}

function MetricPanel({
  title,
  value,
  caption,
  tone,
  icon,
}: {
  title: string;
  value: string;
  caption: string;
  tone: string;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        minHeight: 112,
        padding: "13px 14px",
        borderRadius: borderRadius.md,
        border: "1px solid color-mix(in srgb, var(--dashboard-border) 86%, white 14%)",
        background: "var(--dashboard-panel)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)", fontWeight: 800 }}>
            {title}
          </span>
          <strong style={{ color: tone, fontSize: 24, lineHeight: 1.05 }}>
            {value}
          </strong>
        </div>
        {icon ? (
          <span
            className="inline-flex items-center justify-center"
            style={{
              width: 28,
              height: 28,
              borderRadius: borderRadius.md,
              background: `color-mix(in srgb, ${tone} 10%, transparent)`,
              color: tone,
            }}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>{caption}</span>
    </div>
  );
}

function PodStatusBar({ project }: { project: MonitoringProjectMetrics }) {
  const total = Math.max(safeNumber(project.totalPods), 1);
  const segments = [
    { label: "Running", value: safeNumber(project.runningPods), color: "#73bf69" },
    { label: "Pending", value: safeNumber(project.pendingPods), color: "#f2cc0c" },
    { label: "Failed", value: safeNumber(project.failedPods), color: "#e24d42" },
  ];

  return (
    <div className="grid gap-2">
      <div
        className="flex overflow-hidden"
        style={{
          height: 10,
          borderRadius: borderRadius.pill,
          background: "var(--dashboard-border)",
        }}
      >
        {segments.map((segment) => (
          <span
            key={segment.label}
            style={{
              width: `${Math.min((segment.value / total) * 100, 100)}%`,
              background: segment.color,
            }}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {segments.map((segment) => (
          <span
            key={segment.label}
            className="inline-flex items-center gap-1.5"
            style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: borderRadius.pill,
                background: segment.color,
              }}
            />
            {segment.label} {compactNumber(segment.value)}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ProjectMonitoringCard({
  projectIds = [],
  projectName,
}: ProjectMonitoringCardProps) {
  const [project, setProject] = useState<MonitoringProjectMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const idsKey = projectIds
    .map((id) => id?.trim())
    .filter(Boolean)
    .join("|");
  const ids = useMemo(
    () => idsKey.split("|").filter((id): id is string => Boolean(id)),
    [idsKey],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadMonitoring() {
      setLoading(true);
      setError(null);
      const result = await fetchMonitoringOverview({
        includeSeries: false,
        includeProjects: true,
        includeNamespaceDetails: false,
      });

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setProject(null);
        setError(result.message || "Could not load project monitoring.");
        setLoading(false);
        return;
      }

      setProject(findProjectMetrics(result.data.projects, ids, projectName || ""));
      setLoading(false);
    }

    void loadMonitoring();

    return () => {
      cancelled = true;
    };
  }, [ids, idsKey, projectName]);

  const meta = project ? healthMeta(project) : null;

  return (
    <WorkspaceSurface className="grid gap-4" padding="14px">
      <WorkspaceSectionHeader
        title="Project Monitoring"
        description="Live pod, CPU, memory, and restart signals from Thanos."
        actions={
          meta ? (
            <span
              className="inline-flex items-center gap-2"
              style={{
                minHeight: 28,
                padding: "0 10px",
                borderRadius: borderRadius.md,
                border: `1px solid color-mix(in srgb, ${meta.tone} 36%, var(--dashboard-border) 64%)`,
                background: `color-mix(in srgb, ${meta.tone} 12%, transparent)`,
                color: meta.tone,
                ...typography.caption,
                fontWeight: 800,
              }}
            >
              <Activity size={13} />
              {meta.label}
            </span>
          ) : null
        }
      />

      {loading ? (
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
          Loading project monitoring...
        </span>
      ) : error ? (
        <span style={{ ...typography.bodySm, color: "#e24d42" }}>{error}</span>
      ) : !project || !meta ? (
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
          No live monitoring data has been returned for this project yet.
        </span>
      ) : (
        <div className="grid gap-3">
          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))",
            }}
          >
            <MetricPanel
              title="Health"
              value={meta.label === "Healthy" ? "Healthy" : "Unhealthy"}
              caption={`${compactNumber(project.runningPods)} / ${compactNumber(project.totalPods)} pods running`}
              tone={meta.tone}
              icon={<ShieldCheck size={15} />}
            />
            <MetricPanel
              title="CPU"
              value={formatCpu(project.cpuCores)}
              caption="Current usage"
              tone="#5794f2"
              icon={<Cpu size={15} />}
            />
            <MetricPanel
              title="Memory"
              value={formatBytes(project.memoryBytes)}
              caption="Working set"
              tone="#b877d9"
              icon={<MemoryStick size={15} />}
            />
            <MetricPanel
              title="Restarts"
              value={compactNumber(project.restartsLastHour, 1)}
              caption="Last hour"
              tone={safeNumber(project.restartsLastHour) > 0 ? "#e24d42" : "#73bf69"}
              icon={<RotateCcw size={15} />}
            />
          </div>

          <div
            className="grid gap-2"
            style={{
              padding: "12px 14px",
              borderRadius: borderRadius.md,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <span style={{ ...typography.caption, color: "var(--dashboard-muted)", fontWeight: 800 }}>
                Pod readiness
              </span>
              <span style={{ ...typography.caption, color: meta.tone, fontWeight: 800 }}>
                {meta.label}
              </span>
            </div>
            <PodStatusBar project={project} />
          </div>
        </div>
      )}
    </WorkspaceSurface>
  );
}
