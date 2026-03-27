"use client";

import { HeartHandshake, Users } from "lucide-react";
import { CursorGlow, Particles } from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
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
import { mentorMembers, teamMembers } from "@/data/aboutData";

export function AboutPageContent() {
  const viewportWidth = useViewportWidth();
  const isTablet = viewportWidth < 1024;
  const isMobile = viewportWidth < 640;

  return (
    <main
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
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.045)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.045)} 1px, transparent 1px)`,
          backgroundSize: isMobile ? "40px 40px" : "64px 64px",
          opacity: 0.16,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -160,
          left: "50%",
          transform: "translateX(-50%)",
          width: isMobile ? 320 : 620,
          height: isMobile ? 320 : 620,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.24)} 0%, transparent 62%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 280,
          right: -120,
          width: isMobile ? 180 : 320,
          height: isMobile ? 180 : 320,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 68%)`,
          filter: "blur(16px)",
          pointerEvents: "none",
        }}
      />

      <section
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          padding: isMobile
            ? "118px 22px 80px"
            : isTablet
              ? "126px 40px 92px"
              : "136px 64px 108px",
        }}
      >
        <AboutHero />
        <AboutStats />
        <AboutStorySection />
        <AboutPeopleSection
          title="Our Mentors"
          Icon={HeartHandshake}
          people={mentorMembers}
          maxWidth={1400}
          desktopColumns={2}
          variant="mentors"
        />
        <AboutPeopleSection
          title="Our Team"
          Icon={Users}
          people={teamMembers}
          maxWidth={1260}
          desktopColumns={4}
          variant="team"
        />
      </section>

      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
    </main>
  );
}
