"use client";

import { CalendarDays, GitBranch, GitCommitHorizontal } from "lucide-react";
import Image from "next/image";
import { getPublicAssetUrl } from "@/lib/assets";
import { DeploymentActionButton } from "@/components/deployments/DeploymentActionButton";
import { DeploymentDetailStrip } from "@/components/deployments/DeploymentDetailStrip";
import type { FlattenedDeployment } from "@/data/deployments/deployment-data";
import { getResponsiveTitleTypography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  const summaryTitleTypography = getResponsiveTitleTypography(960, {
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
    <article className="grid gap-4 p-4.5 rounded-4.5"
      style={{
        gridTemplateColumns: "minmax(0, 1.05fr) minmax(220px, 0.85fr)",
        border: "1px solid var(--dashboard-border)",
        background:
          "var(--dashboard-panel)",
        boxShadow: "none",
      }}
    >
      <div className="grid gap-3.5">
        <div className="grid gap-1.5">
          <p className="type-eyebrow m-0"
            style={{
              color: "var(--dashboard-accent)",
            }}
          >
            {t("Project deployment")}
          </p>
          <span className="type-body-sm"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            project-id :
          </span>
          <strong className="type-title"
            style={{
              color: "var(--dashboard-text)",
              ...summaryTitleTypography,
            }}
          >
            Deployment
          </strong>
          <a className="type-body-strong no-underline"
            href={deployment.url || "#"}
            target={deployment.url ? "_blank" : undefined}
            rel={deployment.url ? "noreferrer" : undefined}
            style={{
              color: "var(--dashboard-text)",
              fontSize: 14,
            }}
          >
            {domain}
          </a>
        </div>

        <div className="grid gap-2"
        >
          <DeploymentDetailStrip icon={CalendarDays}>{deployment.createdAt}</DeploymentDetailStrip>
          <div className="flex items-center gap-3.5 flex-wrap"
          >
            <DeploymentDetailStrip icon={GitBranch}>{deployment.repo}</DeploymentDetailStrip>
            <DeploymentDetailStrip icon={GitCommitHorizontal}>{deployment.branch}</DeploymentDetailStrip>
          </div>
        </div>

        <div className="flex items-center gap-5.5 flex-wrap"
        >
          <div className="grid gap-1.5">
            <span className="type-body-sm"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              {t("Status")}
            </span>
            <span className="type-body-strong"
              style={{
                color: healthTone === "success" ? "#8bdd8b" : "var(--dashboard-accent)",
              }}
            >
              {t(healthStatusLabel)}
            </span>
          </div>
          <div className="grid gap-1.5">
            <span className="type-body-sm"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              {t("Healthy")}
            </span>
            <span className="type-body-strong"
              style={{
                color: healthTone === "success" ? "#8bdd8b" : "var(--dashboard-accent)",
              }}
            >
              {t(healthLabel)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid content-between gap-3"
      >
        <div className="p-3 rounded-4"
          style={{
            border: "1px solid var(--dashboard-border)",
            background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
          }}
        >
          <div className="relative aspect-video overflow-hidden rounded-3"
            style={{
              border: "1px solid color-mix(in srgb, var(--dashboard-border) 85%, white 15%)",
              background:
                "var(--dashboard-panel)",
            }}
          >
            <Image className="object-cover"
              src={getPublicAssetUrl(previewImage)}
              alt="Deployment preview"
              fill
              sizes="(max-width: 900px) 100vw, 320px"
              style={{
                objectPosition: "top center",
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 flex-wrap"
        >
          <DeploymentActionButton label={t("Redeploy")} href={projectHref} tone="secondary" />
          <DeploymentActionButton label={t("Rolling Back")} href={rollbackHref} tone="primary" />
        </div>
      </div>
    </article>
  );
}
