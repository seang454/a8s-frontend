import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleEllipsis,
  Clock3,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  RefreshCcw,
  Rows3,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getProjectById,
  getStatusPalette,
} from "@/components/deployments/deployment-data";
import { getPublicAssetUrl } from "@/lib/assets";
import { fontWeights, typography } from "@/styles/typography";

function ToolbarButton({
  icon: Icon,
  label,
  href,
  tone = "secondary",
}: {
  icon: typeof Rows3;
  label: string;
  href?: string;
  tone?: "secondary" | "ghost";
}) {
  const palette =
    tone === "ghost"
      ? {
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel)",
        }
      : {
          border: "1px solid color-mix(in srgb, var(--dashboard-border) 82%, white 18%)",
          background: "color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent)",
        };

  const content = (
    <>
      <Icon size={16} />
      {label}
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        style={{
          minHeight: 44,
          padding: "0 18px",
          borderRadius: 14,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          textDecoration: "none",
          color: "var(--dashboard-text)",
          ...palette,
          ...typography.button,
        }}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      style={{
        minHeight: 44,
        padding: "0 18px",
        borderRadius: 14,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        color: "var(--dashboard-text)",
        cursor: "pointer",
        ...palette,
        ...typography.button,
      }}
    >
      {content}
    </button>
  );
}

function ChecklistItem({
  label,
  checked = false,
  href,
  external = false,
}: {
  label: string;
  checked?: boolean;
  href?: string;
  external?: boolean;
}) {
  const content = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        minHeight: 54,
        padding: "0 16px",
        borderRadius: 14,
        border: checked
          ? "1px solid color-mix(in srgb, #2b7fff 38%, var(--dashboard-border) 62%)"
          : "1px solid var(--dashboard-border)",
        background: checked
          ? "color-mix(in srgb, #2b7fff 18%, var(--dashboard-panel) 82%)"
          : "var(--dashboard-panel)",
      }}
    >
      <span
        style={{
          ...typography.body,
          color: checked ? "#8ec0ff" : "var(--dashboard-text)",
          textDecoration: checked ? "line-through" : "none",
        }}
      >
        {label}
      </span>
      {checked ? <CheckCircle2 size={18} color="#7fb8ff" /> : null}
    </div>
  );

  if (!href) {
    return content;
  }

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        style={{
          textDecoration: "none",
        }}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={href}
      style={{
        textDecoration: "none",
      }}
    >
      {content}
    </Link>
  );
}

function OverviewMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 10,
      }}
    >
      <span
        style={{
          ...typography.bodySm,
          color: "var(--dashboard-muted)",
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...typography.title,
          color: "var(--dashboard-text)",
          fontSize: 20,
        }}
      >
        {value}
      </span>
    </div>
  );
}

export function generateStaticParams() {
  return ["project-1", "project-2", "project-3"].map((projectId) => ({
    projectId,
  }));
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);

  if (!project) {
    notFound();
  }

  const productionDeployment =
    project.deployments.find((deployment) => deployment.environment === "Production") ||
    project.deployments[0];
  const rollbackTarget =
    project.deployments.find((deployment) => deployment.id !== productionDeployment.id) ||
    productionDeployment;
  const previewDeployment =
    project.deployments.find((deployment) => deployment.environment === "Preview") ||
    project.deployments[0];
  const projectHistory = [...project.deployments].sort((left, right) => {
    return new Date(right.createdAtIso).getTime() - new Date(left.createdAtIso).getTime();
  });
  const status = getStatusPalette(productionDeployment.status);
  const completedChecklistCount = 1;
  const checklistTotal = 5;
  const repoUrl = `https://github.com/${project.repo}`;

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
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              minWidth: 0,
            }}
          >
            <span
              style={{
                width: 24,
                height: 16,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <Image
                src={getPublicAssetUrl("/logo/Logo.svg")}
                alt="A8S"
                width={24}
                height={16}
                sizes="24px"
                style={{ width: "24px", height: "16px", objectFit: "contain" }}
              />
            </span>
            <Link
              href="/dashboard"
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 18,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                textDecoration: "none",
              }}
            >
              {project.name}
            </Link>
            <ChevronDown size={16} color="var(--dashboard-muted)" />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Overview
            </span>
            <Link
              href={`/project/${project.id}/deployments`}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                display: "grid",
                placeItems: "center",
                color: "var(--dashboard-text)",
                textDecoration: "none",
              }}
            >
              <CircleEllipsis size={18} />
            </Link>
          </div>
        </div>

        <article
          style={{
            display: "grid",
            gap: 0,
            borderRadius: 24,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 18px 34px var(--dashboard-shadow)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              padding: "18px 22px",
              borderBottom: "1px solid var(--dashboard-border)",
            }}
          >
            <h2
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Production Deployment
            </h2>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <ToolbarButton
                icon={GitBranch}
                label="Repository"
                href={repoUrl}
              />
              <ToolbarButton
                icon={RefreshCcw}
                label="Instant Rollback"
                href={`/deployments/${rollbackTarget.id}`}
              />
              <ToolbarButton icon={ArrowUpRight} label="Visit" href={productionDeployment.url} tone="ghost" />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(320px, 1.2fr) minmax(280px, 0.95fr)",
              gap: 20,
              padding: "22px",
              borderBottom: "1px solid var(--dashboard-border)",
            }}
          >
            <div
              style={{
                position: "relative",
                aspectRatio: "16 / 10",
                overflow: "hidden",
                borderRadius: 18,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, var(--dashboard-panel) 12%) 100%)",
              }}
            >
              <Image
                src={getPublicAssetUrl(project.previewImage || "/feature/deployment-detail.png")}
                alt={`${project.name} preview`}
                fill
                sizes="(max-width: 1024px) 100vw, 620px"
                style={{ objectFit: "cover", objectPosition: "top center" }}
              />
            </div>

            <div
              style={{
                display: "grid",
                gap: 16,
                alignContent: "start",
              }}
            >
              <div style={{ display: "grid", gap: 8 }}>
                <span
                  style={{
                    ...typography.body,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Deployment
                </span>
                <strong
                  style={{
                    ...typography.title,
                    color: "var(--dashboard-text)",
                    fontSize: 24,
                  }}
                >
                  {project.domain}
                </strong>
              </div>

              <div style={{ display: "grid", gap: 8 }}>
                <span
                  style={{
                    ...typography.body,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Domains
                </span>
                <a
                  href={productionDeployment.url || "#"}
                  target={productionDeployment.url ? "_blank" : undefined}
                  rel={productionDeployment.url ? "noreferrer" : undefined}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    width: "fit-content",
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                    textDecoration: "none",
                    fontSize: 18,
                  }}
                >
                  {project.domain}
                  <ExternalLink size={16} />
                </a>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 18,
                }}
              >
                <OverviewMetric
                  label="Status"
                  value={status.label}
                />
                <OverviewMetric
                  label="Created"
                  value={`${productionDeployment.createdAt} by ${project.author}`}
                />
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                <span
                  style={{
                    ...typography.body,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Source
                </span>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                    fontSize: 18,
                  }}
                >
                  <GitBranch size={17} />
                  {productionDeployment.branch}
                </div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    ...typography.body,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <GitCommitHorizontal size={17} />
                  {productionDeployment.commit} {productionDeployment.message}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: 0,
            }}
          >
            <Link
              href={`/deployments/${productionDeployment.id}`}
              style={{
                minHeight: 72,
                padding: "0 22px",
                border: "none",
                borderBottom: "1px solid var(--dashboard-border)",
                background: "transparent",
                color: "inherit",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                textDecoration: "none",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <Rows3 size={18} color="var(--dashboard-text)" />
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                    fontSize: 15,
                  }}
                >
                  Deployment Settings
                </span>
                <span
                  style={{
                    minHeight: 32,
                    padding: "0 14px",
                    borderRadius: 999,
                    background: "color-mix(in srgb, #2b7fff 18%, var(--dashboard-panel) 82%)",
                    border: "1px solid color-mix(in srgb, #2b7fff 34%, var(--dashboard-border) 66%)",
                    color: "#7fb8ff",
                    display: "inline-flex",
                    alignItems: "center",
                    ...typography.bodySm,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  4 Recommendations
                </span>
              </span>
              <ChevronDown size={16} color="var(--dashboard-muted)" />
            </Link>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                padding: "18px 22px",
              }}
            >
              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                To update your Production Deployment, push to the {productionDeployment.branch} branch.
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <Link
                  href={`/project/${project.id}/deployments`}
                  style={{
                    minHeight: 40,
                    padding: "0 16px",
                    borderRadius: 12,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    textDecoration: "none",
                    ...typography.button,
                    fontSize: 13,
                  }}
                >
                  <Rows3 size={15} />
                  Deployments
                </Link>
                <button
                  type="button"
                  style={{ display: "none" }}
                >
                  <BookOpen size={16} />
                </button>
              </div>
            </div>
          </div>
        </article>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(280px, 0.8fr) minmax(380px, 1.2fr)",
            gap: 18,
          }}
        >
          <article
            style={{
              display: "grid",
              gap: 16,
              padding: "20px",
              borderRadius: 22,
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
              }}
            >
              <h3
                style={{
                  ...typography.bodyStrong,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: 18,
                }}
              >
                Production Checklist
              </h3>
              <span
                style={{
                  minHeight: 30,
                  padding: "0 10px",
                  borderRadius: 999,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-muted-strong)",
                  ...typography.bodySm,
                  fontWeight: fontWeights.bold,
                }}
              >
                {completedChecklistCount}/{checklistTotal}
              </span>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              <ChecklistItem label="Connect Git Repository" checked href={repoUrl} external />
              <ChecklistItem
                label="Add Custom Domain"
                href={productionDeployment.url || "/settings"}
                external={Boolean(productionDeployment.url)}
              />
              <ChecklistItem
                label="Preview Deployment"
                href={`/deployments/${previewDeployment.id}`}
              />
              <ChecklistItem label="Enable Web Analytics" href="/settings" />
              <ChecklistItem label="Enable Speed Insights" href="/settings" />
            </div>
          </article>

          <article
            id="deployment-versions"
            style={{
              display: "grid",
              gap: 16,
              padding: "20px",
              borderRadius: 22,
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
                    fontSize: 18,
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
                      ...typography.bodySm,
                      fontWeight: fontWeights.bold,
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
              {projectHistory.map((deployment, index) => {
                const deploymentStatus = getStatusPalette(deployment.status);
                const versionLabel = `v1.2.${Math.max(projectHistory.length - index - 1, 0)}`;

                return (
                  <Link
                    key={deployment.id}
                    href={`/deployments/${deployment.id}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                      flexWrap: "wrap",
                      minHeight: 68,
                      padding: "14px 16px",
                      borderRadius: 16,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        deployment.id === productionDeployment.id
                          ? "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)"
                          : "var(--dashboard-panel)",
                      textDecoration: "none",
                      color: "inherit",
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
                            fontSize: 15,
                          }}
                        >
                          {versionLabel}
                        </strong>
                        <span
                          style={{
                            minHeight: 24,
                            padding: "0 8px",
                            borderRadius: 999,
                            border: `1px solid ${deploymentStatus.border}`,
                            background: deploymentStatus.background,
                            color: deploymentStatus.text,
                            display: "inline-flex",
                            alignItems: "center",
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                          }}
                        >
                          {deploymentStatus.label}
                        </span>
                        {deployment.id === productionDeployment.id ? (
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
                        {deployment.branch} • {deployment.commit} • {deployment.message}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        flexShrink: 0,
                      }}
                    >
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
                      <ArrowUpRight size={15} color="var(--dashboard-muted)" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </article>
        </div>
      </section>
  );
}
