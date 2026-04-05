import type { ProjectDeployment } from "@/data/deployments/deployment-data";
import { fontWeights, typography } from "@/styles/typography";
import { ProjectChecklistItem } from "@/components/projects/ProjectChecklistItem";

export function ProjectChecklistCard({
  repoUrl,
  previewDeployment,
  productionDeployment,
}: {
  repoUrl: string;
  previewDeployment: ProjectDeployment;
  productionDeployment: ProjectDeployment;
}) {
  const completedChecklistCount = 1;
  const checklistTotal = 5;

  return (
    <article
      style={{
        display: "grid",
        gap: 14,
        padding: "18px",
        borderRadius: 20,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <h3
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Production Checklist
        </h3>
        <span
          style={{
            minHeight: 30,
            padding: "0 10px",
            borderRadius: 999,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-muted-strong)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            ...typography.bodySm,
            fontWeight: fontWeights.bold,
            lineHeight: 1,
          }}
        >
          {completedChecklistCount}/{checklistTotal}
        </span>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        <ProjectChecklistItem label="Connect Git Repository" checked href={repoUrl} external />
        <ProjectChecklistItem
          label="Add Custom Domain"
          href={productionDeployment.url || "/settings"}
          external={Boolean(productionDeployment.url)}
        />
        <ProjectChecklistItem label="Preview Deployment" href={`/deployments/${previewDeployment.id}`} />
        <ProjectChecklistItem label="Enable Web Analytics" href="/settings" />
        <ProjectChecklistItem label="Enable Speed Insights" href="/settings" />
      </div>
    </article>
  );
}
