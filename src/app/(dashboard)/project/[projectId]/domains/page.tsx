import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const ProjectWorkspaceSectionPageContent = dynamic(
  () =>
    import("@/components/projects/ProjectWorkspaceSectionPageContent").then(
      (mod) => mod.ProjectWorkspaceSectionPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="project domains"
        description="Preparing the project domains workspace."
      />
    ),
  },
);

export default async function ProjectDomainsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <ProjectWorkspaceSectionPageContent
      projectId={projectId}
      section="domains"
    />
  );
}
