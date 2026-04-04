import type { Metadata } from "next";
import { ArtifactFeaturePageContent } from "@/components/features";
import { buildPageMetadata } from "@/lib/seo";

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
