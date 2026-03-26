"use client";

import { AboutPageContent } from "@/components/about";
import { I18nProvider } from "@/components/providers";

export default function AboutPage() {
  return (
    <I18nProvider>
      <AboutPageContent />
    </I18nProvider>
  );
}
