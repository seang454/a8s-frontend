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
      <SectionDivider color="rgba(249,115,22,.35)" />
      <TechStack />
      <SectionDivider color="rgba(249,115,22,.2)" />
      <Features />
      <SectionDivider color="rgba(249,115,22,.2)" />
      <HowItWorks />
      <SectionDivider color="rgba(249,115,22,.2)" />
      <Steps />
      <Footer />
    </main>
  );
}
