"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Database,
  HardDrive,
  LoaderCircle,
  RefreshCcw,
  Server,
} from "lucide-react";
import { fetchDatabaseDeploymentMetrics } from "@/lib/database-deployment-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentMetricsRecord } from "@/types/database-deployment";

type DatabaseMetricsCardProps = {
  deploymentId: string | null;
  refreshNonce?: number;
  pageMode?: boolean;
};

function MetricTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      className="grid gap-1.5 rounded-4"
      style={{
        padding: "13px 14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
      >
        {icon}
        {label}
      </span>
      <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
        {value}
      </span>
    </div>
  );
}

export function DatabaseMetricsCard({
  deploymentId,
  refreshNonce = 0,
  pageMode = false,
}: DatabaseMetricsCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<DatabaseDeploymentMetricsRecord | null>(
    null,
  );

  async function loadMetrics(activeDeploymentId: string) {
    // Defer state updates to avoid synchronous setState warning
    await Promise.resolve();
    setLoading(true);
    setError(null);

    const result = await fetchDatabaseDeploymentMetrics(activeDeploymentId);
    if (!result.ok || !result.data) {
      setError(result.message || "Could not load database metrics.");
      setLoading(false);
      return;
    }

    setMetrics(result.data);
    setLoading(false);
  }

  useEffect(() => {
    if (!deploymentId) {
      const handle = window.setTimeout(() => {
        setMetrics(null);
        setError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    const handle = window.setTimeout(() => {
      void loadMetrics(deploymentId);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [deploymentId, refreshNonce]);

  return (
    <article
      className="grid gap-3.5 p-4.5"
      style={{
        height: "100%",
        alignContent: "start",
        padding: pageMode ? 0 : 18,
        ...(pageMode
          ? {}
          : {
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 16px 32px var(--dashboard-shadow)",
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
        {deploymentId ? (
          <button
            type="button"
            onClick={() => void loadMetrics(deploymentId)}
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

      {!deploymentId ? (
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
        <div
          className="grid gap-2.5"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          }}
        >
          <MetricTile
            label="Pod"
            value={`${metrics.podName} · ${metrics.podPhase}`}
            icon={<Server size={14} />}
          />
          <MetricTile
            label="Restarts"
            value={String(metrics.restartCount ?? 0)}
            icon={<Activity size={14} />}
          />
          <MetricTile
            label="CPU"
            value={`${metrics.cpuRequest} req · ${metrics.cpuLimit} lim`}
            icon={<Activity size={14} />}
          />
          <MetricTile
            label="CPU Quota"
            value={`${metrics.cpuQuotaUsed} / ${metrics.cpuQuotaLimit} · ${metrics.cpuQuotaRemaining} left`}
            icon={<Activity size={14} />}
          />
          <MetricTile
            label="Memory"
            value={`${metrics.memoryRequest} req · ${metrics.memoryLimit} lim`}
            icon={<Database size={14} />}
          />
          <MetricTile
            label="Memory Quota"
            value={`${metrics.memoryQuotaUsed} / ${metrics.memoryQuotaLimit} · ${metrics.memoryQuotaRemaining} left`}
            icon={<Database size={14} />}
          />
          <MetricTile
            label="Storage"
            value={`${metrics.storageRequested} requested · ${metrics.pvcPhase}`}
            icon={<HardDrive size={14} />}
          />
          <MetricTile
            label="Storage Quota"
            value={`${metrics.storageQuotaUsed} / ${metrics.storageQuotaLimit} · ${metrics.storageQuotaRemaining} left`}
            icon={<HardDrive size={14} />}
          />
        </div>
      )}
    </article>
  );
}
