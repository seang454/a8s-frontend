import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const DeploymentFeaturePageContent = dynamic(
  () =>
    import("@/components/features/DeploymentFeaturePageContent").then(
      (mod) => mod.DeploymentFeaturePageContent,
    ),
  {
    loading: () => <MarketingPageSkeleton variant="feature" />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "Deploy Your Application with A8S",
  description:
    "Deploy your application with Autonomous ISTAD A8S using one-click releases, Git integration, Helm, ArgoCD GitOps, rollback, redeploy, environment configs, autoscaling, and live logs.",
  path: "/features/deployment-features",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous A8S features",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "deployment features",
    "GitOps deployment",
    "ArgoCD",
    "Helm charts",
    "rollback and redeploy",
    "live deployment logs",
  ],
});

export default function DeploymentFeaturesPage() {
  return <DeploymentFeaturePageContent />;
}
