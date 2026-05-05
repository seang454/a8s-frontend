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
        title="project deployments"
        description="Preparing the project deployments workspace."
      />
    ),
  },
);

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
