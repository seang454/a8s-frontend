import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const GuidePageContent = dynamic(
  () =>
    import("@/components/dashboard/GuidePageContent").then(
      (mod) => mod.GuidePageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="guide"
        description="Preparing the guide workspace."
      />
    ),
  },
);

export default function GuidePage() {
  return <GuidePageContent />;
}
