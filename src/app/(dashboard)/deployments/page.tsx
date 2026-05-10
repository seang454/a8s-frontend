import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const LiveDeploymentsPageContent = dynamic(
  () =>
    import("@/components/deployments/LiveDeploymentDetail/LiveDeploymentsPageContent").then(
      (mod) => mod.LiveDeploymentsPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="deployments"
        description="Preparing your deployment overview."
      />
    ),
  },
);

export default function DeploymentsPage() {
  return <LiveDeploymentsPageContent />;
}
