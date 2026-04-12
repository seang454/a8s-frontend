import type { ProjectDeployment } from "@/data/deployments/deployment-data";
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
    <article className="grid gap-3.5 p-4.5 rounded-[20px]"
      style={{
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
      }}
    >
      <div className="flex items-center justify-between gap-3"
      >
        <h3 className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Production Checklist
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
