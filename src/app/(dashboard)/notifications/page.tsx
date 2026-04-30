import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const NotificationsPageContent = dynamic(
  () =>
    import("@/components/dashboard/NotificationsPageContent").then(
      (mod) => mod.NotificationsPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="notifications"
        description="Preparing your notification center."
      />
    ),
  },
);

export default function NotificationsPage() {
  return <NotificationsPageContent />;
}
