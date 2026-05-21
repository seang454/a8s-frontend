import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const BenchmarkRunResultPageContent = dynamic(
  () =>
    import("@/components/projects/LiveProjectDetail/BenchmarkRunResultPageContent").then(
      (mod) => mod.BenchmarkRunResultPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="benchmark result"
        description="Preparing the benchmark report."
      />
    ),
  },
);

export default async function BenchmarkRunResultPage({
  params,
}: {
  params: Promise<{ projectId: string; runId: string }>;
}) {
  const { projectId, runId } = await params;

  return (
    <BenchmarkRunResultPageContent
      projectId={projectId}
      runId={runId}
    />
  );
}
