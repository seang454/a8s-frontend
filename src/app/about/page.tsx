"use client";

import { HomeI18nProvider } from "@/components/home";
import { AboutPageContent } from "@/components/about";

export default function AboutPage() {
  return (
    <HomeI18nProvider>
      <AboutPageContent />
    </HomeI18nProvider>
  );
}
