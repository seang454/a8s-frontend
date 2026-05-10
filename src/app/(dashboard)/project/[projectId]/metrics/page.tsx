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
        title="project metrics"
        description="Preparing the database analytics workspace."
      />
    ),
  },
);

export default async function ProjectMetricsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <DatabaseProjectSectionPageContent projectId={projectId} section="metrics" />
  );
}
