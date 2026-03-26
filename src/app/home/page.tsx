"use client";

import { HomePageContent } from "@/components/home";
import { LocaleProvider } from "@/components/providers";
export default function Home() {
  return (
    <LocaleProvider>
      <HomePageContent />
    </LocaleProvider>
  );
}
