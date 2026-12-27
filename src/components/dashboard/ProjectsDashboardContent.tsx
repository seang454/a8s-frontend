"use client";

import Link from "next/link";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import type { DeploymentProject } from "@/data/deployments/deployment-types";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import { ProjectRowCard } from "@/components/dashboard/ProjectRowCard";
import { borderRadius } from "@/styles/border";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ProjectsDashboardContent({
  projects,
}: {
  projects: DeploymentProject[];
}) {
  const { t } = useDashboardI18n();
  const deploymentCount = projects.reduce(
    (count, project) => count + project.deployments.length,
    0,
  );

  return (
    <section className="grid gap-5 w-full">
      <WorkspacePageHeader
        title={t("Legacy Workspace")}
        description={t("A consolidated view of all legacy repositories attached to this workspace.")}
        actions={
          <>
            <DashboardMetricChip
              label={t("projects")}
              value={String(projects.length)}
            />
            <DashboardMetricChip
              label={t("deployments")}
              value={String(deploymentCount)}
            />
            <Link
              className="a8s-btn-primary min-h-9 inline-flex items-center justify-center gap-2.5 type-button cursor-pointer no-underline shrink-0 rounded-full"
              href="/project/new"
              style={{ padding: "0 18px", fontSize: 14 }}
            >
              {t("Create Project")}
            </Link>
          </>
        }
      />

      <section className="grid gap-3.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="grid gap-1.25">
            <h3
              className="type-body-strong m-0"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 16,
              }}
            >
              {t("All projects")}
            </h3>
            <span
              className="type-body-sm"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              {t("Compact rows for every active project in this workspace.")}
            </span>
          </div>

          <span
            className="a8s-glass-elevated min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
            style={{
              padding: "0 12px",
              color: "var(--dashboard-text)",
              lineHeight: 1,
            }}
          >
            {projects.length}{" "}{t("listed")}
          </span>
        </div>

        <div className="grid gap-3">
          {projects.map((project) => (
            <ProjectRowCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </section>
  );
}
