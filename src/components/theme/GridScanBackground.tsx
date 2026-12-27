"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useThemeContext } from "@/components/theme/ThemeProvider";

const GridScan = dynamic(() => import("@/components/ui/GridScan"), {
  ssr: false,
});

export const MARKETING_PREFIXES = [
  "/",
  "/home",
  "/about",
  "/features",
  "/pricing",
  "/contact",
  "/sign-in",
  "/sign-out",
];

export function isMarketingPath(pathname: string | null) {
  return (
    pathname === "/" ||
    MARKETING_PREFIXES.some(
      (prefix) => prefix !== "/" && Boolean(pathname?.startsWith(prefix)),
    )
  );
}

/** Decorative backdrop for marketing pages. App pages stay on a plain canvas. */
export function GridScanBackground() {
  const { theme } = useThemeContext();
  const pathname = usePathname();
  const isLight = theme === "light";

  if (!isMarketingPath(pathname)) {
    return null;
  }

  return (
    <div
      className="a8s-gridscan-layer"
      aria-hidden="true"
      style={{
        opacity: isLight ? 0.68 : 0.74,
      }}
    >
      <GridScan
        lightMode={isLight}
        linesColor={isLight ? "#c5d4e0" : "#394652"}
        scanColor={isLight ? "#2e4f6b" : "#5f7f98"}
        cells={8}
        depth={3}
        depthFade={0.62}
        lineThickness={1}
        shading={isLight ? 0.38 : 0.46}
        reflection={isLight ? 0.24 : 0.28}
        parallax={0.6}
        scanDuration={2.4}
        scanDelay={1.6}
        trail={0.5}
        glow={isLight ? 0.45 : 0.55}
        clickEffect="ping"
        interactive
        autoScan
        points
        intro
        dpr={1}
        maxFps={36}
      />
    </div>
  );
}
