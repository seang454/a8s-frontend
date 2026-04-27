"use client";

import { useEffect, useState } from "react";
import { fetchLiveProjects } from "@/lib/live-project-client";
import type { LiveProjectListItemRecord } from "@/types/live-project";
import {
  MonitoringOverviewCards,
  MonitoringStatusList,
} from "@/components/dashboard/workspace-pages/MonitoringSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export function MonitoringPageContent() {
  const [projects, setProjects] = useState<LiveProjectListItemRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadProjects() {
      const result = await fetchLiveProjects();
      if (cancelled) {
        return;
      }

      if (result.ok && result.data) {
        setProjects(result.data);
      } else {
        setProjects([]);
      }
      setLoading(false);
    }

    void loadProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="grid gap-6 w-full">
      <WorkspacePageHeader
        title="Monitoring Overview"
        description="Watch deployment readiness, scan project status at a glance, and keep an eye on unhealthy workloads before they become incidents."
      />

      <MonitoringOverviewCards projects={projects} />
      <MonitoringStatusList projects={projects} loading={loading} />
    </section>
  );
}
