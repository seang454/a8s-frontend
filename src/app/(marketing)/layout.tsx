"use client";

import dynamic from "next/dynamic";
import { type ReactNode, Suspense } from "react";
import { usePathname } from "next/navigation";
import { Footer, Navbar } from "@/components/layout";
import { MarketingPageSkeleton } from "@/components/loading/PageSkeletons";

const ScrollToTopButton = dynamic(
  () => import("@/components/layout/ScrollToTopButton").then((mod) => mod.ScrollToTopButton),
  { ssr: false },
);

const CHROMELESS_MARKETING_PATHS = new Set([
  "/sign-in",
  "/sign-out",
]);

export default function MarketingLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const pathname = usePathname();

  if (CHROMELESS_MARKETING_PATHS.has(pathname)) {
    return (
      <div className="relative min-h-screen bg-transparent text-content">
        {children}
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-transparent text-content">
      <Navbar preferDockedStyle />
      <div className="flex-1 animate-page-enter">
        <Suspense fallback={<MarketingPageSkeleton />}>
          {children}
        </Suspense>
      </div>
      <Footer />
      <ScrollToTopButton />
    </div>
  );
}
