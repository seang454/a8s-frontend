import { LiveProjectDetailPageContent } from "@/components/projects/LiveProjectDetailPageContent";

export default async function ProjectDeploymentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <LiveProjectDetailPageContent projectId={projectId} />;
}
