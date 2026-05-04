import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const ArtifactFeaturePageContent = dynamic(
  () =>
    import("@/components/features/ArtifactFeaturePageContent").then(
      (mod) => mod.ArtifactFeaturePageContent,
    ),
  {
    loading: () => <MarketingPageSkeleton variant="feature" />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "Secure, Scan, and Ship Trusted Artifacts with A8S",
  description:
    "Secure and scan trusted artifacts with Autonomous ISTAD A8S using Harbor, Trivy vulnerability scanning, project-level RBAC, webhooks, and immutable audit logs.",
  path: "/features/artifact-features",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "artifact features",
    "artifact registry",
    "Harbor registry",
    "Trivy scanning",
    "project-level RBAC",
    "immutable audit log",
  ],
});

export default function ArtifactFeaturesPage() {
  return <ArtifactFeaturePageContent />;
}
