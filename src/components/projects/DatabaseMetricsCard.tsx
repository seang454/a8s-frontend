"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCcw, ServerCrash } from "lucide-react";
import {
  fetchClusterDeploymentMetrics,
  fetchDatabaseDeploymentMetrics,
} from "@/lib/database-deployment-client";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { DatabaseDeploymentMetricsRecord, DatabaseServerUsage } from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type DatabaseMetricsCardProps = {
  deploymentId: string | null;
  clusterId?: string | null;
  clusterNamespace?: string | null;
  refreshNonce?: number;
  pageMode?: boolean;
};

const GIB = 1024 ** 3;

function cores(value: number) {
  return value < 1 ? `${Math.round(value * 1000)}m` : `${Number(value.toFixed(2))}`;
}

function bytes(value: number) {
  return value >= GIB ? `${Number((value / GIB).toFixed(1))} GiB` : `${Math.round(value / 1024 ** 2)} MiB`;
}

function UsageMeter({
  label,
  used,
  limit,
  format,
}: {
  label: string;
  used: number | null;
  limit: number | null;
  format: (value: number) => string;
}) {
  const { t } = useDashboardI18n();
  const percent = used != null && limit ? Math.min((used / limit) * 100, 100) : null;
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
        <span className="text-muted">{label}</span>
        <span className="font-medium tabular-nums text-content">
          {used == null
            ? limit ? t("Not measured, limit {0}", [format(limit)]) : t("Not measured")
            : limit ? t("{0} of {1}", [format(used), format(limit)]) : format(used)}
        </span>
      </div>
      {percent == null ? null : (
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
              percent >= 90 ? "bg-(--danger-fg)" : percent >= 75 ? "bg-(--warning-fg)" : "bg-(--primary-fill)",
            )}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

function ServerUsage({ server }: { server: DatabaseServerUsage }) {
  const { t } = useDashboardI18n();
  return (
    <section aria-label={server.name} className="grid gap-4 p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h4 className="m-0 text-sm font-semibold text-content [overflow-wrap:anywhere]">{server.name}</h4>
        <span className={cn("text-[13px]", server.ready ? "text-(--success-fg)" : "text-(--warning-fg)")}>
          {t(server.ready ? "Ready" : "Not ready")}
        </span>
        <span className="text-[13px] tabular-nums text-muted">{t("{0} restarts", [String(server.restarts)])}</span>
      </div>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-3">
        <UsageMeter label="CPU" used={server.cpuUsed} limit={server.cpuLimit} format={cores} />
        <UsageMeter label={t("Memory")} used={server.memoryUsed} limit={server.memoryLimit} format={bytes} />
        <UsageMeter label={t("Disk")} used={server.diskUsed} limit={server.diskSize} format={bytes} />
      </div>
    </section>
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
      ) : metrics?.servers.length === 0 ? (
        <EmptyState compact title={t("No metrics yet")} description={t("The database does not run on the cluster.")} />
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
        <div className="grid divide-y divide-(--app-border)">
          {metrics.servers.map((server) => (
            <ServerUsage key={server.name} server={server} />
          ))}
        </div>
      )}
    </article>
  );
}
