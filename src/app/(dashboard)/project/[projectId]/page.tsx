import { notFound } from "next/navigation";
import { buildRepositoryUrl, getProjectById } from "@/data/deployments/deployment-data";
import { ProjectDetailPageContent } from "@/components/projects/ProjectDetailPageContent";

export function generateStaticParams() {
  return ["project-1", "project-2", "project-3"].map((projectId) => ({
    projectId,
  }));
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);

  if (!project) {
    notFound();
  }

  const productionDeployment =
    project.deployments.find((deployment) => deployment.environment === "Production") ||
    project.deployments[0];
  const rollbackTarget =
    project.deployments.find((deployment) => deployment.id !== productionDeployment.id) ||
    productionDeployment;
  const previewDeployment =
    project.deployments.find((deployment) => deployment.environment === "Preview") ||
    project.deployments[0];
  const projectHistory = [...project.deployments].sort((left, right) => {
    return new Date(right.createdAtIso).getTime() - new Date(left.createdAtIso).getTime();
  });
  const repoUrl = buildRepositoryUrl(project.repoProvider, project.repo);

  return (
    <ProjectDetailPageContent
      project={project}
      productionDeployment={productionDeployment}
      rollbackTarget={rollbackTarget}
      previewDeployment={previewDeployment}
      projectHistory={projectHistory}
      repoUrl={repoUrl}
    />
  );
}
