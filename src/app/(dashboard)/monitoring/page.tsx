import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const MonitoringPageContent = dynamic(
  () =>
    import("@/components/dashboard/MonitoringPageContent").then(
      (mod) => mod.MonitoringPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="monitoring"
        description="Preparing the monitoring workspace."
      />
    ),
  },
);

export default function MonitoringPage() {
  return <MonitoringPageContent />;
}
