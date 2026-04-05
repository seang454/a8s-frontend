import { FolderKanban, GitBranch, GitCommitHorizontal, Globe2, Rocket } from "lucide-react";
import Link from "next/link";
import {
  deploymentProjects,
  getStatusPalette,
} from "@/components/deployments/deployment-data";
import { fontWeights, typography } from "@/styles/typography";

function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        minHeight: 30,
        padding: "0 12px",
        borderRadius: 999,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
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

export default function DashboardPage() {
  return (
    <section
      style={{
        display: "grid",
        gap: 20,
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          style={{
            minHeight: 42,
            padding: "0 18px",
            border: "none",
            borderRadius: 14,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            color: "#ffffff",
            backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: "0 10px 24px rgb(255 106 24 / 0.18)",
            ...typography.button,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Create Project
        </button>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <MetricChip
            label="projects"
            value={String(deploymentProjects.length)}
          />
          <MetricChip
            label="deployments"
            value={String(
              deploymentProjects.reduce(
                (count, project) => count + project.deployments.length,
                0,
              ),
            )}
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
        }}
      >
        {deploymentProjects.map((project) => {
          const latestDeployment = project.deployments[0];
          const productionDeployment =
            project.deployments.find((deployment) => deployment.environment === "Production") ||
            latestDeployment;
          const status = getStatusPalette(productionDeployment.status);

          return (
            <Link
              key={project.id}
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
                    alignItems: "flex-start",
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
                      minHeight: 30,
                      padding: "0 12px",
                      borderRadius: 999,
                      border: `1px solid ${status.border}`,
                      background: status.background,
                      color: status.text,
                      ...typography.caption,
                      fontWeight: fontWeights.bold,
                      letterSpacing: "0.04em",
                      flexShrink: 0,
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
                      gap: 8,
                      minHeight: 32,
                      padding: "0 12px",
                      borderRadius: 999,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      ...typography.bodySm,
                      fontWeight: fontWeights.medium,
                    }}
                  >
                    <FolderKanban size={14} />
                    {project.deployments.length} deployments
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      minHeight: 32,
                      padding: "0 12px",
                      borderRadius: 999,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      ...typography.bodySm,
                      fontWeight: fontWeights.medium,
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
        })}
      </div>
    </section>
  );
}
