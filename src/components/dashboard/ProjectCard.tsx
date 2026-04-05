import { FolderKanban, GitBranch, GitCommitHorizontal, Globe2, Rocket } from "lucide-react";
import Link from "next/link";
import type { DeploymentProject } from "@/data/deployments/deployment-types";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import { fontWeights, typography } from "@/styles/typography";

export function ProjectCard({ project }: { project: DeploymentProject }) {
  const latestDeployment = project.deployments[0];
  const productionDeployment =
    project.deployments.find((deployment) => deployment.environment === "Production") ||
    latestDeployment;
  const status = getStatusPalette(productionDeployment.status);

  return (
    <Link
      href={`/project/${project.id}`}
      style={{
        display: "grid",
        gap: 18,
        padding: "22px",
        borderRadius: 22,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 34px var(--dashboard-shadow)",
        textDecoration: "none",
        transition: "transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease",
        cursor: "pointer",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
          <h2
            style={{
              ...typography.bodyStrong,
              margin: 0,
              color: "var(--dashboard-text)",
              fontSize: 20,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {project.name}
          </h2>
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
            }}
          >
            {project.repo}
          </span>
        </div>

        <span
          style={{
            height: 40,
            padding: "0 16px",
            borderRadius: 999,
            border: `1px solid ${status.border}`,
            background: status.background,
            color: status.text,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "fit-content",
            ...typography.caption,
            fontWeight: fontWeights.bold,
            letterSpacing: "0.04em",
            flexShrink: 0,
            lineHeight: 1,
            textAlign: "center",
          }}
        >
          {status.label}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <Globe2 size={16} color="var(--dashboard-muted)" />
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {project.domain}
          </span>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <GitBranch size={16} color="var(--dashboard-muted)" />
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {productionDeployment.branch}
          </span>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <GitCommitHorizontal size={16} color="var(--dashboard-muted)" />
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {productionDeployment.commit} {productionDeployment.message}
          </span>
        </div>
      </div>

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
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            minHeight: 32,
            padding: "0 12px",
            borderRadius: 999,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-text)",
            ...typography.bodySm,
            fontWeight: fontWeights.medium,
            lineHeight: 1,
          }}
        >
          <FolderKanban size={14} />
          {project.deployments.length} deployments
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            minHeight: 32,
            padding: "0 12px",
            borderRadius: 999,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-text)",
            ...typography.bodySm,
            fontWeight: fontWeights.medium,
            lineHeight: 1,
          }}
        >
          <Rocket size={14} />
          {productionDeployment.environment}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
        }}
      >
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
          }}
        >
          Latest deploy {latestDeployment.createdAt}
        </span>
      </div>
    </Link>
  );
}
