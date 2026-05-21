import {
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  Rows3,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getStatusPalette, type DeploymentProject } from "@/data/deployments/deployment-data";
import type { ProjectDeployment } from "@/data/deployments/deployment-types";
import { getPublicAssetUrl } from "@/lib/assets";
import { useTheme } from "@/hooks/useTheme";
import { ProjectOverviewMetric } from "@/components/projects/ProjectOverviewMetric";
import { ProjectToolbarButton } from "@/components/projects/ProjectToolbarButton";
import { getResponsiveTitleTypography } from "@/styles/typography";

export function ProjectOverviewDeploymentCard({
  project,
  productionDeployment,
  repoUrl,
}: {
  project: DeploymentProject;
  productionDeployment: ProjectDeployment;
  repoUrl: string;
}) {
  const { theme } = useTheme();
  const isLightTheme = theme === "light";
  const status = getStatusPalette(productionDeployment.status);
  const domainTitleTypography = getResponsiveTitleTypography(960, {
    fontSize: {
      mobile: 22,
      desktop: 22,
    },
    lineHeight: {
      default: 1.12,
    },
    letterSpacing: "-0.03em",
  });

  return (
    <article className="grid gap-0 rounded-5 overflow-hidden"
      style={{
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 18px 34px var(--dashboard-shadow)",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap"
        style={{
          padding: "14px 18px",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <h2 className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Production Deployment
        </h2>

        <div className="flex items-center gap-2.5 flex-wrap"
        >
          <ProjectToolbarButton icon={GitBranch} label="Repository" href={repoUrl} external />
          <ProjectToolbarButton
            icon={ArrowUpRight}
            label="Visit"
            href={productionDeployment.url}
            tone="ghost"
            external
          />
        </div>
      </div>

      <div className="grid gap-4 p-4.5"
        style={{
          gridTemplateColumns: "minmax(280px, 1.05fr) minmax(240px, 0.9fr)",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <div className="relative aspect-[16_/_9] overflow-hidden rounded-4"
          style={{
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, var(--dashboard-panel) 12%) 100%)",
          }}
        >
          <Image className="object-cover"
            src={getPublicAssetUrl(
              project.previewImage ||
                (isLightTheme
                  ? "/feature/deployment-detail-dark.png"
                  : "/feature/deployment-detail-light.png"),
            )}
            alt={`${project.name} preview`}
            fill
            sizes="(max-width: 1024px) 100vw, 620px"
            style={{
              objectPosition: "top center",
            }}
          />
        </div>

        <div className="grid gap-3 content-start"
        >
          <div className="grid gap-2" id="project-domains" style={{
            scrollMarginTop: 88,
          }}>
            <span className="type-body"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Deployment
            </span>
            <strong className="type-title"
              style={{
                color: "var(--dashboard-text)",
                ...domainTitleTypography,
              }}
            >
              {project.domain}
            </strong>
          </div>

          <div className="grid gap-2">
            <span className="type-body"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Domains
            </span>
            <a className="inline-flex items-center gap-2 type-body-strong no-underline"
              href={productionDeployment.url || "#"}
              target={productionDeployment.url ? "_blank" : undefined}
              rel={productionDeployment.url ? "noreferrer" : undefined}
              style={{
                width: "fit-content",
                color: "var(--dashboard-text)",
                fontSize: 16,
              }}
            >
              {project.domain}
              <ExternalLink size={16} />
            </a>
          </div>

          <div className="grid gap-3.5"
            style={{
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            }}
          >
            <ProjectOverviewMetric label="Status" value={status.label} />
            <ProjectOverviewMetric
              label="Created"
              value={`${productionDeployment.createdAt} by ${project.author}`}
            />
          </div>

          <div className="grid gap-2.5">
            <span className="type-body"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Source
            </span>
            <div className="inline-flex items-center gap-2.5 type-body-strong"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 16,
              }}
            >
              <GitBranch size={17} />
              {productionDeployment.branch}
            </div>
            <div className="inline-flex items-center gap-2.5 type-body"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              <GitCommitHorizontal size={17} />
              {productionDeployment.commit} {productionDeployment.message}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-0"
      >
        <Link className="min-h-15 flex items-center justify-between gap-3 no-underline"
          href={`/deployments/${productionDeployment.id}`}
          style={{
            padding: "0 18px",
            border: "none",
            borderBottom: "1px solid var(--dashboard-border)",
            background: "transparent",
            color: "inherit",
          }}
        >
          <span className="inline-flex items-center gap-3"
          >
            <Rows3 size={18} color="var(--dashboard-text)" />
            <span className="type-body-strong"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 14,
              }}
            >
              Deployment Settings
            </span>
            <span className="min-h-8 rounded-full inline-flex items-center justify-center type-body-sm weight-bold"
              style={{
                padding: "0 12px",
                background: "color-mix(in srgb, #2b7fff 18%, var(--dashboard-panel) 82%)",
                border: "1px solid color-mix(in srgb, #2b7fff 34%, var(--dashboard-border) 66%)",
                color: "#7fb8ff",
                lineHeight: 1,
              }}
            >
              4 Recommendations
            </span>
          </span>
          <ChevronDown size={16} color="var(--dashboard-muted)" />
        </Link>

        <div className="flex items-center justify-between gap-3 flex-wrap"
          style={{
            padding: "14px 18px",
          }}
        >
          <p className="type-body m-0"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            To update your Production Deployment, push to the {productionDeployment.branch} branch.
          </p>

          <div className="flex items-center gap-2.5 flex-wrap"
          >
            <Link className="min-h-10 rounded-3 inline-flex items-center gap-2 no-underline type-button"
              href={`/project/${project.id}/deployments`}
              style={{
                padding: "0 16px",
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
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
