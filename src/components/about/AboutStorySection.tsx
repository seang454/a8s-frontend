"use client";

import { useRef } from "react";
import ScrollStack, { ScrollStackItem } from "@/components/ScrollStack";
import { LocalizedText } from "@/components/LocalizedText";
import { useInView } from "@/hooks/useInView";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { storyCards } from "@/data/aboutData";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type { AboutStoryCard } from "@/types/about";
import { AboutStoryIcon } from "./aboutIcons";

function HistoryFeatureVisual({
  card,
  compact,
  isPhone,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
}) {
  return (
    <div
      className="about-story-feature-visual"
      style={{
        position: "relative",
        minHeight: isPhone ? 232 : compact ? 280 : 420,
        borderRadius: "var(--radius-2xl)",
        overflow: "hidden",
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.86)} 100%)`,
        border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 16% 18%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 28%), radial-gradient(circle at 86% 88%, ${withBrandOpacity("secondary", 0.14)} 0%, transparent 30%)`,
        }}
      />

      <div
        className="about-story-feature-window"
        style={{
          position: "absolute",
          left: isPhone ? 14 : compact ? 18 : 30,
          top: isPhone ? 14 : compact ? 18 : 28,
          width: isPhone ? "74%" : compact ? "68%" : "60%",
          height: isPhone ? 144 : compact ? 168 : 232,
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${withThemeOpacity("text", 0.16)}`,
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.66)} 100%)`,
          boxShadow: `0 18px 38px ${withThemeOpacity("shadow", 0.12)}`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            padding: isPhone
              ? "10px 12px 9px"
              : compact
                ? "12px 14px 10px"
                : "14px 18px 12px",
          }}
        >
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: withThemeOpacity("text", 0.6),
                opacity: 0.72 - dot * 0.12,
              }}
            />
          ))}
        </div>
        <svg
          viewBox="0 0 320 170"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: isPhone
              ? "36px 10px 10px"
              : compact
                ? "42px 12px 12px"
                : "50px 16px 16px",
            width: "calc(100% - 24px)",
            height: "calc(100% - 58px)",
          }}
        >
          <defs>
            <linearGradient id="about-history-line" x1="0%" x2="100%">
              <stop offset="0%" stopColor={withBrandOpacity("secondary", 0.92)} />
              <stop offset="100%" stopColor={withBrandOpacity("primary", 0.98)} />
            </linearGradient>
          </defs>
          <path
            d="M8 110 C56 108, 86 52, 126 68 S206 136, 246 88 S300 42, 312 82"
            fill="none"
            stroke="url(#about-history-line)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {[34, 90, 154, 224, 286].map((x, pointIndex) => (
            <circle
              key={x}
              cx={x}
              cy={[104, 72, 80, 112, 62][pointIndex]}
              r="5.5"
              fill="white"
              opacity="0.88"
            />
          ))}
        </svg>
      </div>

      <div
        className="about-story-feature-console"
        style={{
          position: "absolute",
          right: isPhone ? 14 : compact ? 16 : 26,
          bottom: isPhone ? 14 : compact ? 18 : 30,
          width: isPhone ? 122 : compact ? 138 : 188,
          height: isPhone ? 108 : compact ? 128 : 162,
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withThemeOpacity("surface", 0.74)} 100%)`,
          boxShadow: `0 16px 36px ${withThemeOpacity("shadow", 0.12)}`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: isPhone ? 12 : compact ? 16 : 22,
            left: isPhone ? 12 : compact ? 14 : 18,
            right: isPhone ? 12 : compact ? 14 : 18,
            display: "grid",
            gap: isPhone ? 8 : 10,
          }}
        >
          <div
            style={{
              width: isPhone ? 42 : compact ? 48 : 64,
              height: 6,
              borderRadius: 999,
              background: withBrandOpacity("primary", 0.94),
            }}
          />
          <div
            style={{
              width: "100%",
              height: 8,
              borderRadius: 999,
              background: withThemeOpacity("text", 0.12),
            }}
          />
          <div
            style={{
              width: "74%",
              height: 8,
              borderRadius: 999,
              background: withThemeOpacity("text", 0.1),
            }}
          />
          <div
            style={{
              width: "62%",
              height: 8,
              borderRadius: 999,
              background: withThemeOpacity("text", 0.08),
            }}
          />
        </div>
      </div>

      <div
        className="about-story-feature-orb"
        style={{
          position: "absolute",
          right: isPhone ? 64 : compact ? 76 : 116,
          top: isPhone ? 100 : compact ? 112 : 136,
          width: isPhone ? 76 : compact ? 84 : 110,
          height: isPhone ? 76 : compact ? 84 : 110,
          borderRadius: "50%",
          background: `radial-gradient(circle at 34% 30%, ${withBrandOpacity("primary", 0.24)} 0%, ${withThemeOpacity("surfaceStrong", 0.96)} 62%, ${withThemeOpacity("surface", 0.82)} 100%)`,
          border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 0 0 18px ${withBrandOpacity("primary", 0.05)}, 0 20px 48px ${withThemeOpacity("shadow", 0.14)}`,
        }}
      >
        <AboutStoryIcon
          iconKey={card.iconKey}
          size={isPhone ? 30 : compact ? 34 : 46}
          color={card.accent}
        />
      </div>
    </div>
  );
}

function SupportFeatureVisual({
  card,
  compact,
  isPhone,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
}) {
  return (
    <div
      className="about-story-support-visual"
      style={{
        position: "relative",
        minHeight: isPhone ? 232 : compact ? 280 : 420,
        borderRadius: "var(--radius-2xl)",
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`,
        border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div className="about-story-support-sheen" aria-hidden="true" />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${card.reverse ? "84%" : "16%"} 20%, ${withBrandOpacity("primary", 0.18)} 0%, transparent 28%), radial-gradient(circle at ${card.reverse ? "18%" : "86%"} 84%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 28%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: isPhone ? 20 : compact ? 26 : 38,
          [card.reverse ? "right" : "left"]: isPhone ? 18 : compact ? 22 : 30,
          width: isPhone ? "60%" : compact ? "56%" : "48%",
          height: isPhone ? 126 : compact ? 144 : 184,
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${withThemeOpacity("text", 0.1)}`,
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.82)} 0%, ${withThemeOpacity("surface", 0.62)} 100%)`,
          boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.12)}`,
          transform: `rotate(${card.reverse ? "-5deg" : "5deg"})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: isPhone ? 18 : compact ? 24 : 34,
          [card.reverse ? "left" : "right"]: isPhone ? 18 : compact ? 22 : 30,
          width: isPhone ? "56%" : compact ? "52%" : "42%",
          height: isPhone ? 102 : compact ? 120 : 148,
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.88)} 0%, ${withThemeOpacity("surface", 0.68)} 100%)`,
          boxShadow: `0 18px 34px ${withThemeOpacity("shadow", 0.1)}`,
          transform: `rotate(${card.reverse ? "4deg" : "-4deg"})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: isPhone ? 12 : compact ? 16 : 18,
            left: isPhone ? 12 : compact ? 14 : 16,
            right: isPhone ? 12 : compact ? 14 : 16,
            display: "grid",
            gap: 9,
          }}
        >
          <div
            style={{
              width: isPhone ? 40 : compact ? 46 : 58,
              height: 5,
              borderRadius: 999,
              background: withBrandOpacity("primary", 0.96),
            }}
          />
          <div
            style={{
              width: "100%",
              height: 8,
              borderRadius: 999,
              background: withThemeOpacity("text", 0.1),
            }}
          />
          <div
            style={{
              width: "72%",
              height: 8,
              borderRadius: 999,
              background: withThemeOpacity("text", 0.08),
            }}
          />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          width: isPhone ? 164 : compact ? 194 : 244,
          height: isPhone ? 164 : compact ? 194 : 244,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.18)} 0%, transparent 66%)`,
          filter: "blur(4px)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: isPhone ? 124 : compact ? 146 : 186,
          height: isPhone ? 124 : compact ? 146 : 186,
          borderRadius: "50%",
          border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
          background: `radial-gradient(circle at 50% 32%, ${withBrandOpacity("primary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.96)} 62%, ${withThemeOpacity("surface", 0.82)} 100%)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 0 0 18px ${withBrandOpacity("primary", 0.05)}, 0 20px 46px ${withThemeOpacity("shadow", 0.14)}`,
        }}
      >
        <AboutStoryIcon
          iconKey={card.iconKey}
          size={isPhone ? 48 : compact ? 58 : 78}
          color={card.accent}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 26,
          right: 26,
          bottom: 28,
          height: 30,
          borderRadius: 999,
          background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.06)} 0%, ${withBrandOpacity("primary", 0.18)} 50%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
          filter: "blur(18px)",
        }}
      />
    </div>
  );
}

function FeatureStoryVisual({
  card,
  compact,
  isPhone,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
}) {
  if (card.iconKey === "history") {
    return <HistoryFeatureVisual card={card} compact={compact} isPhone={isPhone} />;
  }

  return <SupportFeatureVisual card={card} compact={compact} isPhone={isPhone} />;
}

const storyFeatureMeta: Record<
  AboutStoryCard["iconKey"],
  { eyebrow: string; chips: [string, string] }
> = {
  history: {
    eyebrow: "Origin Story",
    chips: ["Student-built", "From pain to platform"],
  },
  vision: {
    eyebrow: "Future Flow",
    chips: ["Invisible boundary", "Single-click launch"],
  },
  mission: {
    eyebrow: "Core Purpose",
    chips: ["Automation-first", "Built to scale"],
  },
};

function StoryPanel({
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
  const featureMeta = storyFeatureMeta[card.iconKey];

  return (
    <article
      className={
        inView
          ? "about-page-reveal about-story-card about-story-feature is-visible"
          : "about-page-reveal about-story-card about-story-feature"
      }
      style={{
        position: "relative",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: compact
          ? "1fr"
          : card.reverse
            ? "minmax(460px, 1fr) minmax(400px, 1.02fr)"
            : "minmax(400px, 1.02fr) minmax(460px, 1fr)",
        gap: compact ? (isPhone ? 22 : 30) : 56,
        alignItems: "center",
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
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${card.reverse ? "84%" : "12%"} 18%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 24%), radial-gradient(circle at ${card.reverse ? "12%" : "88%"} 84%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 26%)`,
          pointerEvents: "none",
        }}
      />

      {compact || !card.reverse ? (
        <FeatureStoryVisual card={card} compact={compact} isPhone={isPhone} />
      ) : null}

      <div
        className="about-story-feature-content"
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: compact ? "100%" : 640,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: compact ? "8px 12px" : "10px 14px",
            marginBottom: compact ? 18 : 22,
            borderRadius: 999,
            border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
            background: withBrandOpacity("primary", 0.08),
            color: brandColors.primary,
            ...typography.eyebrow,
            letterSpacing: "0.12em",
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: brandColors.primary,
              boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.16)}`,
            }}
          />
          <LocalizedText text={featureMeta.eyebrow} />
        </div>

        <h3
          style={{
            margin: 0,
            background: brandGradients.diagonal,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            ...typography.title,
            fontSize: compact ? (isPhone ? 30 : 36) : 60,
            lineHeight: compact ? 1.02 : 0.95,
            letterSpacing: "-0.05em",
            fontWeight: fontWeights.black,
          }}
        >
          <LocalizedText text={card.title} />
        </h3>

        <p
          style={{
            margin: compact ? "18px 0 0" : "22px 0 0",
            color: themeColors.textMuted,
            ...typography.body,
            fontSize: compact ? (isPhone ? 14 : 15) : 18,
            lineHeight: 1.6,
            maxWidth: compact ? "100%" : 620,
            textWrap: "balance",
          }}
        >
          <LocalizedText text={card.description} />
        </p>

        <p
          style={{
            margin: compact ? "14px 0 0" : "18px 0 0",
            color: withThemeOpacity("text", 0.64),
            ...typography.body,
            fontSize: compact ? (isPhone ? 14 : 15) : 18,
            lineHeight: 1.6,
            maxWidth: compact ? "100%" : 620,
            textWrap: "pretty",
          }}
        >
          <LocalizedText text={card.detail} />
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: compact ? 18 : 24,
          }}
        >
          {featureMeta.chips.map((item) => (
            <div
              key={item}
              className="about-story-feature-chip"
              style={{ position: "relative" }}
            >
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

export function AboutStorySection() {
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 560;
  const useStack = viewportWidth >= 1200;
  const compact = viewportWidth < 1200;
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, 0.14);

  return (
    <div
      ref={sectionRef}
      style={{
        marginTop: isPhone ? 44 : compact ? 52 : 72,
        display: "grid",
        gap: isPhone ? 20 : compact ? 24 : 30,
      }}
    >
      {useStack ? (
        <ScrollStack
          className="about-story-scroll-stack"
          useWindowScroll
          itemDistance={116}
          itemScale={0.028}
          itemStackDistance={24}
          stackPosition="14%"
          scaleEndPosition="6%"
          baseScale={0.96}
          rotationAmount={0.08}
          blurAmount={0.06}
          topPadding="0px"
          bottomPadding="50vh"
        >
          {storyCards.map((card, index) => (
            <ScrollStackItem
              key={card.title}
              itemClassName="about-story-stack-item"
              itemStyle={{ zIndex: index + 1 }}
            >
              <StoryPanel
                card={card}
                compact={false}
                isPhone={false}
                inView={inView}
                index={index}
              />
            </ScrollStackItem>
          ))}
        </ScrollStack>
      ) : (
        <>
          {storyCards.map((card, index) => (
            <StoryPanel
              key={card.title}
              card={card}
              compact={compact}
              isPhone={isPhone}
              inView={inView}
              index={index}
            />
          ))}
        </>
      )}
    </div>
  );
}
