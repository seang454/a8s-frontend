import { ArrowUpRight, Clock3, FolderKanban, GitBranch, GitCommitHorizontal } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectById, getStatusPalette } from "@/components/deployments/deployment-data";
import { fontWeights, typography } from "@/styles/typography";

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
        gap: 8,
        ...typography.bodySm,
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

export function generateStaticParams() {
  return ["project-1", "project-2", "project-3"].map((projectId) => ({
    projectId,
  }));
}

export default async function ProjectDeploymentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);

  if (!project) {
    notFound();
  }

  const projectHistory = [...project.deployments].sort((left, right) => {
    return new Date(right.createdAtIso).getTime() - new Date(left.createdAtIso).getTime();
  });
  const currentDeployment =
    project.deployments.find((deployment) => deployment.isCurrent) || projectHistory[0];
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
        {projectHistory.map((deployment, index) => {
          const status = getStatusPalette(deployment.status);
          const versionLabel = `v1.2.${Math.max(projectHistory.length - index - 1, 0)}`;

          return (
            <Link
              key={deployment.id}
              href={`/deployments/${deployment.id}`}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.2fr) minmax(140px, 0.6fr) minmax(220px, 0.9fr) auto",
                alignItems: "center",
                gap: 16,
                minHeight: 78,
                padding: "14px 16px",
                borderRadius: 18,
                border: "1px solid var(--dashboard-border)",
                background:
                  deployment.id === currentDeployment.id
                    ? "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)"
                    : "var(--dashboard-panel)",
                color: "inherit",
                textDecoration: "none",
              }}
            >
              <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      fontSize: 16,
                    }}
                  >
                    {versionLabel}
                  </strong>
                  <span
                    style={{
                      minHeight: 24,
                      padding: "0 8px",
                      borderRadius: 999,
                      border: `1px solid ${status.border}`,
                      background: status.background,
                      color: status.text,
                      display: "inline-flex",
                      alignItems: "center",
                      ...typography.caption,
                      fontWeight: fontWeights.bold,
                    }}
                  >
                    {status.label}
                  </span>
                  {deployment.id === currentDeployment.id ? (
                    <span
                      style={{
                        minHeight: 24,
                        padding: "0 8px",
                        borderRadius: 999,
                        background: "color-mix(in srgb, #2670ff 14%, transparent)",
                        border: "1px solid color-mix(in srgb, #2670ff 34%, var(--dashboard-border) 66%)",
                        color: "#7fb8ff",
                        display: "inline-flex",
                        alignItems: "center",
                        ...typography.caption,
                        fontWeight: fontWeights.bold,
                      }}
                    >
                      Current
                    </span>
                  ) : null}
                </div>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {deployment.message}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 6,
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                  }}
                >
                  <FolderKanban size={14} />
                  {deployment.environment}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <Clock3 size={14} />
                  {deployment.createdAt}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 6,
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <GitBranch size={14} />
                  {deployment.branch}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <GitCommitHorizontal size={14} />
                  {deployment.commit}
                </span>
              </div>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                  flexShrink: 0,
                }}
              >
                Open
                <ArrowUpRight size={14} />
              </span>
            </Link>
          );
        })}
      </article>
    </section>
  );
}
