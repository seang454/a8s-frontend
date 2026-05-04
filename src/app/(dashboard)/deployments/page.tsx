import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const LiveDatabaseDeploymentsPageContent = dynamic(
  () =>
    import("@/components/deployments/LiveDatabaseDeploymentsPageContent").then(
      (mod) => mod.LiveDatabaseDeploymentsPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="deployments"
        description="Preparing your database deployment overview."
      />
    ),
  },
);

export default function DeploymentsPage() {
  return <LiveDatabaseDeploymentsPageContent />;
}
