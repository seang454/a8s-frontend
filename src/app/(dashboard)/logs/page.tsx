import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const LogsPageContent = dynamic(
  () =>
    import("@/components/dashboard/LogsPageContent").then(
      (mod) => mod.LogsPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="logs"
        description="Preparing the logs workspace."
      />
    ),
  },
);

export default function LogsPage() {
  return <LogsPageContent />;
}
