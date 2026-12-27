"use client";

import { useEffect, useMemo, useState } from "react";
import { ServerCrash } from "lucide-react";
import { fetchMonitoringOverview } from "@/lib/monitoring-client";
import type { MonitoringOverviewRecord } from "@/types/monitoring";
import {
  MonitoringProfilesPanel,
  MonitoringTracesPanel,
} from "@/components/dashboard/workspace-pages/MonitoringObservabilityPanels";
import {
  MonitoringAlertsPanel,
  MonitoringCentralizedLogsPanel,
  type MonitoringPillarTab,
} from "@/components/dashboard/workspace-pages/MonitoringTelemetryDeck";
import { MonitoringChartsDashboard } from "@/components/dashboard/workspace-pages/MonitoringChartsDashboard";
import { useMonitoringWebSocket } from "@/hooks/useMonitoringWebSocket";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function MonitoringPageContent() {
  const { t } = useDashboardI18n();
  const [activeTab, setActiveTab] = useState<MonitoringPillarTab>("metrics");
  const [selectedCluster, setSelectedCluster] = useState<string>("all");
  const [correlatedTraceId, setCorrelatedTraceId] = useState<string>("");
  const [overview, setOverview] = useState<MonitoringOverviewRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMonitoring() {
      setDetailsLoading(true);
      const result = await fetchMonitoringOverview({
        includeSeries: false,
        includeProjects: false,
        includeNamespaceDetails: false,
        cluster: selectedCluster,
      });
      if (cancelled) {
        return;
      }

      if (result.ok && result.data) {
        setOverview(result.data);
        setError(null);
        setLoading(false);

        const detailResult = await fetchMonitoringOverview({
          includeSeries: true,
          includeProjects: true,
          includeNamespaceDetails: true,
          cluster: selectedCluster,
        });
        if (cancelled) {
          return;
        }

        if (detailResult.ok && detailResult.data) {
          setOverview(detailResult.data);
        } else {
          console.warn(
            "Could not load detailed monitoring metrics",
            detailResult.message,
          );
        }
        setDetailsLoading(false);
      } else {
        setOverview(null);
        setError(result.message || "Could not load monitoring metrics.");
        setLoading(false);
        setDetailsLoading(false);
      }
    }

    void loadMonitoring();

    return () => {
      cancelled = true;
    };
  }, [selectedCluster]);

  useMonitoringWebSocket((newData) => {
    // Only update if the UI has loaded the detailed initial fetch successfully
    // or if the WS payload includes detailed metrics (projects array is populated).
    // The WS payload from backend sends details anyway if configured to do so.
    setOverview(newData);
    setError(null);
    setLoading(false);
  });

  const userNamespaces = useMemo(() => {
    const ns = new Set<string>();
    if (overview?.projects) {
      for (const item of overview.projects) {
        if (item.namespace) ns.add(item.namespace);
      }
    }
    return Array.from(ns);
  }, [overview]);

  return (
    <section className="grid w-full grid-cols-1 gap-6">
      <PageHeader
        title={t("Cluster monitoring")}
        description={t("Metrics, logs, traces, profiles and alerts for everything running in this workspace.")}
        actions={
          <Select value={selectedCluster} onValueChange={setSelectedCluster}>
            <SelectTrigger aria-label={t("Select Kubernetes cluster")} className="min-w-52 pl-4">
              <SelectValue placeholder={t("All Clusters")} />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="all">
                {t("All Clusters (")}{overview?.clusters?.length ?? 0})
              </SelectItem>
              {(overview?.clusters ?? []).map((c) => (
                <SelectItem key={c.cluster} value={c.cluster}>
                  {c.cluster} ({c.nodes} {c.nodes === 1 ? "node" : "nodes"})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <SegmentedControl
        label={t("Telemetry")}
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "metrics", label: t("Metrics") },
          { value: "logs", label: t("Logs") },
          { value: "traces", label: t("Traces") },
          { value: "profiles", label: t("Profiles") },
          { value: "alerts", label: t("Alerts") },
        ]}
        className="justify-self-start"
      />

      {activeTab === "logs" ? (
        <MonitoringCentralizedLogsPanel
          namespaces={userNamespaces}
          cluster={selectedCluster}
          initialTraceId={correlatedTraceId}
        />
      ) : activeTab === "traces" ? (
        <MonitoringTracesPanel
          namespaces={userNamespaces}
          cluster={selectedCluster}
          onInspectTraceLogs={(tid) => {
            setCorrelatedTraceId(tid);
            setActiveTab("logs");
          }}
        />
      ) : activeTab === "profiles" ? (
        <MonitoringProfilesPanel namespaces={userNamespaces} />
      ) : activeTab === "alerts" ? (
        <MonitoringAlertsPanel
          namespaces={userNamespaces}
          cluster={selectedCluster}
        />
      ) : loading && !overview ? (
        <div role="status" aria-label={t("Loading metrics")} className="grid grid-cols-1 gap-6">
          <div className="a8s-glass-card grid grid-cols-2 gap-6 rounded-2xl p-5 sm:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="grid grid-cols-1 gap-2.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-16" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {[0, 1].map((index) => (
              <div key={index} className="a8s-glass-card grid gap-5 rounded-2xl p-5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-52 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        error && !overview ? (
          <EmptyState
            framed
            tone="danger"
            icon={ServerCrash}
            title={t("Metrics are unavailable")}
            description={t(error)}
          />
        ) : (
          <MonitoringChartsDashboard overview={overview} />
        )
      )}
    </section>
  );
}
