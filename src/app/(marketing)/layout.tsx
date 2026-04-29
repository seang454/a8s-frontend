"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Footer, Navbar } from "@/components/layout";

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
    return children;
  }

  return (
    <>
      <Navbar preferDockedStyle />
      {children}
      <Footer />
      <ScrollToTopButton />
    </>
  );
}
