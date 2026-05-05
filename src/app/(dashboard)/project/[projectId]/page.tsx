import dynamic from "next/dynamic";
import { LoaderCircle } from "lucide-react";


const LiveProjectDetailPageContent = dynamic(
  () =>
    import("@/components/projects/LiveProjectDetailPageContent").then(
      (mod) => mod.LiveProjectDetailPageContent,
    ),
  {
    loading: () => (
      <div className="grid h-full w-full place-items-center py-20">
        <LoaderCircle size={32} className="animate-spin text-(--dashboard-accent)" />
      </div>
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
