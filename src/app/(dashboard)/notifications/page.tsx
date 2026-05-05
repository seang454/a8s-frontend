import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const NotificationsPageContent = dynamic(
  () =>
    import("@/components/dashboard/NotificationsPageContent").then(
      (mod) => mod.NotificationsPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="notifications"
        description="Preparing your notification center."
      />
    ),
  },
);

export default function NotificationsPage() {
  return <NotificationsPageContent />;
}
