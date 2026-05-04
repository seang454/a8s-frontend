import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const CliFeaturePageContent = dynamic(
  () => import("@/components/features/CliFeaturePageContent").then((mod) => mod.CliFeaturePageContent),
  {
    loading: () => <MarketingPageSkeleton variant="feature" />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "Build, Debug & Deploy Application with the A8S CLI",
  description:
    "Build, debug, and deploy applications with the Autonomous ISTAD A8S CLI using one command surface for auth, setup, secrets, logs, rollout tracking, status, and rollback.",
  path: "/features/cli-features",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "CLI features",
    "deployment CLI",
    "A8S CLI",
    "terminal deploy workflow",
    "debug and deploy",
    "rollout and logs",
  ],
});

export default function CliFeaturesPage() {
  return <CliFeaturePageContent />;
}
