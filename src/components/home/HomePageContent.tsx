"use client";

import dynamic from "next/dynamic";
import GlobeDemo from "@/components/globe-demo";
import { SectionDivider } from "./SectionDivider";
import { withBrandOpacity } from "@/styles/colors";

const TechStack = dynamic(
  () => import("./TechStack").then((mod) => mod.TechStack),
);
const Features = dynamic(
  () => import("./Features").then((mod) => mod.Features),
);
const HowItWorks = dynamic(
  () => import("./HowItWorks").then((mod) => mod.HowItWorks),
);
const Steps = dynamic(
  () => import("./Steps").then((mod) => mod.Steps),
);

export function HomePageContent() {
  return (
    <main
      className="min-h-screen text-content relative overflow-x-hidden isolate bg-transparent"
      style={{
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      <div className="home-guide-stage relative z-1">
        <div className="home-guide-content">
          <GlobeDemo />
          <SectionDivider color={withBrandOpacity("primary", 0.35)} />

          <TechStack />
          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <Features />
          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <HowItWorks />
          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <Steps />
        </div>
      </div>
    </main>
  );
}
