"use client";

import { useEffect, useState } from "react";
import { fetchMonitoringOverview } from "@/lib/monitoring-client";
import type { MonitoringOverviewRecord } from "@/types/monitoring";
import {
  MonitoringNamespaceSummary,
  MonitoringOverviewCards,
  MonitoringProjectList,
} from "@/components/dashboard/workspace-pages/MonitoringSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useMonitoringWebSocket } from "@/hooks/useMonitoringWebSocket";

export function MonitoringPageContent() {
  const [overview, setOverview] = useState<MonitoringOverviewRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMonitoring() {
      const result = await fetchMonitoringOverview({
        includeSeries: false,
        includeProjects: false,
        includeNamespaceDetails: false,
      });
      if (cancelled) {
        return;
      }

      if (result.ok && result.data) {
        setOverview(result.data);
        setError(null);
        setLoading(false);
        setDetailsLoading(true);

        const detailResult = await fetchMonitoringOverview({
          includeSeries: true,
          includeProjects: true,
          includeNamespaceDetails: true,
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
      }
    }

    void loadMonitoring();

    return () => {
      cancelled = true;
    };
  }, []);

  useMonitoringWebSocket((newData) => {
    // Only update if the UI has loaded the detailed initial fetch successfully
    // or if the WS payload includes detailed metrics (projects array is populated).
    // The WS payload from backend sends details anyway if configured to do so.
    setOverview(newData);
    setError(null);
    setLoading(false);
  });

  return (
    <section className="grid gap-5 w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <WorkspacePageHeader
          title="Cluster monitoring"
          description="Track CPU, memory, and networking metrics across your database deployments, monolith apps, and microservice pods."
        />
        <div
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-(--dashboard-border) bg-white/5 shadow-sm"
          style={{ height: 36 }}
        >
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_#4ade80]" />
          <span className="type-caption font-bold tracking-wider uppercase" style={{ color: "var(--dashboard-text)", fontSize: 16 }}>
            Live Telemetry
          </span>
        </div>
      </div>

      <MonitoringOverviewCards
        overview={overview}
        loading={loading}
        detailsLoading={detailsLoading}
      />
      {error ? (
        <div
          className="type-body-sm"
          style={{
            padding: "12px 14px",
            borderRadius: 8,
            border: "1px solid rgba(220, 75, 36, 0.2)",
            background: "rgba(220, 75, 36, 0.08)",
            color: "#dc4b24",
          }}
        >
          {error}
        </div>
      ) : null}
      <MonitoringNamespaceSummary
        overview={overview}
        loading={loading}
        detailsLoading={detailsLoading}
      />
      <MonitoringProjectList overview={overview} loading={loading || detailsLoading} />
    </section>
  );
}
