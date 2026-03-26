"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { spotlightMembers } from "@/data/aboutData";
import { brandColors, themeColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import { AboutHeroMemberCard } from "./AboutHeroMemberCard";
import { AboutHeroSpotlightPanel } from "./AboutHeroSpotlightPanel";
import { AboutHeroStyles } from "./AboutHeroStyles";

export function AboutHero() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth < 1024;
  const total = spotlightMembers.length;
  const [activeMemberIndex, setActiveMemberIndex] = useState<number | null>(null);
  const activeMember =
    activeMemberIndex === null
      ? null
      : (spotlightMembers[
          Math.min(Math.max(activeMemberIndex, 0), spotlightMembers.length - 1)
        ] ?? null);

  return (
    <section style={{ position: "relative", overflow: "hidden" }}>
      <AboutHeroStyles />

      <div
        style={{
          position: "relative",
          paddingBottom: isMobile ? 42 : 58,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -86,
            left: "50%",
            transform: "translateX(-50%)",
            width: isMobile ? 320 : 680,
            height: isMobile ? 260 : 420,
            background: `radial-gradient(ellipse at center, ${withBrandOpacity("primary", 0.13)} 0%, transparent 70%)`,
            filter: "blur(30px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: -92,
            bottom: isMobile ? 22 : 42,
            width: isMobile ? 200 : 360,
            height: isMobile ? 200 : 320,
            background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.11)} 0%, transparent 72%)`,
            filter: "blur(34px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: -84,
            top: isMobile ? 84 : 110,
            width: isMobile ? 200 : 340,
            height: isMobile ? 200 : 320,
            background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 74%)`,
            filter: "blur(36px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: isMobile ? 74 : 96,
            left: 0,
            right: 0,
            height: 1,
            background: `linear-gradient(90deg, transparent 0%, ${withThemeOpacity("text", 0.08)} 18%, ${withThemeOpacity("text", 0.08)} 82%, transparent 100%)`,
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "relative",
            zIndex: 1,
            maxWidth: 860,
            margin: "0 auto",
            textAlign: "center",
          }}
        >
          <div
            className="about-editorial-badge"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 9,
              padding: "8px 16px 8px 12px",
              borderRadius: "var(--radius-pill)",
              border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
              background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
              marginBottom: isMobile ? 24 : 28,
              color: brandColors.primary,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: brandColors.primary,
                boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.16)}`,
                flexShrink: 0,
              }}
            />
            <Users size={14} />
            <span
              lang="en"
              style={{
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              IT Professional-ISTAD 1st generation
            </span>
          </div>

          <h1
            style={{
              margin: 0,
              color: themeColors.text,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontWeight: fontWeights.black,
              lineHeight: 0.9,
              letterSpacing: "-0.06em",
              fontSize: isMobile
                ? "clamp(50px, 14vw, 72px)"
                : isTablet
                  ? "clamp(72px, 10vw, 94px)"
                  : "clamp(84px, 7vw, 108px)",
            }}
          >
            <span
              className="about-editorial-title-word"
              style={{ animationDelay: "0.18s" }}
              lang="en"
            >
              About
            </span>
            <span
              className="about-editorial-title-word"
              style={{
                animationDelay: "0.32s",
                marginLeft: "0.22em",
                background: `linear-gradient(135deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
              lang="en"
            >
              A8S
            </span>
          </h1>

          <p
            className="about-editorial-sub"
            style={{
              margin: isMobile ? "18px auto 0" : "22px auto 0",
              maxWidth: 520,
              color: themeColors.textMuted,
              ...typography.body,
              fontSize: isMobile ? 15 : 17,
              lineHeight: 1.7,
              animationDelay: "0.46s",
            }}
          >
            <LocalizedText text="the next generation of cloud-native development." />
          </p>

          <div
            className="about-editorial-count"
            style={{
              marginTop: isMobile ? 24 : 28,
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              color: themeColors.textMuted,
              animationDelay: "0.56s",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: isMobile ? 36 : 48,
                height: 1,
                background: withThemeOpacity("text", 0.14),
              }}
            />
            <span
              lang="en"
              style={{
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              {total} Members
            </span>
            <span
              aria-hidden="true"
              style={{
                width: isMobile ? 36 : 48,
                height: 1,
                background: withThemeOpacity("text", 0.14),
              }}
            />
          </div>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            marginTop: isMobile ? 42 : 58,
            width: isMobile ? "100%" : "90%",
            marginInline: "auto",
            paddingInline: isMobile ? 2 : 0,
          }}
        >
          <div
            className="about-editorial-strip"
            style={{
              display: "flex",
              gap: isMobile ? 8 : 10,
              alignItems: "flex-end",
              justifyContent:
                isTablet || viewportWidth < 1280 ? "flex-start" : "center",
              overflowX: isTablet || viewportWidth < 1280 ? "auto" : "visible",
              paddingBottom: 12,
            }}
          >
            {spotlightMembers.map((person, index) => (
              <AboutHeroMemberCard
                key={person.name}
                person={person}
                index={index}
                isMobile={isMobile}
                isTablet={isTablet}
                isActive={activeMember?.name === person.name}
                onSelect={() =>
                  setActiveMemberIndex((current) =>
                    current === index ? null : index,
                  )
                }
              />
            ))}
          </div>
        </div>

        {activeMember ? (
          <div
            style={{
              position: "relative",
              zIndex: 1,
              width: isMobile ? "100%" : "90%",
              margin: `${isMobile ? 18 : 24}px auto 0`,
            }}
          >
            <AboutHeroSpotlightPanel
              person={activeMember}
              position={activeMemberIndex ?? 0}
              total={total}
              isMobile={isMobile}
              isTablet={isTablet}
              onClose={() => setActiveMemberIndex(null)}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
