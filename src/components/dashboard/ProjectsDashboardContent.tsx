import Link from "next/link";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import type { DeploymentProject } from "@/data/deployments/deployment-types";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import { ProjectRowCard } from "@/components/dashboard/ProjectRowCard";
import { borderRadius } from "@/styles/border";

export function ProjectsDashboardContent({
  projects,
}: {
  projects: DeploymentProject[];
}) {
  const deploymentCount = projects.reduce(
    (count, project) => count + project.deployments.length,
    0,
  );

  return (
    <section className="grid gap-5 w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <WorkspacePageHeader
          title="Project workspace"
          description="Open active projects here, then import repositories from the create-project flow when you start a new deployment."
        />

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-2.5 w-full md:w-auto">
          <div className="flex flex-wrap items-center gap-2.5">
            <DashboardMetricChip
              label="projects"
              value={String(projects.length)}
            />
            <DashboardMetricChip
              label="deployments"
              value={String(deploymentCount)}
            />
          </div>
          <Link
            className="w-full sm:w-auto min-h-10.5 inline-flex items-center justify-center gap-2.5 type-button cursor-pointer no-underline shrink-0"
            href="/project/new"
            style={{
              padding: "0 18px",
              borderRadius: borderRadius.lg,
              border: "none",
              color: "#ffffff",
              backgroundImage:
                "linear-gradient(135deg, var(--primary), var(--secondary))",
              boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
              fontSize: 14,
            }}
          >
            Create Project
          </Link>
        </div>
      </div>

      <section className="grid gap-3.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="grid gap-1.25">
            <h3
              className="type-body-strong m-0"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 17,
              }}
            >
              All projects
            </h3>
            <span
              className="type-body-sm"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Compact rows for every active project in this workspace.
            </span>
          </div>

          <span
            className="min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
            style={{
              padding: "0 12px",
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              lineHeight: 1,
            }}
          >
            {projects.length} listed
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
