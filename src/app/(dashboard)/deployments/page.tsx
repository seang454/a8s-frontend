import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const LiveDatabaseDeploymentsPageContent = dynamic(
  () =>
    import("@/components/deployments/LiveDatabaseDeploymentsPageContent").then(
      (mod) => mod.LiveDatabaseDeploymentsPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="deployments"
        description="Preparing your database deployment overview."
      />
    ),
  },
);

export default function DeploymentsPage() {
  return <LiveDatabaseDeploymentsPageContent />;
}
