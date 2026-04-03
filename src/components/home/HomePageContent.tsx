"use client";

import dynamic from "next/dynamic";
import { GuideMascot } from "./GuideMascot";
import { Hero } from "./Hero";
import { HomeStyles } from "./HomeStyles";
import { SectionDivider } from "./SectionDivider";
import { Footer, Navbar } from "@/components/layout";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useHomeGuide } from "@/hooks/useHomeGuide";
import { themeColors, withBrandOpacity } from "@/styles/colors";

const CursorGlow = dynamic(
  () => import("./CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("./Particles").then((mod) => mod.Particles),
  { ssr: false },
);
const ScrollToTopButton = dynamic(
  () => import("./ScrollToTopButton").then((mod) => mod.ScrollToTopButton),
  { ssr: false },
);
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
  const { messages } = useHomeI18n();
  const guideSectionMessages = messages.guideMessages;
  const {
    activeGuideSection,
    guideTrackRef,
    setFeaturesAnchorRef,
    setServicesAnchorRef,
    setHowItWorksAnchorRef,
    setStepsAnchorRef,
    setTechStackAnchorRef,
    stageRef,
  } = useHomeGuide();

  return (
    <main
      style={{
        background: `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.02)} 26%, ${themeColors.background} 58%, ${withBrandOpacity("secondary", 0.018)} 100%)`,
        minHeight: "100vh",
        color: themeColors.text,
        position: "relative",
        overflowX: "hidden",
        isolation: "isolate",
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      <HomeStyles />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          background: `radial-gradient(circle at 8% 14%, ${withBrandOpacity("primary", 0.08)} 0%, transparent 24%), radial-gradient(circle at 88% 26%, ${withBrandOpacity("secondary", 0.06)} 0%, transparent 22%), radial-gradient(circle at 54% 74%, ${withBrandOpacity("primary", 0.04)} 0%, transparent 26%)`,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgb(255 255 255 / 0.018) 0%, transparent 12%, transparent 88%, rgb(255 255 255 / 0.014) 100%)",
        }}
      />
      <CursorGlow />
      <Particles />
      <Navbar />
      <div
        ref={stageRef}
        className="home-guide-stage"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div className="home-guide-float">
          <div ref={guideTrackRef} className="home-guide-float-track">
            <GuideMascot
              autoMessageKey={activeGuideSection}
              autoShowMessage
              autoHideMs={3200}
              greetingText={guideSectionMessages[activeGuideSection]}
            />
          </div>
        </div>

        <div className="home-guide-content">
          <Hero />
          <SectionDivider color={withBrandOpacity("primary", 0.35)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-left home-guide-anchor-tech-stack">
            <div
              ref={setTechStackAnchorRef}
              className="home-guide-section-anchor home-guide-section-anchor-tech-stack"
              aria-hidden="true"
            />
            <TechStack servicesAnchorRef={setServicesAnchorRef} />
          </div>

          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-right">
            <div
              ref={setFeaturesAnchorRef}
              className="home-guide-section-anchor"
              aria-hidden="true"
            />
            <Features />
          </div>

          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-left">
            <div
              ref={setHowItWorksAnchorRef}
              className="home-guide-section-anchor"
              aria-hidden="true"
            />
            <HowItWorks />
          </div>

          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-right">
            <div
              ref={setStepsAnchorRef}
              className="home-guide-section-anchor"
              aria-hidden="true"
            />
            <Steps />
          </div>
        </div>
      </div>
      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
