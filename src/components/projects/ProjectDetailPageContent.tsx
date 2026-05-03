import type { DeploymentProject, ProjectDeployment } from "@/data/deployments/deployment-data";
import { ProjectChecklistCard } from "@/components/projects/ProjectChecklistCard";
import { ProjectDeploymentVersionsCard } from "@/components/projects/ProjectDeploymentVersionsCard";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { ProjectOverviewDeploymentCard } from "@/components/projects/ProjectOverviewDeploymentCard";

export function ProjectDetailPageContent({
  project,
  productionDeployment,
  rollbackTarget,
  previewDeployment,
  projectHistory,
  repoUrl,
}: {
  project: DeploymentProject;
  productionDeployment: ProjectDeployment;
  rollbackTarget: ProjectDeployment;
  previewDeployment: ProjectDeployment;
  projectHistory: ProjectDeployment[];
  repoUrl: string;
}) {
  return (
    <section className="grid gap-3.5 w-full" style={{ marginTop: 20 }}>
      <ProjectDetailHeader projectId={project.id} projectName={project.name} />

      <ProjectOverviewDeploymentCard
        project={project}
        productionDeployment={productionDeployment}
        rollbackTarget={rollbackTarget}
        repoUrl={repoUrl}
      />

      <div className="grid gap-3.5"
        style={{
          gridTemplateColumns: "minmax(260px, 0.82fr) minmax(340px, 1.12fr)",
        }}
      >
        <ProjectChecklistCard
          repoUrl={repoUrl}
          previewDeployment={previewDeployment}
          productionDeployment={productionDeployment}
        />
        <ProjectDeploymentVersionsCard
          project={project}
          projectHistory={projectHistory}
          productionDeployment={productionDeployment}
        />
      </div>
    </section>
  );
}
