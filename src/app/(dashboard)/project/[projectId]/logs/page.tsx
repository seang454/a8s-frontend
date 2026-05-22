import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const ProjectWorkspaceSectionPageContent = dynamic(
  () =>
    import("@/components/projects/ProjectWorkspaceSectionPageContent").then(
      (mod) => mod.ProjectWorkspaceSectionPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="Logs"
        description="Preparing the project logs workspace."
      />
    ),
  },
);

export default async function ProjectLogsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <ProjectWorkspaceSectionPageContent
      projectId={projectId}
      section="logs"
    />
  );
}
