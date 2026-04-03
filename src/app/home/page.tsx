import type { Metadata } from "next";
import { HomePageContent } from "@/components/home";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "A8S Deployment Automation Platform",
  description:
    "Autonomous ISTAD presents A8S, a deployment automation platform for pushing code, deploying applications, managing Kubernetes releases, and monitoring production with less manual work.",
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
