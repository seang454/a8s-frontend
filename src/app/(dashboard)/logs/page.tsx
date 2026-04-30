import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const LogsPageContent = dynamic(
  () =>
    import("@/components/dashboard/LogsPageContent").then(
      (mod) => mod.LogsPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="logs"
        description="Preparing the logs workspace."
      />
    ),
  },
);

export default function LogsPage() {
  return <LogsPageContent />;
}
