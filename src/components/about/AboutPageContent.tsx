"use client";

import dynamic from "next/dynamic";
import { Footer, Navbar } from "@/components/layout";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  themeColors,
  withBrandOpacity,
} from "@/styles/colors";
import { AboutHero } from "./AboutHero";
import { AboutPageStyles } from "./AboutPageStyles";
import { AboutPeopleSection } from "./AboutPeopleSection";
import { AboutStats } from "./AboutStats";
import { AboutStorySection } from "./AboutStorySection";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);
const ScrollToTopButton = dynamic(
  () => import("../home/ScrollToTopButton").then((mod) => mod.ScrollToTopButton),
  { ssr: false },
);

export function AboutPageContent() {
  const { about } = useAboutI18n();
  const viewportWidth = useViewportWidth();
  const isNarrowPhone = viewportWidth < 420;
  const isPhone = viewportWidth < 480;
  const isCompactTablet = viewportWidth < 900;
  const isTablet = viewportWidth < 1024;
  const isMobile = viewportWidth < 640;
  const isCompactDesktop = viewportWidth < 1280;

  return (
    <main
      className="about-page-shell"
      style={{
        minHeight: "100vh",
        position: "relative",
        overflowX: "clip",
        color: themeColors.text,
        background: `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.03)} 20%, ${themeColors.background} 48%, ${withBrandOpacity("secondary", 0.025)} 100%)`,
      }}
    >
      <AboutPageStyles />
      <CursorGlow />
      <Particles />
      <Navbar />

      <div
        className="about-page-grid"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.045)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.045)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "30px 30px"
            : isMobile
              ? "40px 40px"
              : isTablet
                ? "52px 52px"
                : "64px 64px",
          opacity: 0.16,
          pointerEvents: "none",
        }}
      />
      <div
        className="about-page-orb about-page-orb-primary"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -160,
          left: "50%",
          transform: "translateX(-50%)",
          width: isNarrowPhone
            ? 210
            : isPhone
              ? 240
              : isMobile
                ? 320
                : isCompactTablet
                  ? 420
                  : isCompactDesktop
                    ? 520
                    : 620,
          height: isNarrowPhone
            ? 210
            : isPhone
              ? 240
              : isMobile
                ? 320
                : isCompactTablet
                  ? 420
                  : isCompactDesktop
                    ? 520
                    : 620,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.24)} 0%, transparent 62%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />
      <div
        className="about-page-orb about-page-orb-secondary"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: isNarrowPhone ? 240 : 280,
          right: isCompactTablet ? -86 : -120,
          width: isNarrowPhone ? 120 : isPhone ? 140 : isMobile ? 180 : 320,
          height: isNarrowPhone ? 120 : isPhone ? 140 : isMobile ? 180 : 320,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 68%)`,
          filter: "blur(16px)",
          pointerEvents: "none",
        }}
      />

      <section
        className="about-page-stage"
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          padding: isNarrowPhone
            ? "102px 12px 64px"
            : isPhone
              ? "106px 14px 72px"
              : isMobile
                ? "118px 18px 80px"
                : isCompactTablet
                  ? "126px 24px 92px"
                  : isTablet
                    ? "126px 30px 92px"
                    : isCompactDesktop
                      ? "136px 44px 104px"
                      : "136px 64px 108px",
        }}
      >
        <AboutHero />
        <AboutStats />
        <AboutStorySection />
        <AboutPeopleSection
          title={about.sections.mentorsTitle}
          people={about.mentorMembers}
          maxWidth={1400}
          desktopColumns={2}
          variant="mentors"
        />
        <AboutPeopleSection
          title={about.sections.teamTitle}
          people={about.teamMembers}
          maxWidth={1260}
          desktopColumns={4}
          variant="team"
        />
      </section>

      <div
        className="about-page-footer-wrap"
        style={{ position: "relative", zIndex: 1 }}
      >
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
