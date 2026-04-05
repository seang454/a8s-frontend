import { notFound } from "next/navigation";
import { getProjectById } from "@/data/deployments/deployment-data";
import { ProjectDeploymentsPageContent } from "@/components/projects/ProjectDeploymentsPageContent";

export function generateStaticParams() {
  return ["project-1", "project-2", "project-3"].map((projectId) => ({
    projectId,
  }));
}

export default async function ProjectDeploymentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);

  if (!project) {
    notFound();
  }

  const projectHistory = [...project.deployments].sort((left, right) => {
    return new Date(right.createdAtIso).getTime() - new Date(left.createdAtIso).getTime();
  });
  const currentDeployment =
    project.deployments.find((deployment) => deployment.isCurrent) || projectHistory[0];

  return (
    <ProjectDeploymentsPageContent
      project={project}
      projectHistory={projectHistory}
      currentDeployment={currentDeployment}
    />
  );
}
