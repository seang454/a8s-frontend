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
    <section
      style={{
        display: "grid",
        gap: 14,
        width: "100%",
      }}
    >
      <ProjectDetailHeader projectId={project.id} projectName={project.name} />

      <ProjectOverviewDeploymentCard
        project={project}
        productionDeployment={productionDeployment}
        rollbackTarget={rollbackTarget}
        repoUrl={repoUrl}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(260px, 0.82fr) minmax(340px, 1.12fr)",
          gap: 14,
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
