"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { impactStats } from "../../data/aboutData";
import {
  brandColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";

export function AboutStats() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;

  return (
    <div
      style={{
        marginTop: isMobile ? 28 : 34,
        display: "grid",
        gridTemplateColumns: isMobile
          ? "repeat(2, minmax(0, 1fr))"
          : "repeat(4, minmax(0, 1fr))",
        gap: isMobile ? 10 : 14,
      }}
    >
      {impactStats.map((stat) => (
        <div
          key={stat.label}
          style={{
            padding: isMobile ? "14px 10px" : "16px 14px",
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
            background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withThemeOpacity("surface", 0.88)} 100%)`,
            textAlign: "center",
          }}
        >
          <div
            style={{
              marginBottom: 6,
              color: brandColors.primary,
              ...typography.bodyStrong,
              fontSize: isMobile ? 15 : 18,
            }}
          >
            <LocalizedText text={stat.value} />
          </div>
          <div
            style={{
              color: withThemeOpacity("text", 0.58),
              ...typography.caption,
              fontSize: isMobile ? 11 : 13,
            }}
          >
            <LocalizedText text={stat.label} />
          </div>
        </div>
      ))}
    </div>
  );
}
