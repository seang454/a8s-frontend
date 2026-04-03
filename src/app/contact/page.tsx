import type { Metadata } from "next";
import { ContactPageContent } from "@/components/contact";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Autonomous A8S",
  description:
    "Talk to Autonomous ISTAD A8S about demos, deployment help, GitOps workflows, DevOps automation, and production support.",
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
