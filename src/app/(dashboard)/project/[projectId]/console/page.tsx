import { ProjectConsoleRedirectPageContent } from "@/components/projects/ProjectConsoleRedirectPageContent";

export default async function ProjectConsolePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <ProjectConsoleRedirectPageContent projectId={projectId} />;
}
