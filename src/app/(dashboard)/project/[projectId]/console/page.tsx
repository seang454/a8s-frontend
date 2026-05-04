import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const ProjectConsoleRedirectPageContent = dynamic(
  () =>
    import("@/components/projects/ProjectConsoleRedirectPageContent").then(
      (mod) => mod.ProjectConsoleRedirectPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="project console"
        description="Preparing the project console workspace."
      />
    ),
  },
);

export default async function ProjectConsolePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <ProjectConsoleRedirectPageContent projectId={projectId} />;
}
