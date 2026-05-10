"use client";

import { useEffect, useState } from "react";
import { fetchMonitoringOverview } from "@/lib/monitoring-client";
import type { MonitoringOverviewRecord } from "@/types/monitoring";
import {
  MonitoringNamespaceSummary,
  MonitoringOverviewCards,
  MonitoringProjectList,
} from "@/components/dashboard/workspace-pages/MonitoringSections";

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

  return (
    <section className="grid gap-5 w-full">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground m-0">
          Workspace Monitoring
        </h1>
        <p className="text-sm text-muted-foreground m-0">
          Live health, resource usage, and project metrics for your workspace.
        </p>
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
