import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const DatabaseProjectSectionPageContent = dynamic(
  () =>
    import("@/components/projects/DatabaseProjectSectionPageContent").then(
      (mod) => mod.DatabaseProjectSectionPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="project operations"
        description="Preparing the database operations workspace."
      />
    ),
  },
);

export default async function ProjectOperationsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <DatabaseProjectSectionPageContent
      projectId={projectId}
      section="operations"
    />
  );
}
