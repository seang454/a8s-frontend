"use client";

import {
  CursorGlow,
  Features,
  Hero,
  HomeStyles,
  HowItWorks,
  Particles,
  SectionDivider,
  Steps,
  TechStack,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import { themeColors, withBrandOpacity } from "@/styles/colors";

export default function Home() {
  return (
    <main
      style={{
        background: themeColors.background,
        minHeight: "100vh",
        fontFamily: "var(--font-geist-sans), 'Segoe UI', sans-serif",
        color: themeColors.text,
        position: "relative",
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      <HomeStyles />
      <CursorGlow />
      <Particles />
      <Navbar />
      <Hero />
      <SectionDivider color={withBrandOpacity("primary", 0.35)} />
      <TechStack />
      <SectionDivider color={withBrandOpacity("primary", 0.2)} />
      <Features />
      <SectionDivider color={withBrandOpacity("primary", 0.2)} />
      <HowItWorks />
      <SectionDivider color={withBrandOpacity("primary", 0.2)} />
      <Steps />
      <Footer />
    </main>
  );
}
