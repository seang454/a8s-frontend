import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const ProjectConsoleRedirectPageContent = dynamic(
  () =>
    import("@/components/projects/ProjectConsoleRedirectPageContent").then(
      (mod) => mod.ProjectConsoleRedirectPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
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
