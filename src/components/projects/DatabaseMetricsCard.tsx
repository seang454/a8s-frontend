"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCcw, ServerCrash } from "lucide-react";
import {
  fetchClusterDeploymentMetrics,
  fetchDatabaseDeploymentMetrics,
} from "@/lib/database-deployment-client";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { DatabaseDeploymentMetricsRecord } from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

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

function QuotaMeter({
  label,
  used,
  limit,
  remaining,
  percent,
}: {
  label: string;
  used: string;
  limit: string;
  remaining: string;
  percent: number;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-muted">{label}</span>
        <span className="font-medium tabular-nums text-content">
          {used} / {limit}
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-1.5 overflow-hidden rounded-full bg-(--app-surface-strong)"
      >
        <div
          className={cn(
            "h-full rounded-full",
            percent >= 90
              ? "bg-(--danger-fg)"
              : percent >= 75
                ? "bg-(--warning-fg)"
                : "bg-(--primary-fill)",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-muted">
        {remaining} {t("left")}
      </span>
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
  const { t } = useDashboardI18n();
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

  const hasTarget = Boolean(deploymentId || (clusterId && clusterNamespace));

  return (
    <article className={cn("a8s-glass-card overflow-hidden rounded-2xl", !pageMode && "h-full")}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
        <h3 className="m-0 text-[15px] font-semibold text-content">{t("Resource Metrics")}</h3>
        {hasTarget ? (
          <button
            type="button"
            onClick={() => void loadMetrics()}
            disabled={loading}
            className="a8s-btn-glass h-9 px-4 text-[13px]"
          >
            <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
            {t("Refresh")}
          </button>
        ) : null}
      </div>

      {!hasTarget ? (
        <EmptyState
          compact
          title={t("No metrics yet")}
          description={t("No live database deployment is available for metrics yet.")}
        />
      ) : error ? (
        <EmptyState
          compact
          tone="danger"
          icon={ServerCrash}
          title={t("Metrics are unavailable")}
          description={t(error)}
        />
      ) : !metrics ? (
        <div role="status" aria-label={t("Loading metrics…")} className="grid grid-cols-2 gap-6 p-5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="grid grid-cols-1 gap-2.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-5 p-5 md:grid-cols-3 xl:grid-cols-5">
            {[
              { label: "Pod", value: metrics.podPhase, detail: metrics.podName },
              { label: "Container", value: metrics.containerName || "database" },
              { label: "CPU", value: metrics.cpuRequest, detail: t("{0} limit", [metrics.cpuLimit]) },
              { label: t("Memory"), value: metrics.memoryRequest, detail: t("{0} limit", [metrics.memoryLimit]) },
              { label: t("Storage"), value: metrics.storageRequested, detail: metrics.pvcPhase },
            ].map((stat) => (
              <div key={stat.label} className="min-w-0">
                <dt className="text-xs text-muted">{stat.label}</dt>
                <dd className="m-0 mt-0.5 truncate text-[15px] font-semibold tabular-nums text-content" title={stat.value}>
                  {stat.value}
                </dd>
                {stat.detail ? (
                  <dd className="m-0 mt-0.5 truncate text-xs text-muted" title={stat.detail}>
                    {stat.detail}
                  </dd>
                ) : null}
              </div>
            ))}
          </dl>
          <div className="grid gap-x-8 gap-y-5 border-t border-(--app-border) p-5 md:grid-cols-3">
            <QuotaMeter
              label={t("CPU quota")}
              used={metrics.cpuQuotaUsed}
              limit={metrics.cpuQuotaLimit}
              remaining={metrics.cpuQuotaRemaining}
              percent={quotaPercent(metrics.cpuQuotaUsed, metrics.cpuQuotaLimit, parseCpu)}
            />
            <QuotaMeter
              label={t("Memory quota")}
              used={metrics.memoryQuotaUsed}
              limit={metrics.memoryQuotaLimit}
              remaining={metrics.memoryQuotaRemaining}
              percent={quotaPercent(metrics.memoryQuotaUsed, metrics.memoryQuotaLimit, parseStorage)}
            />
            <QuotaMeter
              label={t("Storage quota")}
              used={metrics.storageQuotaUsed}
              limit={metrics.storageQuotaLimit}
              remaining={metrics.storageQuotaRemaining}
              percent={quotaPercent(metrics.storageQuotaUsed, metrics.storageQuotaLimit, parseStorage)}
            />
          </div>
        </>
      )}
    </article>
  );
}
