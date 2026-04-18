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
import { borderRadius } from "@/styles/border";

export function ProjectRowCard({ project }: { project: DeploymentProject }) {
  const latestDeployment = project.deployments[0];
  const activeDeployment =
    project.deployments.find((deployment) => deployment.isCurrent) ||
    project.deployments.find(
      (deployment) => deployment.environment === "Production",
    ) ||
    latestDeployment;
  const status = getStatusPalette(activeDeployment.status);

  return (
    <Link
      className="grid gap-3 no-underline select-text"
      href={`/project/${project.id}`}
      style={{
        borderRadius: borderRadius.lg,
        padding: "13px 14px",
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow:
          "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
        color: "inherit",
        WebkitUserSelect: "text",
      }}
    >
      <div
        className="grid gap-3 items-center"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
        }}
      >
        <div className="grid gap-2 min-w-0">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2
              className="type-body-strong m-0 overflow-hidden"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 16,
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {project.name}
            </h2>

            <span
              className="min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
              style={{
                padding: "0 12px",
                border: `1px solid ${status.border}`,
                background: status.background,
                color: status.text,
                width: "fit-content",
                lineHeight: 1,
                flexShrink: 0,
                fontSize: 11,
              }}
            >
              {status.label}
            </span>
          </div>

          <div
            className="inline-flex items-center gap-2.5 min-w-0"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            <span className="inline-flex">
              <RepoProviderMark provider={project.repoProvider} compact />
            </span>
            <div className="grid gap-0.75 min-w-0">
              <span
                className="type-body-sm overflow-hidden"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 13,
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {project.repo}
              </span>
              <span
                className="type-caption"
                style={{
                  color: "var(--dashboard-muted)",
                  fontSize: 11,
                }}
              >
                {getRepositoryProviderLabel(project.repoProvider)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-2 min-w-0">
          <span
            className="inline-flex items-center gap-2 min-w-0 type-body-sm"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 13,
            }}
          >
            <Globe2 size={15} color="var(--dashboard-muted)" />
            <span
              className="min-w-0 overflow-hidden"
              style={{
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {project.domain}
            </span>
          </span>

          <span
            className="inline-flex items-center gap-2 type-caption"
            style={{
              color: "var(--dashboard-muted)",
              fontSize: 11,
            }}
          >
            Latest deploy {latestDeployment.createdAt}
          </span>
        </div>

        <div className="grid gap-2 min-w-0">
          <span
            className="inline-flex items-center gap-2 min-w-0 type-body-sm"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 13,
            }}
          >
            <GitBranch size={15} color="var(--dashboard-muted)" />
            <span
              className="min-w-0 overflow-hidden"
              style={{
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {activeDeployment.branch}
            </span>
          </span>

          <span
            className="inline-flex items-center gap-2 min-w-0 type-body-sm"
            style={{
              color: "var(--dashboard-muted)",
              fontSize: 13,
            }}
          >
            <GitCommitHorizontal size={15} color="var(--dashboard-muted)" />
            <span
              className="min-w-0 overflow-hidden"
              style={{
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {activeDeployment.commit} {activeDeployment.message}
            </span>
          </span>
        </div>

        <div className="grid justify-items-end gap-1.5 min-w-33">
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <span
              className="inline-flex items-center justify-center gap-1.75 min-h-6.5 rounded-full type-caption"
              style={{
                padding: "0 10px",
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                lineHeight: 1,
                fontSize: 11,
              }}
            >
              <FolderKanban size={13} />
              {project.deployments.length}
            </span>

            <span
              className="inline-flex items-center justify-center gap-1.75 min-h-6.5 rounded-full type-caption"
              style={{
                padding: "0 10px",
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                lineHeight: 1,
                fontSize: 11,
              }}
            >
              <Rocket size={13} />
              {activeDeployment.environment}
            </span>
          </div>

          <span
            className="inline-flex items-center gap-2 type-caption"
            style={{
              color: "var(--dashboard-muted)",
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
