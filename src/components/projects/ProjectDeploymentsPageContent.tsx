import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { DeploymentProject, ProjectDeployment } from "@/data/deployments/deployment-data";
import { fontWeights, typography } from "@/styles/typography";
import { ProjectVersionRow } from "@/components/projects/ProjectVersionRow";

function SummaryChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span
      style={{
        minHeight: 34,
        padding: "0 12px",
        borderRadius: 999,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        ...typography.bodySm,
        lineHeight: 1,
      }}
    >
      <strong
        style={{
          color: "var(--dashboard-text)",
          fontWeight: fontWeights.bold,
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
    <section
      style={{
        display: "grid",
        gap: 18,
        width: "100%",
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
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <SummaryChip label="versions" value={String(projectHistory.length)} />
          <SummaryChip label="environments" value={String(environmentCount)} />
          <SummaryChip label="current" value={currentDeployment.id} />
        </div>

        <Link
          href={`/project/${project.id}`}
          style={{
            minHeight: 38,
            padding: "0 14px",
            borderRadius: 12,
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
          Overview
          <ArrowUpRight size={14} />
        </Link>
      </div>

      <article
        style={{
          display: "grid",
          gap: 10,
          padding: "18px",
          borderRadius: 22,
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
