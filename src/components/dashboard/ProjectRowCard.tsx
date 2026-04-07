import {
  ArrowUpRight,
  FolderKanban,
  GitBranch,
  GitCommitHorizontal,
  Globe2,
  Rocket,
} from "lucide-react";
import Link from "next/link";
import type { DeploymentProject } from "@/data/deployments/deployment-types";
import {
  getRepositoryProviderLabel,
  getStatusPalette,
} from "@/data/deployments/deployment-data";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { fontWeights, typography } from "@/styles/typography";

export function ProjectRowCard({ project }: { project: DeploymentProject }) {
  const latestDeployment = project.deployments[0];
  const activeDeployment =
    project.deployments.find((deployment) => deployment.isCurrent) ||
    project.deployments.find((deployment) => deployment.environment === "Production") ||
    latestDeployment;
  const status = getStatusPalette(activeDeployment.status);

  return (
    <Link
      href={`/project/${project.id}`}
      style={{
        display: "grid",
        gap: 12,
        padding: "13px 14px",
        borderRadius: 18,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 12px 24px var(--dashboard-shadow)",
        textDecoration: "none",
        color: "inherit",
        userSelect: "text",
        WebkitUserSelect: "text",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 12,
          alignItems: "center",
        }}
      >
        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <h2
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 16,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {project.name}
            </h2>

            <span
              style={{
                minHeight: 30,
                padding: "0 12px",
                borderRadius: 999,
                border: `1px solid ${status.border}`,
                background: status.background,
                color: status.text,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "fit-content",
                ...typography.caption,
                fontWeight: fontWeights.bold,
                lineHeight: 1,
                flexShrink: 0,
                fontSize: 11,
              }}
            >
              {status.label}
            </span>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              minWidth: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            <span
              style={{
                display: "inline-flex",
              }}
            >
              <RepoProviderMark provider={project.repoProvider} compact />
            </span>
            <div style={{ display: "grid", gap: 3, minWidth: 0 }}>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-text)",
                  fontSize: 13,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {project.repo}
              </span>
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  fontSize: 11,
                }}
              >
                {getRepositoryProviderLabel(project.repoProvider)}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              fontSize: 13,
            }}
          >
            <Globe2 size={15} color="var(--dashboard-muted)" />
            <span
              style={{
                minWidth: 0,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {project.domain}
            </span>
          </span>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              ...typography.caption,
              color: "var(--dashboard-muted)",
              fontSize: 11,
            }}
          >
            Latest deploy {latestDeployment.createdAt}
          </span>
        </div>

        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              fontSize: 13,
            }}
          >
            <GitBranch size={15} color="var(--dashboard-muted)" />
            <span
              style={{
                minWidth: 0,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {activeDeployment.branch}
            </span>
          </span>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
              fontSize: 13,
            }}
          >
            <GitCommitHorizontal size={15} color="var(--dashboard-muted)" />
            <span
              style={{
                minWidth: 0,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {activeDeployment.commit} {activeDeployment.message}
            </span>
          </span>
        </div>

        <div
          style={{
            display: "grid",
            justifyItems: "end",
            gap: 6,
            minWidth: 132,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
              justifyContent: "flex-end",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
                minHeight: 26,
                padding: "0 10px",
                borderRadius: 999,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                ...typography.caption,
                lineHeight: 1,
                fontSize: 11,
              }}
            >
              <FolderKanban size={13} />
              {project.deployments.length}
            </span>

            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
                minHeight: 26,
                padding: "0 10px",
                borderRadius: 999,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                ...typography.caption,
                lineHeight: 1,
                fontSize: 11,
              }}
            >
              <Rocket size={13} />
              {activeDeployment.environment}
            </span>
          </div>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              color: "var(--dashboard-muted)",
              ...typography.caption,
              fontSize: 11,
            }}
          >
            Open project
            <ArrowUpRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
