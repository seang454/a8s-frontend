import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ProjectVersionRow } from "@/components/projects/ProjectVersionRow";
import type {
  DeploymentProject,
  ProjectDeployment,
} from "@/data/deployments/deployment-data";

function SummaryChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span className="min-h-8.5 rounded-full inline-flex items-center justify-center gap-2 type-body-sm"
      style={{
        padding: "0 12px",
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        lineHeight: 1,
      }}
    >
      <strong className="weight-bold"
        style={{
          color: "var(--dashboard-text)",
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}

export function ProjectDeploymentsPageContent({
  project,
  projectHistory,
  currentDeployment,
}: {
  project: DeploymentProject;
  projectHistory: ProjectDeployment[];
  currentDeployment: ProjectDeployment;
}) {
  const environmentCount = new Set(projectHistory.map((deployment) => deployment.environment)).size;

  return (
    <section className="grid gap-4.5 w-full" style={{ marginTop: 20 }}>
      <div className="flex items-center justify-between gap-3 flex-wrap"
      >
        <div className="flex gap-2.5 flex-wrap">
          <SummaryChip label="versions" value={String(projectHistory.length)} />
          <SummaryChip label="environments" value={String(environmentCount)} />
          <SummaryChip label="current" value={currentDeployment.id} />
        </div>

        <Link className="min-h-9.5 rounded-full no-underline inline-flex items-center gap-2 type-body-sm weight-semibold"
          href={`/project/${project.id}`}
          style={{
            padding: "0 14px",
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-text)",
          }}
        >
          Overview
          <ArrowUpRight size={14} />
        </Link>
      </div>

      <article className="grid gap-2.5 p-4.5 rounded-5.5"
        style={{
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow: "0 16px 32px var(--dashboard-shadow)",
        }}
      >
        {projectHistory.map((deployment, index) => (
          <ProjectVersionRow
            key={deployment.id}
            deployment={deployment}
            versionLabel={`v1.2.${Math.max(projectHistory.length - index - 1, 0)}`}
            isCurrent={deployment.id === currentDeployment.id}
          />
        ))}
      </article>
    </section>
  );
}
