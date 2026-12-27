"use client";

import { useId } from "react";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  Layers,
  MemoryStick,
  Network,
  RotateCcw,
  Server,
  ShieldCheck,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
} from "recharts";
import {
  MonitoringMetricPoint,
  MonitoringNamespaceMetrics,
  MonitoringOverviewRecord,
  MonitoringProjectMetrics,
} from "@/types/monitoring";
import { borderRadius } from "@/styles/border";
import { workspaceSurfaceStyle } from "./WorkspacePagePrimitives";

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

function safeNumber(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function compactNumber(
  value: number | null | undefined,
  maximumFractionDigits = 0,
) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits,
  }).format(safeNumber(value));
}

function formatCpu(value: number | null | undefined) {
  const cpu = safeNumber(value);
  if (cpu < 1) return `${Math.round(cpu * 1000)}m`;
  return `${cpu.toFixed(cpu >= 10 ? 0 : 2)} cores`;
}

function formatBytes(value: number | null | undefined) {
  const bytes = safeNumber(value);
  if (bytes <= 0) return "0 B";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatPercent(value: number) {
  return `${value.toFixed(value >= 10 ? 0 : 1)}%`;
}

function quotaPercent(used: number, total: number) {
  return Math.min(Math.max((used / Math.max(total, 0.000001)) * 100, 0), 100);
}

const QUOTA_WARNING_THRESHOLD = 80;
const QUOTA_CRITICAL_THRESHOLD = 95;

function quotaSeverityColor(pct: number, baseColor: string) {
  if (pct >= QUOTA_CRITICAL_THRESHOLD) return "#e11d48";
  if (pct >= QUOTA_WARNING_THRESHOLD) return "#f59e0b";
  return baseColor;
}

function quotaSeverityLabel(pct: number) {
  if (pct >= 100) return "Full";
  if (pct >= QUOTA_CRITICAL_THRESHOLD) return "Critical";
  if (pct >= QUOTA_WARNING_THRESHOLD) return "Warning";
  return null;
}

function namespaceSeries(
  overview: MonitoringOverviewRecord | null,
  key: string,
): MonitoringMetricPoint[] {
  return overview?.namespaceSeries?.find((s) => s.key === key)?.points ?? [];
}

function chartPoints(points: MonitoringMetricPoint[], fallback: number) {
  if (points.length >= 2)
    return points.map((p) => ({ time: p.timestamp, value: p.value }));
  return Array.from({ length: 16 }, (_, i) => ({
    time: `${i}`,
    value: safeNumber(fallback),
  }));
}

import { getGrafanaDashboardUrl } from "@/lib/monitoring-client";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function projectStatusTone(project: MonitoringProjectMetrics) {
  if (project.failedPods > 0 || project.pendingPods > 0) {
    return { color: "#fb7185", label: "Needs attention", alert: true } as const;
  }
  if (project.totalPods > 0 && project.runningPods >= project.totalPods) {
    return { color: "#22c55e", label: "Healthy", alert: false } as const;
  }
  return {
    color: "#60a5fa",
    label: project.totalPods > 0 ? "Starting" : "No pods",
    alert: false,
  } as const;
}

function getProjectKindConfig(kind: string | null | undefined) {
  const k = (kind || "").toLowerCase();
  switch (k) {
    case "database":
      return { icon: Database, color: "#b877d9", label: "Database" };
    case "monolith":
      return { icon: Globe, color: "#22c55e", label: "Monolith" };
    case "microservices":
      return { icon: Boxes, color: "#f2cc0c", label: "Microservices" };
    case "dbcluster":
      return { icon: Layers, color: "#378ADD", label: "Cluster" };
    default:
      return { icon: Boxes, color: "#60a5fa", label: kind || "Project" };
  }
}

const GIB = 1024 ** 3;

// ---------------------------------------------------------------------------
// Primitive components
// ---------------------------------------------------------------------------

function StatusDot({ color }: { color: string }) {
  return (
    <span
      className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
      style={{ background: color }}
    />
  );
}

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        ...workspaceSurfaceStyle(),
        padding: "16px",
      }}
    >
      {children}
    </div>
  );
}

function PanelHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="mb-4">
      <h3 className="text-sm font-medium" style={{ color: "var(--dashboard-text)" }}>
        {t(title)}
      </h3>
      {subtitle && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">{t(subtitle)}</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Enhanced Sparkline chart with improved visuals
// ---------------------------------------------------------------------------

type SparkKind = "area" | "bar" | "line";

function Sparkline({
  points,
  color,
  kind,
  height = 72,
}: {
  points: { time: string; value: number }[];
  color: string;
  kind: SparkKind;
  height?: number;
}) {
  const baseId = useId().replace(/:/g, "");
  const gradientId = `spark-${color.replace("#", "")}-${kind}-${baseId}`;
  const glowId = `glow-${color.replace("#", "")}-${baseId}`;
  const shadowId = `shadow-${color.replace("#", "")}-${baseId}`;

  return (
    <ResponsiveContainer width="100%" height={height}>
      {kind === "bar" ? (
        <BarChart
          data={points}
          margin={{ top: 6, right: 6, left: 6, bottom: 6 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.65" />
            </linearGradient>
            <filter id={shadowId}>
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="3"
                floodColor={color}
                floodOpacity="0.3"
              />
            </filter>
          </defs>
          <CartesianGrid
            stroke="rgba(128,128,128,0.05)"
            strokeDasharray="2 4"
            vertical={false}
          />
          <Bar
            dataKey="value"
            fill={`url(#${gradientId})`}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            filter={`url(#${shadowId})`}
          />
        </BarChart>
      ) : kind === "line" ? (
        <LineChart
          data={points}
          margin={{ top: 6, right: 6, left: 6, bottom: 6 }}
        >
          <defs>
            <filter id={glowId}>
              <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient
              id={`${gradientId}-line`}
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <stop offset="50%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="rgba(128,128,128,0.05)"
            strokeDasharray="2 4"
            vertical={false}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={`url(#${gradientId}-line)`}
            strokeWidth={3}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
            filter={`url(#${glowId})`}
            strokeLinecap="round"
          />
        </LineChart>
      ) : (
        <AreaChart
          data={points}
          margin={{ top: 6, right: 6, left: 6, bottom: 6 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.5" />
              <stop offset="40%" stopColor={color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
            <filter id={glowId}>
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient
              id={`${gradientId}-stroke`}
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop offset="0%" stopColor={color} stopOpacity="0.4" />
              <stop offset="50%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="rgba(128,128,128,0.05)"
            strokeDasharray="2 4"
            vertical={false}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={`url(#${gradientId}-stroke)`}
            strokeWidth={3}
            fill={`url(#${gradientId})`}
            activeDot={false}
            isAnimationActive={false}
            filter={`url(#${glowId})`}
            strokeLinecap="round"
          />
        </AreaChart>
      )}
    </ResponsiveContainer>
  );
}

// ---------------------------------------------------------------------------
// Enhanced Telemetry chart panel
// ---------------------------------------------------------------------------

function ChartPanel({
  icon: Icon,
  label,
  value,
  caption,
  points,
  currentValue,
  color,
  kind,
  loading,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  caption: string;
  points: MonitoringMetricPoint[];
  currentValue: number;
  color: string;
  kind: SparkKind;
  loading?: boolean;
}) {
  const { t } = useDashboardI18n();
  const data = chartPoints(points, currentValue);
  return (
    <div
      className="relative overflow-hidden group transition-all"
      style={{
        ...workspaceSurfaceStyle(),
        padding: "18px",
        minHeight: "160px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div className="relative z-10 flex flex-col h-full">
        {/* Header: Icon + Label + Caption */}
        <div className="flex items-center justify-between mb-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded-xl shrink-0"
              style={{
                background: `${color}18`,
                color,
                              }}
            >
              <Icon size={16} strokeWidth={2.5} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 leading-none">
                {t(label)}
              </p>
            </div>
          </div>
          <span className="text-sm font-medium text-neutral-400 dark:text-neutral-500 whitespace-nowrap">
            {t(caption)}
          </span>
        </div>

        {/* Value: Large and Prominent */}
        <div className="mt-4 mb-2 flex items-baseline gap-2">
          <h4
            className="text-3xl font-semibold tracking-tight tabular-nums"
            style={{ color: "var(--dashboard-text)" }}
          >
            {loading ? "…" : value}
          </h4>
        </div>

        {/* Chart: Pinned to bottom */}
        <div className="h-14 mt-auto -mx-2 -mb-2 relative">
          <Sparkline points={data} color={color} kind={kind} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Resource quota card
// ---------------------------------------------------------------------------

interface QuotaInfo {
  label: string;
  caption: string;
  used: number;
  total: number;
  value: string;
  limit: string;
  color: string;
}

function QuotaCard({ quota, loading }: { quota: QuotaInfo; loading?: boolean }) {
  const { t } = useDashboardI18n();
  const pct = quotaPercent(quota.used, quota.total);
  const resolvedColor = quotaSeverityColor(pct, quota.color);
  const severity = quotaSeverityLabel(pct);
  const isWarning = pct >= QUOTA_WARNING_THRESHOLD;
  const isCritical = pct >= QUOTA_CRITICAL_THRESHOLD;
  return (
    <div
      className="flex flex-col gap-4"
      style={{
        ...workspaceSurfaceStyle(),
        borderRadius: borderRadius.lg,
        padding: "16px",
        ...(isWarning && !loading
          ? {
              borderColor: isCritical
                ? "rgba(225, 29, 72, 0.35)"
                : "rgba(245, 158, 11, 0.3)",
              boxShadow: isCritical
                ? "none"
                : "none",
            }
          : {}),
      }}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
          {t(quota.label)}
        </p>
        {!loading && severity && (
          <span
            className="inline-flex items-center gap-1 text-sm font-semibold px-1.5 py-0.5 rounded-full"
            style={{
              color: resolvedColor,
              background: `color-mix(in srgb, ${resolvedColor} 12%, transparent)`,
              border: `1px solid color-mix(in srgb, ${resolvedColor} 25%, transparent)`,
            }}
          >
            <AlertTriangle size={9} />
            {severity}
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between mb-2">
        <span
          className="text-sm font-medium tabular-nums"
          style={{ color: resolvedColor }}
        >
          {loading ? "…" : quota.value}
        </span>
        <span className="text-sm text-neutral-400">/ {loading ? "…" : quota.limit}</span>
      </div>
      <div className="h-1 rounded-full bg-[var(--glass-tray-bg)] overflow-hidden mb-1">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${loading ? 0 : pct}%`,
            background: resolvedColor,
            ...(isCritical && !loading
              ? { boxShadow: "none" }
              : {}),
          }}
        />
      </div>
      <p className="text-sm text-neutral-400 text-right">
        {loading ? "…" : formatPercent(pct)}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Overview metric cards
// ---------------------------------------------------------------------------

export function MonitoringOverviewCards({
  overview,
  loading,
  detailsLoading = false,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  detailsLoading?: boolean;
}) {
  const { t } = useDashboardI18n();
  const metrics = overview?.namespaceMetrics;
  const totalPods = safeNumber(metrics?.totalPods);
  const runningPods = safeNumber(metrics?.runningPods);
  const projectCount = overview?.projects.length ?? 0;
  const receiveRate = safeNumber(metrics?.networkReceiveBytesPerSecond);
  const transmitRate = safeNumber(metrics?.networkTransmitBytesPerSecond);

  const healthLabel =
    totalPods <= 0
      ? "No workloads"
      : runningPods >= totalPods
        ? "Healthy"
        : "Attention";
  const healthColor = healthLabel === "Attention" ? "#fb7185" : "#22c55e";

  const cards = [
    {
      label: "Health",
      value: loading ? "…" : healthLabel,
      sub: loading
        ? ""
        : totalPods > 0
          ? `${runningPods} of ${totalPods} pods running`
          : "No active workloads",
      color: healthColor,
      icon: Server,
    },
    {
      label: "Projects",
      value: loading || detailsLoading ? "…" : String(projectCount),
      sub: "Tracked project records",
      color: "#60a5fa",
      icon: Boxes,
    },
    {
      label: "Running pods",
      value: loading ? "…" : `${compactNumber(runningPods)}`,
      sub: "In this workspace namespace",
      color: "#b877d9",
      icon: Layers,
    },
    {
      label: "Throughput",
      value:
        loading || detailsLoading
          ? "…"
          : `${formatBytes(receiveRate + transmitRate)}/s`,
      sub: "Net ingress/egress",
      color: "#f2cc0c",
      icon: Network,
    },
  ];

  return (
    <div className="a8s-stagger grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className="flex flex-col gap-1.5"
          style={{
            ...workspaceSurfaceStyle(),
            borderRadius: borderRadius.lg,
            padding: "14px",
          }}
        >
          <div className="flex items-center gap-1.5 text-sm font-medium text-neutral-500 dark:text-neutral-400">
            {card.label === "Health" ? (
              <StatusDot color={card.color} />
            ) : (
              <card.icon size={12} className="text-neutral-400" />
            )}
            {t(card.label)}
          </div>
          <p
            className="text-xl font-medium leading-none tabular-nums"
            style={{ color: card.color }}
          >
            {card.value}
          </p>
          <p className="text-sm text-neutral-400">{t(card.sub)}</p>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Multi-cluster health
// ---------------------------------------------------------------------------

export function MonitoringClusterList({
  overview,
  loading,
  error,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  error: string | null;
}) {
  const { t } = useDashboardI18n();
  const updatedLabel = overview?.generatedAt
    ? `Updated ${new Date(overview.generatedAt).toLocaleTimeString()}`
    : "No metrics yet";

  return (
    <Panel>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-medium" style={{ color: "var(--dashboard-text)" }}>
            {t("Multi-cluster health")}
          </h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Namespace: {overview?.namespace ?? "—"}
          </p>
        </div>
        <span
          className="text-sm"
          style={{ color: error ? "#fb7185" : undefined }}
        >
          {t(error) ?? (loading ? t("Refreshing…") : t(updatedLabel))}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {(overview?.clusters ?? []).map((cluster) => (
          <div
            key={cluster.cluster}
            className="a8s-glass-subcard rounded-xl p-3"
          >
            <div className="flex items-center gap-2 mb-3">
              <Activity size={13} className="text-sky-700 dark:text-sky-300 shrink-0" />
              <span className="text-sm font-medium truncate" style={{ color: "var(--dashboard-text)" }}>
                {cluster.cluster}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-sm font-medium tabular-nums" style={{ color: "var(--dashboard-text)" }}>
                  {compactNumber(cluster.upTargets)}
                </p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">{t("Targets up")}</p>
              </div>
              <div>
                <p className="text-sm font-medium tabular-nums" style={{ color: "var(--dashboard-text)" }}>
                  {compactNumber(cluster.nodes)}
                </p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">Nodes</p>
              </div>
            </div>
          </div>
        ))}

        {!loading && !error && (overview?.clusters.length ?? 0) === 0 && (
          <p className="text-sm text-neutral-400 col-span-full">
            {t("No cluster metrics returned yet.")}
          </p>
        )}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Enhanced Namespace summary (charts + quotas)
// ---------------------------------------------------------------------------

export function MonitoringNamespaceSummary({
  overview,
  loading,
  detailsLoading = false,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  detailsLoading?: boolean;
}) {
  const { t } = useDashboardI18n();
  const metrics: MonitoringNamespaceMetrics | null =
    overview?.namespaceMetrics ?? null;
  const totalPods = safeNumber(metrics?.totalPods);
  const runningPods = safeNumber(metrics?.runningPods);
  const receiveRate = safeNumber(metrics?.networkReceiveBytesPerSecond);
  const transmitRate = safeNumber(metrics?.networkTransmitBytesPerSecond);
  const restarts = safeNumber(metrics?.restartsLastHour);

  const quotas: QuotaInfo[] = [
    {
      label: "CPU requests",
      caption: "Reserved compute",
      used: safeNumber(metrics?.cpuRequestsUsed),
      total: metrics?.cpuRequestsLimit !== undefined ? metrics.cpuRequestsLimit : 4,
      value: formatCpu(metrics?.cpuRequestsUsed),
      limit: formatCpu(metrics?.cpuRequestsLimit !== undefined ? metrics.cpuRequestsLimit : 4),
      color: "#378ADD",
    },
    {
      label: "Memory requests",
      caption: "Reserved memory",
      used: safeNumber(metrics?.memoryRequestsUsed),
      total: metrics?.memoryRequestsLimit !== undefined ? metrics.memoryRequestsLimit : 8 * GIB,
      value: formatBytes(metrics?.memoryRequestsUsed),
      limit: formatBytes(metrics?.memoryRequestsLimit !== undefined ? metrics.memoryRequestsLimit : 8 * GIB),
      color: "#b877d9",
    },
    {
      label: "Storage requests",
      caption: "Persistent volume quota",
      used: safeNumber(metrics?.storageRequestsUsed),
      total: metrics?.storageRequestsLimit !== undefined ? metrics.storageRequestsLimit : 15 * GIB,
      value: formatBytes(metrics?.storageRequestsUsed),
      limit: formatBytes(metrics?.storageRequestsLimit !== undefined ? metrics.storageRequestsLimit : 15 * GIB),
      color: "#f2cc0c",
    },
    {
      label: "CPU limits",
      caption: "Maximum compute",
      used: safeNumber(metrics?.cpuLimitsUsed),
      total: metrics?.cpuLimitsLimit !== undefined ? metrics.cpuLimitsLimit : 4,
      value: formatCpu(metrics?.cpuLimitsUsed),
      limit: formatCpu(metrics?.cpuLimitsLimit !== undefined ? metrics.cpuLimitsLimit : 4),
      color: "#22c55e",
    },
    {
      label: "Memory limits",
      caption: "Maximum memory",
      used: safeNumber(metrics?.memoryLimitsUsed),
      total: metrics?.memoryLimitsLimit !== undefined ? metrics.memoryLimitsLimit : 8 * GIB,
      value: formatBytes(metrics?.memoryLimitsUsed),
      limit: formatBytes(metrics?.memoryLimitsLimit !== undefined ? metrics.memoryLimitsLimit : 8 * GIB),
      color: "#5f7f98",
    },
  ];

  const warningQuotas = loading
    ? []
    : quotas.filter((q) => quotaPercent(q.used, q.total) >= QUOTA_WARNING_THRESHOLD);
  const criticalQuotas = warningQuotas.filter(
    (q) => quotaPercent(q.used, q.total) >= QUOTA_CRITICAL_THRESHOLD,
  );
  const fullQuotas = warningQuotas.filter(
    (q) => quotaPercent(q.used, q.total) >= 100,
  );
  const hasCritical = criticalQuotas.length > 0;
  const hasFull = fullQuotas.length > 0;

  return (
    <>
      <Panel>
        <h3 className="text-sm font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
          {t("Resource quotas")}
        </h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">
          {t("Requests and limits configured for this workspace namespace.")}
        </p>

        {warningQuotas.length > 0 && (
          <div
            className="flex items-start gap-3 rounded-xl p-3 mb-4"
            style={{
              background: hasCritical
                ? "color-mix(in srgb, #e11d48 8%, var(--dashboard-panel) 92%)"
                : "color-mix(in srgb, #f59e0b 8%, var(--dashboard-panel) 92%)",
              border: `1px solid ${hasCritical ? "rgba(225, 29, 72, 0.25)" : "rgba(245, 158, 11, 0.25)"}`,
            }}
          >
            <AlertTriangle
              size={16}
              className="shrink-0 mt-0.5"
              style={{ color: hasCritical ? "#e11d48" : "#f59e0b" }}
            />
            <div className="min-w-0">
              <p
                className="text-sm font-semibold mb-0.5"
                style={{ color: hasCritical ? "#fca5a5" : "#fbbf24" }}
              >
                {hasFull
                  ? t("Resource quota exceeded")
                  : hasCritical
                    ? t("Resource quota critically high")
                    : t("Resource quota warning")}
              </p>
              <p className="text-sm text-neutral-400 leading-relaxed">
                {hasFull
                  ? t("{0} {1} reached the limit. You cannot deploy additional services until resources are freed or limits are increased.", [fullQuotas.map((q) => q.label).join(", "), fullQuotas.length === 1 ? "has" : "have"])
                  : t("{0} {1} approaching {2} limit. Consider freeing resources or increasing quota limits.", [warningQuotas.map((q) => `${q.label} (${formatPercent(quotaPercent(q.used, q.total))})`).join(", "), warningQuotas.length === 1 ? "is" : "are", warningQuotas.length === 1 ? "its" : "their"])}
              </p>
            </div>
          </div>
        )}

        <div className="a8s-stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {quotas.map((quota) => (
            <QuotaCard key={quota.label} quota={quota} loading={loading} />
          ))}
        </div>
      </Panel>

      <Panel>
        {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold" style={{ color: "var(--dashboard-text)" }}>
              {t("Namespace metrics")}
            </h3>
            {overview?.clusters && overview.clusters.length > 0 && (
              <div className="flex items-center gap-1.5 ml-1">
                {overview.clusters.map((c) => (
                  <span
                    key={c.cluster}
                    className="a8s-glass-tray inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold text-muted"
                  >
                    {c.cluster}
                  </span>
                ))}
              </div>
            )}
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {t("Real-time workload and resource utilization across the workspace.")}
          </p>
        </div>
        <a
          href={getGrafanaDashboardUrl(overview?.namespace, "workspace-overview")}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 border border-neutral-200 dark:border-neutral-800 rounded-full px-3 h-8 shrink-0 no-underline transition-all hover:border-neutral-300 dark:hover:border-neutral-700"
        >
          {t("Open Grafana")}
          <ExternalLink size={12} />
        </a>
      </div>

      {/* Unified grid: 3 columns on lg, 2 on md, 1 on sm */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <ChartPanel
          icon={ShieldCheck}
          label={t("Workload health")}
          value={
            loading
              ? "…"
              : `${compactNumber(runningPods)} / ${compactNumber(totalPods)}`
          }
          caption={t("Running pods")}
          points={namespaceSeries(overview, "runningPods")}
          currentValue={runningPods}
          color="#22c55e"
          kind="bar"
          loading={loading}
        />
        <ChartPanel
          icon={Cpu}
          label={t("CPU usage")}
          value={loading || detailsLoading ? "…" : formatCpu(metrics?.cpuCores)}
          caption={t("Current namespace load")}
          points={namespaceSeries(overview, "cpuCores")}
          currentValue={safeNumber(metrics?.cpuCores)}
          color="#378ADD"
          kind="area"
          loading={loading || detailsLoading}
        />
        <ChartPanel
          icon={RotateCcw}
          label={t("Restarts 1h")}
          value={
            loading || detailsLoading
              ? "…"
              : compactNumber(metrics?.restartsLastHour, 1)
          }
          caption={t("Container restarts")}
          points={namespaceSeries(overview, "restartsLastHour")}
          currentValue={restarts}
          color={restarts > 0 ? "#fb7185" : "#22c55e"}
          kind="line"
          loading={loading || detailsLoading}
        />
        <ChartPanel
          icon={MemoryStick}
          label="Memory working set"
          value={
            loading || detailsLoading
              ? "…"
              : formatBytes(metrics?.memoryBytes)
          }
          caption={t("Active memory")}
          points={namespaceSeries(overview, "memoryBytes")}
          currentValue={safeNumber(metrics?.memoryBytes)}
          color="#b877d9"
          kind="area"
          loading={loading || detailsLoading}
        />
        <ChartPanel
          icon={Network}
          label={t("Network in")}
          value={
            loading || detailsLoading ? "…" : `${formatBytes(receiveRate)}/s`
          }
          caption={t("Receive rate")}
          points={namespaceSeries(overview, "networkReceiveBytesPerSecond")}
          currentValue={receiveRate}
          color="#60a5fa"
          kind="line"
          loading={loading || detailsLoading}
        />
        <ChartPanel
          icon={Network}
          label={t("Network out")}
          value={
            loading || detailsLoading ? "…" : `${formatBytes(transmitRate)}/s`
          }
          caption={t("Transmit rate")}
          points={namespaceSeries(overview, "networkTransmitBytesPerSecond")}
          currentValue={transmitRate}
          color="#f2cc0c"
          kind="line"
          loading={loading || detailsLoading}
        />
      </div>
      </Panel>
    </>
  );
}

// ---------------------------------------------------------------------------
// Project metric cell
// ---------------------------------------------------------------------------

function ProjectMetricCell({
  label,
  value,
  color,
  percent,
}: {
  label: string;
  value: string;
  color: string;
  percent: number;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 transition-all hover:border-neutral-300 dark:hover:border-neutral-700"
      style={{
        background: "color-mix(in srgb, var(--dashboard-panel) 25%, transparent)",
      }}
    >
      <p className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">
        {t(label)}
      </p>
      <p
        className="text-lg font-semibold tabular-nums leading-none mb-2"
        style={{ color }}
      >
        {value}
      </p>
      <div className="h-0.5 rounded-full bg-[var(--glass-tray-bg)] overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${percent}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Project list
// ---------------------------------------------------------------------------

export function MonitoringProjectList({
  overview,
  loading,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
}) {
  const { t } = useDashboardI18n();
  const projects = overview?.projects ?? [];

  return (
    <Panel>
      <PanelHeader
        title={t("Project metrics")}
        subtitle={t("CPU, memory, pods, and restarts grouped by project.")}
      />

      {loading && (
        <div className="flex items-center justify-center py-10 text-sm text-neutral-400">
          {t("Loading projects…")}
        </div>
      )}

      {!loading && projects.length === 0 && (
        <div className="flex items-center justify-center py-10 text-sm text-neutral-400">
          {t("No projects found.")}
        </div>
      )}

      <div 
        className="grid gap-4 max-h-180 overflow-y-auto pr-2 custom-scrollbar scroll-smooth"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "var(--dashboard-border) transparent",
        }}
      >
        {projects.map((project) => {
          const tone = projectStatusTone(project);
          const kindConfig = getProjectKindConfig(project.kind);
          const iconColor = tone.alert ? tone.color : kindConfig.color;

          const podsPercent = Math.min(
            (project.runningPods / Math.max(project.totalPods, 1)) * 100,
            100,
          );
          const cpuPercent = Math.min((project.cpuCores / 0.5) * 100, 100);
          const memPercent = Math.min(
            (project.memoryBytes / 1024 / 1024 / 1024) * 100,
            100,
          );
          const restartPercent = Math.min(
            (project.restartsLastHour / 5) * 100,
            100,
          );

          return (
            <div
              key={project.id}
              className="transition-all"
              style={{
                ...workspaceSurfaceStyle(),
                padding: "16px",
                ...(tone.alert
                  ? {
                      borderColor: "rgba(248,113,113,0.3)",
                      background: "rgba(248,113,113,0.02)",
                      boxShadow: "none",
                    }
                  : {}),
              }}
            >
              {/* Project header */}
              <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ 
                      background: `${iconColor}18`, 
                      color: iconColor,
                      border: `1px solid ${iconColor}30`
                    }}
                  >
                    <kindConfig.icon size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {project.name}
                    </p>
                    <p className="text-sm font-semibold text-neutral-400 mt-0.5">
                      {t(kindConfig.label)} · {project.namespace}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-1.5 text-sm font-semibold"
                    style={{ color: tone.color }}
                  >
                    <StatusDot color={tone.color} />
                    {t(tone.label)}
                  </div>
                  <Link
                    href={`/project/${project.id}/analytics`}
                    className="a8s-btn-glass text-xs px-3 h-8 no-underline"
                  >
                    {t("View")}
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>

              {/* Metric cells */}
              <div className="a8s-stagger grid grid-cols-2 sm:grid-cols-4 gap-2">
                <ProjectMetricCell
                  label="Pods"
                  value={`${project.runningPods} / ${project.totalPods}`}
                  color={tone.alert ? tone.color : "#60a5fa"}
                  percent={podsPercent}
                />
                <ProjectMetricCell
                  label="CPU"
                  value={formatCpu(project.cpuCores)}
                  color={tone.alert ? tone.color : kindConfig.color}
                  percent={cpuPercent}
                />
                <ProjectMetricCell
                  label="Memory"
                  value={formatBytes(project.memoryBytes)}
                  color={tone.alert ? tone.color : "#b877d9"}
                  percent={memPercent}
                />
                <ProjectMetricCell
                  label={t("Restarts 1h")}
                  value={compactNumber(project.restartsLastHour)}
                  color={project.restartsLastHour > 0 ? "#fb7185" : "#22c55e"}
                  percent={restartPercent}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Hero metrics (large number + background chart)
// ---------------------------------------------------------------------------

function HeroMetricCard({
  label,
  value,
  points,
  color,
  loading,
  kind = "area",
}: {
  label: string;
  value: string;
  points: MonitoringMetricPoint[];
  color: string;
  loading?: boolean;
  kind?: SparkKind;
}) {
  const { t } = useDashboardI18n();
  const data = points.map((p) => ({ time: p.timestamp, value: p.value }));
  const gradientId = `hero-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div
      className="relative overflow-hidden min-h-48 flex flex-col justify-between"
      style={{
        ...workspaceSurfaceStyle(),
        padding: "20px",
      }}
    >
      <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 z-10 relative">
        {t(label)}
      </p>

      <p
        className="text-5xl font-medium tabular-nums z-10 relative leading-none"
        style={{ color, letterSpacing: "-0.02em" }}
      >
        {loading ? "…" : value}
      </p>

      {/* Background chart */}
      <div className="absolute inset-x-0 bottom-0 h-28 z-0 opacity-60">
        <ResponsiveContainer width="100%" height="100%">
          {kind === "bar" ? (
            <BarChart
              data={data}
              margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            >
              <Bar
                dataKey="value"
                fill={color}
                radius={[2, 2, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          ) : kind === "line" ? (
            <LineChart
              data={data}
              margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            >
              <Line
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          ) : (
            <AreaChart
              data={data}
              margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                  <stop offset="100%" stopColor={color} stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MonitoringHeroMetrics({
  overview,
  loading,
  detailsLoading = false,
}: {
  overview: MonitoringOverviewRecord | null;
  loading: boolean;
  detailsLoading?: boolean;
}) {
  const { t } = useDashboardI18n();
  const metrics: MonitoringNamespaceMetrics | null =
    overview?.namespaceMetrics ?? null;

  return (
    <div className="a8s-stagger grid grid-cols-2 lg:grid-cols-4 gap-3">
      <HeroMetricCard
        label={t("Pod count")}
        value={compactNumber(metrics?.runningPods)}
        points={namespaceSeries(overview, "runningPods")}
        color="#22c55e"
        loading={loading}
        kind="bar"
      />
      <HeroMetricCard
        label={t("CPU usage")}
        value={formatCpu(metrics?.cpuCores)}
        points={namespaceSeries(overview, "cpuCores")}
        color="#378ADD"
        loading={loading || detailsLoading}
        kind="area"
      />
      <HeroMetricCard
        label={t("Memory usage")}
        value={formatBytes(metrics?.memoryBytes)}
        points={namespaceSeries(overview, "memoryBytes")}
        color="#b877d9"
        loading={loading || detailsLoading}
        kind="area"
      />
      <HeroMetricCard
        label={t("Network in")}
        value={`${formatBytes(metrics?.networkReceiveBytesPerSecond)}/s`}
        points={namespaceSeries(overview, "networkReceiveBytesPerSecond")}
        color="#f2cc0c"
        loading={loading || detailsLoading}
        kind="line"
      />
    </div>
  );
}
