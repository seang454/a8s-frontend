import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const AboutPageContent = dynamic(
  () => import("@/components/about/AboutPageContent").then((mod) => mod.AboutPageContent),
  {
    loading: () => <MarketingPageSkeleton />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "About A8S and the Autonomous ISTAD Team",
  description:
    "About A8S means meeting the Autonomous ISTAD A8S team building practical DevOps workflows, release automation, platform engineering, and cloud-native delivery for modern applications.",
  path: "/about",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous team",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "A8S team",
    "DevOps engineers",
    "cloud-native team",
    "automation experts",
  ],
});

export default function AboutPage() {
  return <AboutPageContent />;
}
