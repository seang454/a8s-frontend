"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { AboutStoryIcon } from "./aboutIcons";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";
import { storyCards } from "@/data/aboutData";
import type { AboutStoryCard } from "@/types/about";

function StoryPanel({
  card,
  compact,
}: {
  card: AboutStoryCard;
  compact: boolean;
}) {
  const illustration = (
    <div
      style={{
        position: "relative",
        minHeight: compact ? 146 : 170,
        borderRadius: "var(--radius-xl)",
        background: `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.82)} 0%, ${withThemeOpacity("surface", 0.6)} 100%)`,
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      >
        <div
        style={{
          position: "absolute",
          width: compact ? 126 : 156,
          height: compact ? 126 : 156,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.22)} 0%, transparent 64%)`,
          filter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: compact ? 100 : 116,
          height: compact ? 100 : 116,
          borderRadius: "50%",
          border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
          background: `radial-gradient(circle at 50% 34%, ${withBrandOpacity("primary", 0.16)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 62%, ${withThemeOpacity("surface", 0.8)} 100%)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        >
          <AboutStoryIcon
            iconKey={card.iconKey}
            size={compact ? 42 : 48}
            color={card.accent}
          />
        </div>
      <div
        style={{
          position: "absolute",
          right: compact ? -18 : -24,
          bottom: compact ? -20 : -26,
          width: compact ? 126 : 152,
          height: compact ? 48 : 60,
          borderRadius: "999px",
          background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.08)} 0%, ${withBrandOpacity("primary", 0.3)} 100%)`,
          transform: `rotate(${card.reverse ? "-8deg" : "8deg"})`,
        }}
      />
    </div>
  );

  return (
    <article
      style={{
        position: "relative",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: compact
          ? "1fr"
          : card.reverse
            ? "minmax(0, 1fr) 220px"
            : "220px minmax(0, 1fr)",
        gap: compact ? 18 : 24,
        alignItems: "center",
        padding: compact ? "22px 18px" : "24px 26px",
        borderRadius: "var(--radius-xl)",
        background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.95)} 0%, ${withThemeOpacity("surface", 0.9)} 100%)`,
        border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${card.reverse ? "88%" : "12%"} 24%, ${withBrandOpacity("primary", 0.08)} 0%, transparent 22%)`,
          pointerEvents: "none",
        }}
      />

      {compact || !card.reverse ? illustration : null}

      <div style={{ position: "relative", zIndex: 1 }}>
        <h3
          style={{
            margin: "0 0 10px",
            color: brandColors.primary,
            ...typography.cardTitle,
          }}
        >
          <LocalizedText text={card.title} />
        </h3>
        <p
          style={{
            margin: "0 0 8px",
            color: themeColors.textMuted,
            ...typography.body,
          }}
        >
          <LocalizedText text={card.description} />
        </p>
        <p
          style={{
            margin: 0,
            color: withThemeOpacity("text", 0.58),
            ...typography.caption,
          }}
        >
          <LocalizedText text={card.detail} />
        </p>
      </div>

      {!compact && card.reverse ? illustration : null}
    </article>
  );
}

export function AboutStorySection() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;

  return (
    <div
      style={{
        marginTop: isMobile ? 36 : 48,
        display: "grid",
        gap: 22,
      }}
    >
      {storyCards.map((card) => (
        <StoryPanel key={card.title} card={card} compact={isMobile} />
      ))}
    </div>
  );
}
