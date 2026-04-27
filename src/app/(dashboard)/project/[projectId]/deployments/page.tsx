import { ProjectWorkspaceSectionPageContent } from "@/components/projects/ProjectWorkspaceSectionPageContent";

export default async function ProjectDeploymentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <ProjectWorkspaceSectionPageContent
      projectId={projectId}
      section="deployments"
    />
  );
}
