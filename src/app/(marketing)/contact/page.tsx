import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const ContactPageContent = dynamic(
  () => import("@/components/contact/ContactPageContent").then((mod) => mod.ContactPageContent),
  {
    loading: () => <MarketingPageSkeleton />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "Get in Touch with Autonomous ISTAD A8S",
  description:
    "Get in touch with Autonomous ISTAD A8S for product demos, deployment support, GitOps workflows, DevOps automation, and production guidance for your next release.",
  path: "/contact",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous contact",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "contact A8S",
    "deployment support",
    "DevOps consultation",
    "GitOps support",
  ],
});

export default function ContactPage() {
  return <ContactPageContent />;
}
