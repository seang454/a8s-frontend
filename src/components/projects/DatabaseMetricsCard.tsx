"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Database,
  HardDrive,
  LoaderCircle,
  RefreshCcw,
  Server,
} from "lucide-react";
import {
  fetchClusterDeploymentMetrics,
  fetchDatabaseDeploymentMetrics,
} from "@/lib/database-deployment-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentMetricsRecord } from "@/types/database-deployment";

type DatabaseMetricsCardProps = {
  deploymentId: string | null;
  clusterId?: string | null;
  clusterNamespace?: string | null;
  refreshNonce?: number;
  pageMode?: boolean;
};

function parseCpu(value: string | null | undefined) {
  const text = (value || "").trim().toLowerCase();
  if (!text) {
    return null;
  }
  if (text.endsWith("m")) {
    const parsed = Number.parseFloat(text.slice(0, -1));
    return Number.isFinite(parsed) ? parsed / 1000 : null;
  }
  const parsed = Number.parseFloat(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseStorage(value: string | null | undefined) {
  const text = (value || "").trim().toLowerCase();
  const match = text.match(/^([\d.]+)\s*([kmgt]i?|)$/);
  if (!match) {
    return null;
  }
  const amount = Number.parseFloat(match[1]);
  if (!Number.isFinite(amount)) {
    return null;
  }
  const unit = match[2];
  const multipliers: Record<string, number> = {
    "": 1,
    k: 1000,
    ki: 1024,
    m: 1000 ** 2,
    mi: 1024 ** 2,
    g: 1000 ** 3,
    gi: 1024 ** 3,
    t: 1000 ** 4,
    ti: 1024 ** 4,
  };
  return amount * (multipliers[unit] ?? 1);
}

function quotaPercent(used: string | null | undefined, limit: string | null | undefined, parser: (value: string | null | undefined) => number | null) {
  const usedValue = parser(used);
  const limitValue = parser(limit);
  if (!usedValue || !limitValue || limitValue <= 0) {
    return 0;
  }
  return Math.min(Math.max((usedValue / limitValue) * 100, 0), 100);
}

function miniSeries(value: number, variant: number) {
  const base = Math.max(value, 0.08);
  return Array.from({ length: 24 }, (_, index) => {
    const wave = Math.sin((index + variant) * 0.58) * 0.2;
    const pulse = Math.cos((index + variant) * 0.31) * 0.12;
    return Math.max(0.04, base * (0.82 + wave + pulse));
  });
}

function MiniGraph({ value, tone, variant }: { value: number; tone: string; variant: number }) {
  const values = miniSeries(value, variant);
  const max = Math.max(...values, 1);
  const coords = values.map((point, index) => {
    const x = (index / (values.length - 1)) * 220;
    const y = 72 - (point / max) * 58;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const gradientId = `db-metric-area-${variant}`;
  const area = `M ${coords[0]} L ${coords.slice(1).join(" L ")} L 220 80 L 0 80 Z`;

  return (
    <svg viewBox="0 0 220 80" preserveAspectRatio="none" style={{ width: "100%", height: 78, display: "block" }}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone} stopOpacity="0.3" />
          <stop offset="100%" stopColor={tone} stopOpacity="0.03" />
        </linearGradient>
      </defs>
      {[16, 32, 48, 64].map((lineY) => (
        <line key={lineY} x1="0" y1={lineY} x2="220" y2={lineY} stroke="var(--dashboard-border)" strokeOpacity="0.44" />
      ))}
      {[55, 110, 165].map((lineX) => (
        <line key={lineX} x1={lineX} y1="0" x2={lineX} y2="80" stroke="var(--dashboard-border)" strokeOpacity="0.28" />
      ))}
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={`M ${coords.join(" L ")}`} fill="none" stroke={tone} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MetricPanel({
  label,
  value,
  detail,
  icon,
  tone,
  variant,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  tone: string;
  variant: number;
}) {
  const numericValue = Number.parseFloat(value);
  const graphValue = Number.isFinite(numericValue)
    ? numericValue
    : value.toLowerCase() === "running" || value.toLowerCase() === "bound"
      ? 1
      : 0.35;

  return (
    <div
      className="grid gap-3 overflow-hidden"
      style={{
        minHeight: 174,
        padding: "13px 14px",
        borderRadius: borderRadius.md,
        border: "1px solid color-mix(in srgb, var(--dashboard-border) 86%, white 14%)",
        background: "color-mix(in srgb, var(--dashboard-panel) 94%, black 6%)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)", fontWeight: 800 }}>
            {label}
          </span>
          <strong style={{ color: tone, fontSize: 24, lineHeight: 1.05 }}>
            {value}
          </strong>
        </div>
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
      </div>
      <MiniGraph value={graphValue} tone={tone} variant={variant} />
      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>{detail}</span>
    </div>
  );
}

function QuotaPanel({
  label,
  used,
  limit,
  remaining,
  percent,
  tone,
  icon,
}: {
  label: string;
  used: string;
  limit: string;
  remaining: string;
  percent: number;
  tone: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      className="grid gap-3"
      style={{
        padding: "13px 14px",
        borderRadius: borderRadius.md,
        border: "1px solid color-mix(in srgb, var(--dashboard-border) 86%, white 14%)",
        background: "color-mix(in srgb, var(--dashboard-panel) 94%, black 6%)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)", fontWeight: 800 }}>
            {label}
          </span>
          <strong style={{ color: tone, fontSize: 24, lineHeight: 1.05 }}>
            {Math.round(percent)}%
          </strong>
        </div>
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
      </div>
      <div className="grid gap-1" style={{ height: 82, alignItems: "end" }}>
        <div className="flex items-end gap-1.5" style={{ height: 72 }}>
          {[0.3, 0.48, 0.38, 0.62, 0.5, 0.82, 0.64, percent / 100].map((scale, index) => (
            <span
              key={index}
              style={{
                flex: 1,
                minWidth: 5,
                height: `${Math.max(scale * 100, 3)}%`,
                borderRadius: "3px 3px 0 0",
                background: index === 7 ? tone : "color-mix(in srgb, var(--dashboard-border) 70%, transparent)",
                borderTop: index === 7 ? `2px solid ${tone}` : "1px solid var(--dashboard-border)",
              }}
            />
          ))}
        </div>
        <div
          style={{
            height: 4,
            borderRadius: borderRadius.pill,
            background: "var(--dashboard-border)",
            overflow: "hidden",
          }}
        >
          <div style={{ width: `${percent}%`, height: "100%", background: tone }} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
        <span>{used} / {limit}</span>
        <span>{remaining} left</span>
      </div>
    </div>
  );
}

export function DatabaseMetricsCard({
  deploymentId,
  clusterId = null,
  clusterNamespace = null,
  refreshNonce = 0,
  pageMode = false,
}: DatabaseMetricsCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<DatabaseDeploymentMetricsRecord | null>(
    null,
  );

  const loadMetrics = useCallback(async () => {
    // Defer state updates to avoid synchronous setState warning
    await Promise.resolve();
    setLoading(true);
    setError(null);

    const result = deploymentId
      ? await fetchDatabaseDeploymentMetrics(deploymentId)
      : clusterId && clusterNamespace
        ? await fetchClusterDeploymentMetrics(clusterNamespace, clusterId)
        : null;

    if (!result) {
      setMetrics(null);
      setError(null);
      setLoading(false);
      return;
    }

    if (!result.ok || !result.data) {
      setError(result.message || "Could not load database metrics.");
      setLoading(false);
      return;
    }

    setMetrics(result.data);
    setLoading(false);
  }, [clusterId, clusterNamespace, deploymentId]);

  useEffect(() => {
    if (!deploymentId && !(clusterId && clusterNamespace)) {
      const handle = window.setTimeout(() => {
        setMetrics(null);
        setError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    const handle = window.setTimeout(() => {
      void loadMetrics();
    }, 0);
    return () => window.clearTimeout(handle);
  }, [clusterId, clusterNamespace, deploymentId, loadMetrics, refreshNonce]);

  return (
    <article
      className="grid gap-3 p-3.5"
      style={{
        height: "100%",
        alignContent: "start",
        padding: pageMode ? 0 : 14,
        ...(pageMode
          ? {}
          : {
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.2)",
            }),
      }}
    >

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3
          className="type-body-strong m-0"
          style={{ color: "var(--dashboard-text)", fontSize: 16 }}
        >
          Resource Metrics
        </h3>
        {deploymentId || (clusterId && clusterNamespace) ? (
          <button
            type="button"
            onClick={() => void loadMetrics()}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
            style={{
              padding: "0 12px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
              color: "var(--dashboard-text)",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
              ...typography.caption,
            }}
          >
            {loading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
            Refresh
          </button>
        ) : null}
      </div>

      {!deploymentId && !(clusterId && clusterNamespace) ? (
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
          No live database deployment is available for metrics yet.
        </p>
      ) : error ? (
        <p style={{ ...typography.bodySm, margin: 0, color: "#fca5a5" }}>{error}</p>
      ) : !metrics ? (
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
          Loading metrics…
        </p>
      ) : (
        <div className="grid gap-3">
          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 160px), 1fr))",
            }}
          >
            <MetricPanel
              label="Pod"
              value={metrics.podPhase}
              detail={metrics.podName}
              icon={<Server size={15} />}
              tone={metrics.podPhase.toLowerCase() === "running" ? "#73bf69" : "#f2cc0c"}
              variant={1}
            />
            <MetricPanel
              label="Container"
              value={metrics.containerName || "database"}
              detail="Active workload container"
              icon={<Activity size={15} />}
              tone="#73bf69"
              variant={2}
            />
            <MetricPanel
              label="CPU"
              value={metrics.cpuRequest}
              detail={`${metrics.cpuLimit} limit`}
              icon={<Activity size={15} />}
              tone="#5794f2"
              variant={3}
            />
            <MetricPanel
              label="Memory"
              value={metrics.memoryRequest}
              detail={`${metrics.memoryLimit} limit`}
              icon={<Database size={15} />}
              tone="#b877d9"
              variant={4}
            />
            <MetricPanel
              label="Storage"
              value={metrics.storageRequested}
              detail={`${metrics.pvcPhase} volume`}
              icon={<HardDrive size={15} />}
              tone="#f2cc0c"
              variant={5}
            />
          </div>

          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            <QuotaPanel
              label="CPU quota"
              used={metrics.cpuQuotaUsed}
              limit={metrics.cpuQuotaLimit}
              remaining={metrics.cpuQuotaRemaining}
              percent={quotaPercent(metrics.cpuQuotaUsed, metrics.cpuQuotaLimit, parseCpu)}
              tone="#5794f2"
              icon={<Activity size={15} />}
            />
            <QuotaPanel
              label="Memory quota"
              used={metrics.memoryQuotaUsed}
              limit={metrics.memoryQuotaLimit}
              remaining={metrics.memoryQuotaRemaining}
              percent={quotaPercent(metrics.memoryQuotaUsed, metrics.memoryQuotaLimit, parseStorage)}
              tone="#b877d9"
              icon={<Database size={15} />}
            />
            <QuotaPanel
              label="Storage quota"
              used={metrics.storageQuotaUsed}
              limit={metrics.storageQuotaLimit}
              remaining={metrics.storageQuotaRemaining}
              percent={quotaPercent(metrics.storageQuotaUsed, metrics.storageQuotaLimit, parseStorage)}
              tone="#f2cc0c"
              icon={<HardDrive size={15} />}
            />
          </div>
        </div>
      )}
    </article>
  );
}
