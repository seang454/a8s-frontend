import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const LiveProjectsDashboardContent = dynamic(
  () =>
    import("@/components/dashboard/LiveProjectsDashboardContent").then(
      (mod) => mod.LiveProjectsDashboardContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="projects"
        description="Preparing your live project workspace."
      />
    ),
  },
);

export default function DashboardPage() {
  return <LiveProjectsDashboardContent />;
}
