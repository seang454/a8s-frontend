import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";
import { buildPageMetadata } from "@/lib/seo";

const HomePageContent = dynamic(
  () => import("@/components/home/HomePageContent").then((mod) => mod.HomePageContent),
  {
    loading: () => <MarketingPageSkeleton />,
  },
);

export const metadata: Metadata = buildPageMetadata({
  title: "Push Deploy Done with Autonomous A8S",
  description:
    "Push code, deploy faster, and get to done with Autonomous ISTAD A8S, a deployment automation platform for Kubernetes releases, production tooling, and release visibility.",
  path: "/home",
  keywords: [
    "Autonomous",
    "A8S",
    "Autonomous A8S",
    "Autonomous ISTAD",
    "A8S ISTAD",
    "deployment automation",
    "production tooling",
    "release management",
    "Kubernetes platform",
    "DevOps platform",
  ],
});

export default function Home() {
  return <HomePageContent />;
}
