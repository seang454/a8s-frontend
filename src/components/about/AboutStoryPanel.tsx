import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  brandGradients,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { getResponsiveTitleTypography } from "@/styles/typography";
import type { AboutStoryCard } from "@/types/about";
import { FeatureStoryVisual } from "./AboutStoryVisuals";

export function StoryPanel({
  card,
  compact,
  isPhone,
  inView,
  index,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
  inView: boolean;
  index: number;
}) {
  return (
    <article
      className={`${
        inView
          ? "about-page-reveal about-story-card about-story-feature is-visible"
          : "about-page-reveal about-story-card about-story-feature"
      } relative overflow-hidden grid items-center`}
      style={{
        gridTemplateColumns: compact
          ? "1fr"
          : card.reverse
            ? "minmax(460px, 1fr) minmax(400px, 1.02fr)"
            : "minmax(400px, 1.02fr) minmax(460px, 1fr)",
        gap: compact ? (isPhone ? 22 : 30) : 56,
        padding: compact
          ? isPhone
            ? "22px 16px 20px"
            : "28px 20px 26px"
          : "44px 48px",
        borderRadius: "var(--radius-2xl)",
        minHeight: compact ? undefined : 520,
        border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
        background: `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.9)} 100%)`,
        ["--about-reveal-delay" as string]: `${index * 110}ms`,
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at ${card.reverse ? "84%" : "12%"} 18%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 24%), radial-gradient(circle at ${card.reverse ? "12%" : "88%"} 84%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 26%)`,
        }}
      />

      {compact || !card.reverse ? (
        <FeatureStoryVisual card={card} compact={compact} isPhone={isPhone} />
      ) : null}

      <div
        className="about-story-feature-content relative z-1"
        style={{
          maxWidth: compact ? "100%" : 640,
        }}
      >
        <div
          className="inline-flex items-center gap-2.5 rounded-full text-primary type-eyebrow"
          style={{
            padding: compact ? "8px 12px" : "10px 14px",
            marginBottom: compact ? 18 : 22,
            border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
            background: withBrandOpacity("primary", 0.08),
            letterSpacing: "0.12em",
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: brandColors.primary,
              boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.16)}`,
            }}
          />
          <LocalizedText text={card.eyebrow} />
        </div>

        <h3
          className="m-0 type-title weight-black"
          style={{
            ...getResponsiveTitleTypography(
              compact ? (isPhone ? 479 : 960) : 1440,
              {
                fontSize: {
                  phone: 30,
                  mobile: 36,
                  desktop: 60,
                },
                lineHeight: {
                  phone: 1.24,
                  default: compact ? 1.24 : 1.16,
                },
                letterSpacing: "-0.05em",
              },
            ),
            background: brandGradients.diagonal,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            paddingTop: "0.06em",
            paddingBottom: "0.12em",
            minHeight: compact ? "1.42em" : "1.3em",
          }}
        >
          <LocalizedText text={card.title} />
        </h3>

        <p
          className="text-muted type-card-description"
          style={{
            margin: compact ? "18px 0 0" : "22px 0 0",
            lineHeight: 1.6,
            maxWidth: compact ? "100%" : 620,
            textWrap: "balance",
          }}
        >
          <LocalizedText text={card.description} />
        </p>

        <p
          className="type-card-description"
          style={{
            margin: compact ? "14px 0 0" : "18px 0 0",
            color: withThemeOpacity("text", 0.64),
            lineHeight: 1.6,
            maxWidth: compact ? "100%" : 620,
            textWrap: "pretty",
          }}
        >
          <LocalizedText text={card.detail} />
        </p>

        <div
          className="flex flex-wrap gap-2.5"
          style={{
            marginTop: compact ? 18 : 24,
          }}
        >
          {card.chips.map((item) => (
            <div key={item} className="about-story-feature-chip relative">
              <LocalizedText text={item} />
            </div>
          ))}
        </div>
      </div>

      {!compact && card.reverse ? (
        <FeatureStoryVisual card={card} compact={compact} isPhone={false} />
      ) : null}
    </article>
  );
}
