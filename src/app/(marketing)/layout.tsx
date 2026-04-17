"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Footer, Navbar } from "@/components/layout";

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
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
