import {
  ArrowUpRight,
  CalendarDays,
  FileTerminal,
  GitBranch,
  GitCommitHorizontal,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  deploymentRows,
  getDeploymentById,
  getProjectById,
  getStatusPalette,
} from "@/components/deployments/deployment-data";
import { getPublicAssetUrl } from "@/lib/assets";
import { fontWeights, typography } from "@/styles/typography";

function ActionButton({
  label,
  href,
  tone = "secondary",
  external = false,
  showArrow = false,
}: {
  label: string;
  href?: string;
  tone?: "primary" | "secondary";
  external?: boolean;
  showArrow?: boolean;
}) {
  const styles =
    tone === "primary"
      ? {
          border: "1px solid transparent",
          backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "#fff7ed",
        }
      : {
          border: "1px solid color-mix(in srgb, var(--dashboard-accent) 32%, var(--dashboard-border) 68%)",
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-text)",
        };

  const content = (
    <>
      {label}
      {showArrow ? <ArrowUpRight size={15} /> : null}
    </>
  );

  if (href) {
    const sharedStyle = {
      minHeight: 40,
      padding: "0 16px",
      borderRadius: 12,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      textDecoration: "none",
      ...styles,
      ...typography.button,
      fontSize: 13,
    } as const;

    if (!external) {
      return <Link href={href} style={sharedStyle}>{content}</Link>;
    }

    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        style={sharedStyle}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      style={{
        minHeight: 40,
        padding: "0 16px",
        borderRadius: 12,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        cursor: "pointer",
        ...styles,
        ...typography.button,
        fontSize: 13,
      }}
    >
      {label}
    </button>
  );
}

function VersionBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const palette =
    tone === "success"
      ? {
          color: "#8bdd8b",
          background: "color-mix(in srgb, #8bdd8b 16%, transparent)",
          border: "color-mix(in srgb, #8bdd8b 28%, var(--dashboard-border) 72%)",
        }
      : tone === "warning"
        ? {
            color: "var(--dashboard-accent)",
            background: "var(--dashboard-accent-soft)",
            border:
              "color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)",
          }
        : {
            color: "var(--dashboard-muted-strong)",
            background: "var(--dashboard-panel)",
            border: "var(--dashboard-border)",
          };

  return (
    <span
      style={{
        minHeight: 24,
        padding: "0 8px",
        borderRadius: 999,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.color,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        ...typography.caption,
        fontWeight: fontWeights.bold,
      }}
    >
      {label}
    </span>
  );
}

function DetailStrip({
  icon: Icon,
  children,
}: {
  icon: typeof CalendarDays;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        minWidth: 0,
        ...typography.bodySm,
        color: "var(--dashboard-text)",
      }}
    >
      <Icon size={15} color="var(--dashboard-muted)" />
      <span
        style={{
          minWidth: 0,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {children}
      </span>
    </div>
  );
}

function getHealthState(status: ReturnType<typeof getStatusPalette>["label"]) {
  switch (status) {
    case "Ready":
      return { statusLabel: "Live", healthLabel: "Good", tone: "success" as const };
    case "Building":
      return { statusLabel: "Building", healthLabel: "Updating", tone: "warning" as const };
    case "Queued":
      return { statusLabel: "Queued", healthLabel: "Waiting", tone: "warning" as const };
    case "Failed":
      return { statusLabel: "Issue", healthLabel: "Attention", tone: "neutral" as const };
    default:
      return { statusLabel: "Unknown", healthLabel: "Unknown", tone: "neutral" as const };
  }
}

export function generateStaticParams() {
  return deploymentRows.map((row) => ({
    deploymentId: row.id,
  }));
}

export default async function DeploymentDetailPage({
  params,
}: {
  params: Promise<{ deploymentId: string }>;
}) {
  const { deploymentId } = await params;
  const deployment = getDeploymentById(deploymentId);

  if (!deployment) {
    notFound();
  }

  const project = getProjectById(deployment.projectId);
  const status = getStatusPalette(deployment.status);
  const health = getHealthState(status.label);
  const repoUrl = `https://github.com/${deployment.repo}`;
  const projectHref = `/project/${deployment.projectId}`;
  const relatedDeployments = deploymentRows.filter((row) => row.projectId === deployment.projectId);
  const rollbackTarget =
    relatedDeployments.find(
      (row) => row.id !== deployment.id && row.environment === deployment.environment,
    ) ?? relatedDeployments.find((row) => row.id !== deployment.id);
  const previewImage = project?.previewImage || "/feature/deployment-detail.png";
  const buildLogLines = [
    `${deployment.createdAt} 07:06:12.014  Starting build for ${deployment.projectName}`,
    `${deployment.createdAt} 07:06:13.222  Cloning ${deployment.repo} on branch ${deployment.branch}`,
    `${deployment.createdAt} 07:06:15.049  Resolved commit ${deployment.commit}`,
    `${deployment.createdAt} 07:06:18.634  Installing dependencies`,
    `${deployment.createdAt} 07:06:24.192  Running next build`,
    `${deployment.createdAt} 07:06:31.445  Compiling application routes`,
    `${deployment.createdAt} 07:06:38.118  Generating static pages`,
    `${deployment.createdAt} 07:06:43.906  Finalizing page optimization`,
    `${deployment.createdAt} 07:06:46.236  Build completed in ${deployment.duration}`,
    `${deployment.createdAt} 07:06:51.912  Deploying outputs to ${deployment.environment}`,
    `${deployment.createdAt} 07:06:57.105  Health check status: ${health.healthLabel}`,
    `${deployment.createdAt} 07:07:03.685  Deployment ${deployment.status === "ready" ? "completed" : "updated"} for ${deployment.domain}`,
  ];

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
        <div style={{ display: "grid", gap: 6 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexWrap: "wrap",
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
            }}
          >
            <Link href="/deployments" style={{ color: "inherit", textDecoration: "none" }}>
              Deployment
            </Link>
            <span>/</span>
            <Link href={projectHref} style={{ color: "inherit", textDecoration: "none" }}>
              {deployment.projectName}
            </Link>
            <span>/</span>
          </div>
          <h2
            style={{
              ...typography.bodyStrong,
              margin: 0,
              color: "var(--dashboard-text)",
              fontSize: 22,
            }}
          >
            {deployment.id}
          </h2>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <VersionBadge
            label={health.statusLabel}
            tone={health.tone === "success" ? "success" : "warning"}
          />
          <ActionButton
            label="Repository"
            href={repoUrl}
            tone="primary"
            external
            showArrow
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gap: 16,
        }}
      >
        <article
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.1fr) minmax(240px, 0.9fr)",
            gap: 20,
            padding: "22px",
            borderRadius: 22,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 16px 32px var(--dashboard-shadow)",
          }}
        >
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <p
                style={{
                  ...typography.eyebrow,
                  margin: 0,
                  color: "var(--dashboard-accent)",
                }}
              >
                Project deployment
              </p>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                project-id :
              </span>
              <strong
                style={{
                  ...typography.title,
                  color: "var(--dashboard-text)",
                  fontSize: 28,
                }}
              >
                Deployment
              </strong>
              <a
                href={deployment.url || "#"}
                target={deployment.url ? "_blank" : undefined}
                rel={deployment.url ? "noreferrer" : undefined}
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  textDecoration: "none",
                  fontSize: 18,
                }}
              >
                {deployment.domain}
              </a>
            </div>

            <div
              style={{
                display: "grid",
                gap: 10,
              }}
            >
              <DetailStrip icon={CalendarDays}>{deployment.createdAt}</DetailStrip>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  flexWrap: "wrap",
                }}
              >
                <DetailStrip icon={GitBranch}>{deployment.repo}</DetailStrip>
                <DetailStrip icon={GitCommitHorizontal}>{deployment.branch}</DetailStrip>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Status
                </span>
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: health.tone === "success" ? "#8bdd8b" : "var(--dashboard-accent)",
                  }}
                >
                  {health.statusLabel}
                </span>
              </div>
              <div style={{ display: "grid", gap: 6 }}>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Healthy
                </span>
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: health.tone === "success" ? "#8bdd8b" : "var(--dashboard-accent)",
                  }}
                >
                  {health.healthLabel}
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              alignContent: "space-between",
              gap: 16,
            }}
          >
            <div
              style={{
                padding: 12,
                borderRadius: 18,
                border: "1px solid var(--dashboard-border)",
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
              }}
            >
              <div
                style={{
                  position: "relative",
                  aspectRatio: "16 / 10",
                  overflow: "hidden",
                  borderRadius: 14,
                  border: "1px solid color-mix(in srgb, var(--dashboard-border) 85%, white 15%)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 90%, var(--dashboard-panel) 10%) 100%)",
                }}
              >
                <Image
                  src={getPublicAssetUrl(previewImage)}
                  alt="Deployment preview"
                  fill
                  sizes="(max-width: 900px) 100vw, 320px"
                  style={{
                    objectFit: "cover",
                    objectPosition: "top center",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <ActionButton label="Redeploy" href={projectHref} tone="secondary" />
              <ActionButton
                label="Rolling Back"
                href={rollbackTarget ? `/deployments/${rollbackTarget.id}` : projectHref}
                tone="primary"
              />
            </div>
          </div>
        </article>

        <article
          style={{
            display: "grid",
            gap: 0,
            borderRadius: 20,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 16px 32px var(--dashboard-shadow)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              minHeight: 70,
              padding: "0 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
              borderBottom: "1px solid var(--dashboard-border)",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              <FileTerminal size={18} color="var(--dashboard-accent)" />
              Build Logs
            </span>

            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {deployment.duration}
              </span>
              <VersionBadge
                label={status.label}
                tone={status.label === "Ready" ? "success" : "warning"}
              />
            </span>
          </div>

          <div
            style={{
              padding: "14px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 12,
              flexWrap: "wrap",
              borderBottom: "1px solid var(--dashboard-border)",
            }}
          >
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted-strong)",
              }}
            >
              {buildLogLines.length} lines
            </span>
          </div>

          <div
            style={{
              padding: "18px",
              background:
                "linear-gradient(180deg, color-mix(in srgb, #090909 96%, transparent) 0%, #060606 100%)",
            }}
          >
            <pre
              style={{
                margin: 0,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                fontFamily:
                  'ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, "Liberation Mono", monospace',
                fontSize: 14,
                lineHeight: 1.8,
                color: "#e7ded8",
              }}
            >
              {buildLogLines.join("\n")}
            </pre>
          </div>
        </article>
      </div>
    </section>
  );
}
