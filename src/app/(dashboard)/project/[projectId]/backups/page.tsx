import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const DatabaseProjectSectionPageContent = dynamic(
  () =>
    import("@/components/projects/DatabaseProjectSectionPageContent").then(
      (mod) => mod.DatabaseProjectSectionPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="project backups"
        description="Preparing the database backup workspace."
      />
    ),
  },
);

export default async function ProjectBackupsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <DatabaseProjectSectionPageContent projectId={projectId} section="backups" />
  );
}
