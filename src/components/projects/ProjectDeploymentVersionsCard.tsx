import { Rows3 } from "lucide-react";
import Link from "next/link";
import type { DeploymentProject, ProjectDeployment } from "@/data/deployments/deployment-data";
import { ProjectVersionRow } from "@/components/projects/ProjectVersionRow";

export function ProjectDeploymentVersionsCard({
  project,
  projectHistory,
  productionDeployment,
}: {
  project: DeploymentProject;
  projectHistory: ProjectDeployment[];
  productionDeployment: ProjectDeployment;
}) {
  return (
    <article className="grid gap-3.5 p-4.5 rounded-[20px]"
      id="deployment-versions"
      style={{
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap"
      >
        <h3 className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Deployment Versions
        </h3>
        <div className="flex items-center gap-2.5 flex-wrap"
        >
          <span className="min-h-7.5 rounded-full inline-flex items-center justify-center type-body-sm weight-bold"
            style={{
              padding: "0 10px",
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted-strong)",
              lineHeight: 1,
            }}
          >
            {projectHistory.length} versions
          </span>
          <Link className="min-h-[34px] rounded-[10px] no-underline inline-flex items-center gap-2 type-body-sm weight-semibold"
            href={`/project/${project.id}/deployments`}
            style={{
              padding: "0 12px",
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
            }}
          >
            <Rows3 size={14} />
            View all
          </Link>
        </div>
      </div>

      <div className="grid gap-2.5">
        {projectHistory.map((deployment, index) => (
          <ProjectVersionRow
            key={deployment.id}
            deployment={deployment}
            versionLabel={`v1.2.${Math.max(projectHistory.length - index - 1, 0)}`}
            isCurrent={deployment.id === productionDeployment.id}
            compact
          />
        ))}
      </div>
    </article>
  );
}
