import { Rows3 } from "lucide-react";
import Link from "next/link";
import type { DeploymentProject, ProjectDeployment } from "@/data/deployments/deployment-data";
import { fontWeights, typography } from "@/styles/typography";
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
    <article
      id="deployment-versions"
      style={{
        display: "grid",
        gap: 14,
        padding: "18px",
        borderRadius: 20,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <h3
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Deployment Versions
        </h3>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              minHeight: 30,
              padding: "0 10px",
              borderRadius: 999,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted-strong)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              ...typography.bodySm,
              fontWeight: fontWeights.bold,
              lineHeight: 1,
            }}
          >
            {projectHistory.length} versions
          </span>
          <Link
            href={`/project/${project.id}/deployments`}
            style={{
              minHeight: 34,
              padding: "0 12px",
              borderRadius: 10,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              ...typography.bodySm,
              fontWeight: fontWeights.semibold,
            }}
          >
            <Rows3 size={14} />
            View all
          </Link>
        </div>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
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
