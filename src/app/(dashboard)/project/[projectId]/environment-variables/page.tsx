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
        title="project environment variables"
        description="Preparing the project environment variables workspace."
      />
    ),
  },
);

export default async function ProjectEnvironmentVariablesPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <ProjectWorkspaceSectionPageContent
      projectId={projectId}
      section="environmentVariables"
    />
  );
}
