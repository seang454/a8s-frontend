"use client";

import { StatStrip } from "@/components/ui/stat-strip";
import type { NamespacePodRecord, ProjectLogOption } from "./LogsSections.types";
import { isRunningPod, isProblemPod } from "./LogsSections.helpers";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export default function LogsOverviewCards({
  loading,
  pods,
  projectOptions,
}: {
  loading: boolean;
  pods: NamespacePodRecord[];
  projectOptions?: ProjectLogOption[];
}) {
  const { t } = useDashboardI18n();
  const running = pods.filter(isRunningPod).length;
  const problems = pods.filter(isProblemPod).length;
  
  const databasePodNames = new Set<string>();
  if (projectOptions) {
    projectOptions.forEach((option) => {
      if (option.project.kind === "database" || option.project.kind === "dbcluster") {
        option.pods.forEach((p) => databasePodNames.add(p.name));
      }
    });
  }

  const database = pods.filter(p => 
    databasePodNames.has(p.name) ||
    p.name.includes('postgres') || 
    p.name.includes('mysql') || 
    p.name.includes('mongodb') || 
    p.name.includes('redis') || 
    p.name.includes('cassandra') || 
    p.name.includes('oracle') || 
    p.name.includes('sqlserver')
  ).length;

  const count = (value: number) => (loading && pods.length === 0 ? "—" : value);

  return (
    <StatStrip
      items={[
        { label: "Pods", value: count(pods.length) },
        { label: t("Running"), value: count(running) },
        { label: "Database", value: count(database) },
        {
          label: t("Needs attention"),
          value: count(problems),
          tone: problems > 0 ? "danger" : "default",
        },
      ]}
    />
  );
}
