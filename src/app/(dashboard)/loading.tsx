import { RouteLoadingScreen } from "@/components/loading/RouteLoadingScreen";

export default function DashboardLoading() {
  return (
    <RouteLoadingScreen
      description="Preparing your protected workspace."
      status="Opening dashboard"
      tone="dashboard"
    />
  );
}
