import {
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  RefreshCcw,
  Rows3,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getStatusPalette, type DeploymentProject } from "@/data/deployments/deployment-data";
import type { ProjectDeployment } from "@/data/deployments/deployment-types";
import { getPublicAssetUrl } from "@/lib/assets";
import { fontWeights, typography } from "@/styles/typography";
import { ProjectOverviewMetric } from "@/components/projects/ProjectOverviewMetric";
import { ProjectToolbarButton } from "@/components/projects/ProjectToolbarButton";

export function ProjectOverviewDeploymentCard({
  project,
  productionDeployment,
  rollbackTarget,
  repoUrl,
}: {
  project: DeploymentProject;
  productionDeployment: ProjectDeployment;
  rollbackTarget: ProjectDeployment;
  repoUrl: string;
}) {
  const status = getStatusPalette(productionDeployment.status);

  return (
    <article
      style={{
        display: "grid",
        gap: 0,
        borderRadius: 20,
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
          padding: "14px 18px",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <h2
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 16,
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
          <ProjectToolbarButton icon={GitBranch} label="Repository" href={repoUrl} external />
          <ProjectToolbarButton
            icon={RefreshCcw}
            label="Instant Rollback"
            href={`/deployments/${rollbackTarget.id}`}
          />
          <ProjectToolbarButton
            icon={ArrowUpRight}
            label="Visit"
            href={productionDeployment.url}
            tone="ghost"
            external
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(280px, 1.05fr) minmax(240px, 0.9fr)",
          gap: 16,
          padding: "18px",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <div
          style={{
            position: "relative",
            aspectRatio: "16 / 9",
            overflow: "hidden",
            borderRadius: 16,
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
            gap: 12,
            alignContent: "start",
          }}
        >
          <div id="project-domains" style={{ display: "grid", gap: 8, scrollMarginTop: 88 }}>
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
                fontSize: 22,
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
                fontSize: 16,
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
              gap: 14,
            }}
          >
            <ProjectOverviewMetric label="Status" value={status.label} />
            <ProjectOverviewMetric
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
                fontSize: 16,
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
            minHeight: 60,
            padding: "0 18px",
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
                fontSize: 14,
              }}
            >
              Deployment Settings
            </span>
            <span
              style={{
                minHeight: 32,
                padding: "0 12px",
                borderRadius: 999,
                background: "color-mix(in srgb, #2b7fff 18%, var(--dashboard-panel) 82%)",
                border: "1px solid color-mix(in srgb, #2b7fff 34%, var(--dashboard-border) 66%)",
                color: "#7fb8ff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                ...typography.bodySm,
                fontWeight: fontWeights.bold,
                lineHeight: 1,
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
            padding: "14px 18px",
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
          </div>
        </div>
      </div>
    </article>
  );
}
