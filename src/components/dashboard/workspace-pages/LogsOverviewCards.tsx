import { Server, CheckCircle2, Database, CircleAlert } from "lucide-react";
import { WorkspaceMetricCard } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import type { NamespacePodRecord, ProjectLogOption } from "./LogsSections.types";
import { isRunningPod, isProblemPod } from "./LogsSections.helpers";

export default function LogsOverviewCards({
  loading,
  pods,
  projectOptions,
}: {
  loading: boolean;
  pods: NamespacePodRecord[];
  projectOptions?: ProjectLogOption[];
}) {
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

  return (
    <div
      className="grid gap-3"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))",
      }}
    >
      <WorkspaceMetricCard
        label="Pods"
        value={loading && pods.length === 0 ? "0" : pods.length}
        tone="var(--dashboard-text)"
        icon={Server}
        compact
      />
      <WorkspaceMetricCard
        label="Running"
        value={loading && pods.length === 0 ? "0" : running}
        tone="#45d0bd"
        icon={CheckCircle2}
        compact
      />
      <WorkspaceMetricCard
        label="Database"
        value={loading && pods.length === 0 ? "0" : database}
        tone="var(--dashboard-accent)"
        icon={Database}
        compact
      />
      <WorkspaceMetricCard
        label="Needs attention"
        value={loading && pods.length === 0 ? "0" : problems}
        tone={problems > 0 ? "#ff6b6b" : "var(--dashboard-muted)"}
        icon={CircleAlert}
        compact
      />
    </div>
  );
}
