import { CalendarDays, GitBranch, GitCommitHorizontal } from "lucide-react";
import Image from "next/image";
import { getPublicAssetUrl } from "@/lib/assets";
import { typography } from "@/styles/typography";
import { DeploymentActionButton } from "@/components/deployments/DeploymentActionButton";
import { DeploymentDetailStrip } from "@/components/deployments/DeploymentDetailStrip";
import type { FlattenedDeployment } from "@/data/deployments/deployment-data";

export function DeploymentSummaryCard({
  deployment,
  domain,
  previewImage,
  healthStatusLabel,
  healthLabel,
  healthTone,
  projectHref,
  rollbackHref,
}: {
  deployment: FlattenedDeployment;
  domain: string;
  previewImage: string;
  healthStatusLabel: string;
  healthLabel: string;
  healthTone: "success" | "warning" | "neutral";
  projectHref: string;
  rollbackHref: string;
}) {
  return (
    <article
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1.05fr) minmax(220px, 0.85fr)",
        gap: 16,
        padding: "18px",
        borderRadius: 20,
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
              fontSize: 22,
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
              fontSize: 16,
            }}
          >
            {domain}
          </a>
        </div>

        <div
          style={{
            display: "grid",
            gap: 8,
          }}
        >
          <DeploymentDetailStrip icon={CalendarDays}>{deployment.createdAt}</DeploymentDetailStrip>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              flexWrap: "wrap",
            }}
          >
            <DeploymentDetailStrip icon={GitBranch}>{deployment.repo}</DeploymentDetailStrip>
            <DeploymentDetailStrip icon={GitCommitHorizontal}>{deployment.branch}</DeploymentDetailStrip>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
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
                color: healthTone === "success" ? "#8bdd8b" : "var(--dashboard-accent)",
              }}
            >
              {healthStatusLabel}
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
                color: healthTone === "success" ? "#8bdd8b" : "var(--dashboard-accent)",
              }}
            >
              {healthLabel}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          alignContent: "space-between",
          gap: 12,
        }}
      >
        <div
          style={{
            padding: 12,
            borderRadius: 16,
            border: "1px solid var(--dashboard-border)",
            background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
          }}
        >
          <div
            style={{
              position: "relative",
              aspectRatio: "16 / 9",
              overflow: "hidden",
              borderRadius: 12,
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
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <DeploymentActionButton label="Redeploy" href={projectHref} tone="secondary" />
          <DeploymentActionButton label="Rolling Back" href={rollbackHref} tone="primary" />
        </div>
      </div>
    </article>
  );
}
