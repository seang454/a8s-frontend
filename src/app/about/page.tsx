"use client";

import { AboutPageContent } from "@/components/about";
import { LocaleProvider } from "@/components/providers";

export default function AboutPage() {
  return (
    <LocaleProvider>
      <AboutPageContent />
    </LocaleProvider>
  );
}
