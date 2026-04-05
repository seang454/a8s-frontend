import { deploymentProjects } from "@/data/deployments/deployment-data";
import { ProjectCard } from "@/components/dashboard/ProjectCard";
import { fontWeights, typography } from "@/styles/typography";
import Link from "next/link";

function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        minHeight: 30,
        padding: "0 12px",
        borderRadius: 999,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        ...typography.bodySm,
        lineHeight: 1,
      }}
    >
      <strong
        style={{
          color: "var(--dashboard-text)",
          fontWeight: fontWeights.bold,
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}

export default function DashboardPage() {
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

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <MetricChip
            label="projects"
            value={String(deploymentProjects.length)}
          />
          <MetricChip
            label="deployments"
            value={String(
              deploymentProjects.reduce(
                (count, project) => count + project.deployments.length,
                0,
              ),
            )}
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
        }}
      >
        {deploymentProjects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </section>
  );
}
