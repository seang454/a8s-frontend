import { LiveProjectDetailPageContent } from "@/components/projects/LiveProjectDetailPageContent";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <LiveProjectDetailPageContent projectId={projectId} />;
}
