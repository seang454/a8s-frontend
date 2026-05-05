import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const GuidePageContent = dynamic(
  () =>
    import("@/components/dashboard/GuidePageContent").then(
      (mod) => mod.GuidePageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="guide"
        description="Preparing the guide workspace."
      />
    ),
  },
);

export default function GuidePage() {
  return <GuidePageContent />;
}
