"use client";

import type { ProjectDeployment } from "@/data/deployments/deployment-data";
import { ProjectChecklistItem } from "@/components/projects/ProjectChecklistItem";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ProjectChecklistCard({
  repoUrl,
  previewDeployment,
  productionDeployment,
}: {
  repoUrl: string;
  previewDeployment: ProjectDeployment;
  productionDeployment: ProjectDeployment;
}) {
  const { t } = useDashboardI18n();
  const completedChecklistCount = 1;
  const checklistTotal = 5;

  return (
    <article className="grid gap-3.5 p-4.5 rounded-5"
      style={{
        border: "1px solid var(--dashboard-border)",
        background:
          "var(--dashboard-panel)",
        boxShadow: "none",
      }}
    >
      <div className="flex items-center justify-between gap-3"
      >
        <h3 className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 14,
          }}
        >
          {t("Production Checklist")}
        </h3>
        <span className="min-h-7.5 rounded-full inline-flex items-center justify-center type-body-sm weight-bold"
          style={{
            padding: "0 10px",
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-muted-strong)",
            lineHeight: 1,
          }}
        >
          {completedChecklistCount}/{checklistTotal}
        </span>
      </div>

      <div className="grid gap-2.5">
        <ProjectChecklistItem label={t("Connect Git Repository")} checked href={repoUrl} external />
        <ProjectChecklistItem
          label={t("Add Custom Domain")}
          href={productionDeployment.url || "/settings"}
          external={Boolean(productionDeployment.url)}
        />
        <ProjectChecklistItem label={t("Preview Deployment")} href={`/deployments/${previewDeployment.id}`} />
        <ProjectChecklistItem label={t("Enable Web Analytics")} href="/settings" />
        <ProjectChecklistItem label={t("Enable Speed Insights")} href="/settings" />
      </div>
    </article>
  );
}
