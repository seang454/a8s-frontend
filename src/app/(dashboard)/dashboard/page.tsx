import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const LiveProjectsDashboardContent = dynamic(
  () =>
    import("@/components/dashboard/LiveProjectsDashboardContent").then(
      (mod) => mod.LiveProjectsDashboardContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="projects"
        description="Preparing your live project workspace."
      />
    ),
  },
);

export default function DashboardPage() {
  return <LiveProjectsDashboardContent />;
}
