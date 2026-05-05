import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const MonitoringPageContent = dynamic(
  () =>
    import("@/components/dashboard/MonitoringPageContent").then(
      (mod) => mod.MonitoringPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="monitoring"
        description="Preparing the monitoring workspace."
      />
    ),
  },
);

export default function MonitoringPage() {
  return <MonitoringPageContent />;
}
