import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const MonitorFeaturePageContent = dynamic(
  () =>
    import("@/components/features/MonitorFeaturePageContent").then((mod) => mod.MonitorFeaturePageContent),
  {
    loading: () => <MarketingPageSkeleton variant="feature" />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "Monitor Your Application with A8S",
  description:
    "Monitor your application with Autonomous ISTAD A8S using dashboards, live logs, alert routing, observability coverage, service health, and production visibility in one place.",
  path: "/features/monitor-features",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "monitor features",
    "application monitoring",
    "observability dashboard",
    "live logs",
    "alerting and metrics",
    "service health monitoring",
  ],
});

export default function MonitorFeaturesPage() {
  return <MonitorFeaturePageContent />;
}
