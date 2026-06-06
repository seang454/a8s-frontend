import type { Metadata } from "next";
import { PricingPageContent } from "@/components/pricing/PricingPageContent";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "A8S Pricing Plans",
  description:
    "Compare A8S pricing plans for monolithic deployments, databases, backups, microservices routing, analytics, alerting, and custom workspace resources.",
  path: "/pricing",
  keywords: [
    "A8S pricing",
    "Autonomous pricing",
    "A8S plans",
    "Kubernetes platform pricing",
    "DevOps platform plans",
    "workspace quota pricing",
  ],
});

export default function PricingPage() {
  return <PricingPageContent />;
}
