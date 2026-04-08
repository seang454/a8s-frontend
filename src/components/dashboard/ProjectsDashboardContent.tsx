import Link from "next/link";
import type { DeploymentProject } from "@/data/deployments/deployment-types";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import { ProjectRowCard } from "@/components/dashboard/ProjectRowCard";
import { fontWeights, typography } from "@/styles/typography";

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
        <div style={{ display: "grid", gap: 8 }}>
          <h2
            style={{
              ...typography.bodyStrong,
              margin: 0,
              color: "var(--dashboard-text)",
              fontSize: 22,
            }}
          >
            Project workspace
          </h2>
          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            Open active projects here, then import repositories from the create-project flow when you start a new deployment.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            justifyContent: "flex-end",
          }}
        >
          <DashboardMetricChip label="projects" value={String(projects.length)} />
          <DashboardMetricChip label="deployments" value={String(deploymentCount)} />
          <Link
            href="/project/new"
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
              textDecoration: "none",
            }}
          >
            Create Project
          </Link>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gap: 18,
        }}
      >
        <section
          style={{
            display: "grid",
            gap: 14,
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
            <div style={{ display: "grid", gap: 5 }}>
              <h3
                style={{
                  ...typography.bodyStrong,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: 17,
                }}
              >
                All projects
              </h3>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                Compact rows for every active project in this workspace.
              </span>
            </div>

            <span
              style={{
                minHeight: 30,
                padding: "0 12px",
                borderRadius: 999,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                ...typography.caption,
                fontWeight: fontWeights.bold,
                lineHeight: 1,
              }}
            >
              {projects.length} listed
            </span>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {projects.map((project) => (
              <ProjectRowCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
