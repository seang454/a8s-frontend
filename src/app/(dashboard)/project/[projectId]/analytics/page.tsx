import { ProjectWorkspaceSectionPageContent } from "@/components/projects/ProjectWorkspaceSectionPageContent";

export default async function ProjectAnalyticsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <ProjectWorkspaceSectionPageContent
      projectId={projectId}
      section="analytics"
    />
  );
}
