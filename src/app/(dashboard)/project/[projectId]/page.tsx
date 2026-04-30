import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const LiveProjectDetailPageContent = dynamic(
  () =>
    import("@/components/projects/LiveProjectDetailPageContent").then(
      (mod) => mod.LiveProjectDetailPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="project details"
        description="Preparing the project detail workspace."
      />
    ),
  },
);

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <LiveProjectDetailPageContent projectId={projectId} />;
}
