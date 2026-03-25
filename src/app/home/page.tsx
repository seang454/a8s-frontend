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
import { withBrandOpacity } from "@/styles/colors";

export default function Home() {
  return (
    <main
      style={{
        background: "#0a0a0a",
        minHeight: "100vh",
        fontFamily: "'Inter','Segoe UI',sans-serif",
        color: "#fff",
        position: "relative",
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
