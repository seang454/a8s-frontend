"use client";

import { useEffect, useState } from "react";
import { fetchMonitoringOverview } from "@/lib/monitoring-client";
import type { MonitoringOverviewRecord } from "@/types/monitoring";
import {
  MonitoringClusterList,
  MonitoringNamespaceSummary,
  MonitoringOverviewCards,
  MonitoringProjectList,
} from "@/components/dashboard/workspace-pages/MonitoringSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export function MonitoringPageContent() {
  const [overview, setOverview] = useState<MonitoringOverviewRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMonitoring() {
      const result = await fetchMonitoringOverview();
      if (cancelled) {
        return;
      }

      if (result.ok && result.data) {
        setOverview(result.data);
        setError(null);
      } else {
        setOverview(null);
        setError(result.message || "Could not load monitoring metrics.");
      }
      setLoading(false);
    }

    void loadMonitoring();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="grid gap-6 w-full">
      <WorkspacePageHeader
        title="Monitoring Overview"
        description="Live namespace and project metrics from Thanos across the main and database clusters."
      />

      <MonitoringOverviewCards overview={overview} loading={loading} />
      <MonitoringClusterList overview={overview} loading={loading} error={error} />
      <MonitoringNamespaceSummary overview={overview} loading={loading} />
      <MonitoringProjectList overview={overview} loading={loading} />
    </section>
  );
}
