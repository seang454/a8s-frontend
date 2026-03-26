"use client";

import Image from "next/image";
import { useState } from "react";
import { Users, X } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import { spotlightMembers } from "@/data/aboutData";
import type { AboutPerson } from "@/types/about";

const memberSpotlightSummaries: Record<string, string> = {
  "DevOps Engineer":
    "Keeps release automation, platform reliability, and production flow moving smoothly across A8S.",
  "Frontend Engineer":
    "Shapes the product experience so every workflow feels faster, clearer, and easier to trust.",
  "Backend Engineer":
    "Builds the service layer that keeps A8S stable, fast, and ready for real delivery traffic.",
  "Full-Stack Engineer":
    "Connects product and platform work into one smooth path from interface to production system.",
  "QA Engineer":
    "Protects release quality with careful validation, testing confidence, and cleaner launch checks.",
  "UI/UX Designer":
    "Crafts the visual language and product flow so the platform feels modern and easy to use.",
  "Platform Engineer":
    "Improves the internal foundation that powers builds, deployment orchestration, and team scale.",
  "Product Designer":
    "Turns product goals into clearer interactions, stronger structure, and more confident user journeys.",
  "Cloud Engineer":
    "Works on infrastructure and environment readiness so delivery remains reliable at every stage.",
  "Software Engineer":
    "Supports core platform features and helps turn delivery ideas into working product experiences.",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getMemberSpotlightSummary(person: AboutPerson) {
  return (
    memberSpotlightSummaries[person.role] ??
    `${person.name} helps drive ${person.role.toLowerCase()} work across the A8S team.`
  );
}

function getMemberSpotlightLane(role: string) {
  return role.replace(/\s+(Engineer|Designer)$/i, "");
}

function getCardMetrics(index: number, isMobile: boolean, isTablet: boolean) {
  const desktopHeights = [338, 296, 362, 284, 328, 304, 354, 276, 322, 292];
  const tabletHeights = [294, 258, 316, 248, 286, 268, 308, 242, 280, 254];
  const mobileHeights = [252, 228, 270, 218, 244, 232, 264, 212, 240, 224];

  const desktopShifts = [0, 36, 8, 44, 12, 34, 6, 46, 18, 30];
  const tabletShifts = [0, 28, 6, 34, 10, 24, 4, 36, 12, 20];
  const mobileShifts = [0, 18, 4, 22, 8, 16, 4, 20, 8, 14];

  return {
    width: isMobile ? 126 : isTablet ? 144 : 106,
    height: isMobile
      ? mobileHeights[index % mobileHeights.length]
      : isTablet
        ? tabletHeights[index % tabletHeights.length]
        : desktopHeights[index % desktopHeights.length],
    shift: isMobile
      ? mobileShifts[index % mobileShifts.length]
      : isTablet
        ? tabletShifts[index % tabletShifts.length]
        : desktopShifts[index % desktopShifts.length],
  };
}

function HeroMemberCard({
  person,
  index,
  isMobile,
  isTablet,
  isActive,
  onSelect,
}: {
  person: AboutPerson;
  index: number;
  isMobile: boolean;
  isTablet: boolean;
  isActive: boolean;
  onSelect: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = getInitials(person.name);
  const { width, height, shift } = getCardMetrics(index, isMobile, isTablet);

  return (
    <button
      type="button"
      className={`about-editorial-card${isActive ? " is-active" : ""}`}
      aria-label={`${person.name} ${person.role}`}
      aria-pressed={isActive}
      title={person.name}
      onClick={onSelect}
      style={{
        position: "relative",
        flex: "0 0 auto",
        width,
        height,
        marginTop: shift,
        overflow: "hidden",
        background: withThemeOpacity("surfaceStrong", 0.92),
        animationDelay: `${index * 80}ms`,
        ["--about-editorial-shift" as string]: `${shift}px`,
        appearance: "none",
        border: 0,
        padding: 0,
        textAlign: "left",
        cursor: "pointer",
      }}
    >
      {person.imageSrc && !imageFailed ? (
        <Image
          fill
          src={person.imageSrc}
          alt={person.name}
          sizes={
            isMobile
              ? "126px"
              : isTablet
                ? "144px"
                : "(max-width: 1440px) 106px, 106px"
          }
          className="about-editorial-image"
          style={{
            objectFit: "cover",
            filter: "saturate(0.76) brightness(0.76) contrast(1.04)",
            transform: "scale(1.03)",
          }}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div
          className="about-editorial-image"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(160deg, ${person.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
            color: withThemeOpacity("text", 0.24),
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(28, width * 0.28),
            fontWeight: fontWeights.black,
            letterSpacing: "-0.04em",
          }}
        >
          <span lang="en">{initials}</span>
        </div>
      )}

      <div
        className="about-editorial-overlay"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgb(8 8 14 / 0.12) 0%, rgb(8 8 14 / 0.28) 42%, rgb(8 8 14 / 0.84) 100%)",
          pointerEvents: "none",
        }}
      />

      <div
        className="about-editorial-bottom-glow"
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, transparent 0%, transparent 44%, ${withBrandOpacity("primary", 0.16)} 100%), linear-gradient(180deg, transparent 34%, ${person.accent}66 100%)`,
          opacity: 0.34,
          pointerEvents: "none",
        }}
      />

      <div
        className="about-editorial-accent"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: `linear-gradient(180deg, ${person.accent} 0%, transparent 80%)`,
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      <div
        className="about-editorial-index"
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
          fontSize: 10,
          fontWeight: fontWeights.medium,
          letterSpacing: "0.12em",
          color: withThemeOpacity("text", 0.38),
          textTransform: "uppercase",
          pointerEvents: "none",
        }}
      >
        <span lang="en">{String(index + 1).padStart(2, "0")}</span>
      </div>

      <div
        className="about-editorial-copy"
        style={{
          position: "absolute",
          left: 14,
          right: 14,
          bottom: 16,
          opacity: 0,
          transform: "translateY(18px)",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: "#ffffff",
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(13, width * 0.135),
            lineHeight: 1.02,
            fontWeight: fontWeights.bold,
            letterSpacing: "-0.02em",
            textShadow: "0 6px 18px rgb(0 0 0 / 0.34)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <span lang="en">{person.name}</span>
        </div>
        <div
          style={{
            marginTop: 5,
            color: person.accent,
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(10, width * 0.092),
            lineHeight: 1.15,
            fontWeight: fontWeights.semibold,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            textShadow: "0 4px 14px rgb(0 0 0 / 0.24)",
          }}
        >
          <span lang="en">{person.role}</span>
        </div>
      </div>
    </button>
  );
}

export function AboutHero() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth < 1024;
  const total = spotlightMembers.length;
  const [activeMemberIndex, setActiveMemberIndex] = useState<number | null>(null);
  const activeMemberPosition = activeMemberIndex ?? 0;
  const activeMember =
    activeMemberIndex === null
      ? null
      : (spotlightMembers[
          Math.min(Math.max(activeMemberIndex, 0), spotlightMembers.length - 1)
        ] ?? null);

  return (
    <section style={{ position: "relative", overflow: "hidden" }}>
      <style>{`
        @keyframes about-editorial-badge-in {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes about-editorial-word-in {
          0% {
            opacity: 0;
            transform: translateY(24px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes about-editorial-sub-in {
          0% {
            opacity: 0;
            transform: translateY(12px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes about-editorial-card-in {
          0% {
            opacity: 0;
            transform: translateY(calc(var(--about-editorial-shift, 0px) + 28px)) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(var(--about-editorial-shift, 0px)) scale(1);
          }
        }

        @keyframes about-editorial-spotlight-in {
          0% {
            opacity: 0;
            transform: translateY(18px) scale(0.985);
            filter: blur(12px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes about-editorial-spotlight-sheen {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: 200% 50%;
          }
        }

        .about-editorial-badge {
          opacity: 0;
          animation: about-editorial-badge-in 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.08s forwards;
        }

        .about-editorial-title-word {
          display: inline-block;
          opacity: 0;
          animation: about-editorial-word-in 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .about-editorial-sub,
        .about-editorial-count {
          opacity: 0;
          animation: about-editorial-sub-in 0.72s ease forwards;
        }

        .about-editorial-card,
        .about-editorial-image,
        .about-editorial-overlay,
        .about-editorial-bottom-glow,
        .about-editorial-accent,
        .about-editorial-copy,
        .about-editorial-index {
          transition:
            transform 0.48s cubic-bezier(0.22, 1, 0.36, 1),
            opacity 0.34s ease,
            filter 0.42s ease,
            box-shadow 0.42s ease;
        }

        .about-editorial-card {
          opacity: 0;
          animation: about-editorial-card-in 0.86s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          box-shadow: 0 12px 24px rgb(0 0 0 / 0.08);
          outline: none;
        }

        .about-editorial-strip {
          scrollbar-width: none;
        }

        .about-editorial-strip::-webkit-scrollbar {
          display: none;
        }

        @media (hover: hover) and (pointer: fine) {
          .about-editorial-card:hover,
          .about-editorial-card.is-active {
            z-index: 2;
            transform: translateY(calc(var(--about-editorial-shift, 0px) - 12px)) scale(1.022);
            box-shadow: 0 18px 30px rgb(0 0 0 / 0.14);
          }

          .about-editorial-card:hover .about-editorial-image,
          .about-editorial-card.is-active .about-editorial-image {
            transform: scale(1.09);
            filter: saturate(1.02) brightness(0.88) contrast(1.06);
          }

          .about-editorial-card:hover .about-editorial-overlay,
          .about-editorial-card.is-active .about-editorial-overlay {
            opacity: 0.68;
          }

          .about-editorial-card:hover .about-editorial-bottom-glow,
          .about-editorial-card.is-active .about-editorial-bottom-glow {
            opacity: 0.9;
          }

          .about-editorial-card:hover .about-editorial-accent,
          .about-editorial-card:hover .about-editorial-copy,
          .about-editorial-card.is-active .about-editorial-accent,
          .about-editorial-card.is-active .about-editorial-copy {
            opacity: 1;
          }

          .about-editorial-card:hover .about-editorial-copy,
          .about-editorial-card.is-active .about-editorial-copy {
            transform: translateY(0);
          }

          .about-editorial-card:hover .about-editorial-index,
          .about-editorial-card.is-active .about-editorial-index {
            opacity: 0;
            transform: translateY(-6px);
          }
        }

        @media (hover: none), (pointer: coarse) {
          .about-editorial-copy,
          .about-editorial-accent {
            opacity: 1;
          }

          .about-editorial-copy {
            transform: translateY(0);
          }

          .about-editorial-bottom-glow {
            opacity: 0.78;
          }
        }

        .about-editorial-card:focus-visible {
          box-shadow:
            0 0 0 2px ${withBrandOpacity("primary", 0.72)},
            0 16px 28px rgb(0 0 0 / 0.12);
        }

        .about-editorial-spotlight-panel {
          animation: about-editorial-spotlight-in 0.5s cubic-bezier(0.22, 1, 0.36, 1);
          transform-origin: top center;
          will-change: transform, opacity, filter;
        }

        .about-editorial-spotlight-line {
          background-size: 200% 100%;
          animation: about-editorial-spotlight-sheen 3.8s linear infinite;
        }

        .about-editorial-close {
          transition:
            transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            background-color 0.28s ease,
            border-color 0.28s ease,
            color 0.28s ease,
            box-shadow 0.28s ease;
        }

        .about-editorial-close:hover {
          transform: translateY(-2px) rotate(90deg);
          background: ${withBrandOpacity("primary", 0.14)};
          border-color: ${withBrandOpacity("primary", 0.32)};
          color: ${brandColors.primary};
          box-shadow: 0 10px 20px rgb(0 0 0 / 0.08);
        }

        @media (prefers-reduced-motion: reduce) {
          .about-editorial-badge,
          .about-editorial-title-word,
          .about-editorial-sub,
          .about-editorial-count,
          .about-editorial-card,
          .about-editorial-spotlight-panel {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }

          .about-editorial-card,
          .about-editorial-image,
          .about-editorial-overlay,
          .about-editorial-bottom-glow,
          .about-editorial-accent,
          .about-editorial-copy,
          .about-editorial-index {
            transition: none !important;
          }
        }
      `}</style>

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
              <HeroMemberCard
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
            <div
              key={activeMember.name}
              className="about-editorial-spotlight-panel"
              style={{
                position: "relative",
                overflow: "hidden",
                padding: isMobile ? "16px" : isTablet ? "18px 20px" : "22px 24px",
                borderRadius: "var(--radius-2xl)",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.92)} 0%, ${withBrandOpacity("primary", 0.08)} 48%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
                boxShadow: `0 16px 34px ${withThemeOpacity("shadow", 0.08)}`,
                backdropFilter: "blur(18px)",
                WebkitBackdropFilter: "blur(18px)",
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `linear-gradient(180deg, transparent 0%, ${withBrandOpacity("primary", 0.05)} 100%)`,
                  pointerEvents: "none",
                }}
              />
              <div
                aria-hidden="true"
                className="about-editorial-spotlight-line"
                style={{
                  position: "absolute",
                  left: 18,
                  right: 18,
                  top: 0,
                  height: 2,
                  background: `linear-gradient(90deg, transparent 0%, ${activeMember.accent} 18%, ${brandColors.primary} 52%, ${activeMember.accent} 82%, transparent 100%)`,
                  opacity: 0.9,
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  right: isMobile ? 12 : 20,
                  top: isMobile ? 12 : 14,
                  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                  fontSize: isMobile ? 58 : isTablet ? 78 : 110,
                  lineHeight: 0.88,
                  fontWeight: fontWeights.black,
                  letterSpacing: "-0.08em",
                  color: withThemeOpacity("text", 0.045),
                  pointerEvents: "none",
                }}
              >
                <span lang="en">{String(activeMemberPosition + 1).padStart(2, "0")}</span>
              </div>
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: isMobile ? -34 : -22,
                  bottom: isMobile ? -48 : -72,
                  width: isMobile ? 140 : 220,
                  height: isMobile ? 140 : 220,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.16)} 0%, transparent 68%)`,
                  filter: "blur(12px)",
                  pointerEvents: "none",
                }}
              />

              <button
                type="button"
                className="about-editorial-close"
                aria-label="Close member spotlight"
                onClick={() => setActiveMemberIndex(null)}
                style={{
                  position: "absolute",
                  right: isMobile ? 12 : 16,
                  top: isMobile ? 12 : 16,
                  zIndex: 2,
                  width: isMobile ? 34 : 38,
                  height: isMobile ? 34 : 38,
                  borderRadius: "999px",
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: withThemeOpacity("surfaceStrong", 0.66),
                  color: withThemeOpacity("text", 0.68),
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                }}
              >
                <X size={isMobile ? 16 : 18} strokeWidth={2.2} />
              </button>

              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gridTemplateColumns: isMobile
                    ? "94px minmax(0, 1fr)"
                    : isTablet
                      ? "120px minmax(0, 1fr)"
                      : "156px minmax(0, 1.35fr) minmax(200px, 0.9fr)",
                  gap: isMobile ? 14 : isTablet ? 18 : 24,
                  alignItems: "stretch",
                }}
              >
                <div
                  style={{
                    position: "relative",
                    width: isMobile ? 94 : isTablet ? 120 : 156,
                    aspectRatio: "0.76 / 1",
                    overflow: "hidden",
                    background: withThemeOpacity("surface", 0.72),
                    borderRadius: "var(--radius-lg)",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    boxShadow: `0 14px 24px ${withThemeOpacity("shadow", 0.08)}`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `linear-gradient(180deg, transparent 12%, ${withBrandOpacity("primary", 0.04)} 100%)`,
                      zIndex: 1,
                      pointerEvents: "none",
                    }}
                  />
                  {activeMember.imageSrc ? (
                    <Image
                      fill
                      src={activeMember.imageSrc}
                      alt={activeMember.name}
                      sizes={isMobile ? "94px" : isTablet ? "120px" : "156px"}
                      style={{ objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: withThemeOpacity("text", 0.32),
                        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                        fontSize: isMobile ? 24 : 30,
                        fontWeight: fontWeights.black,
                        letterSpacing: "-0.04em",
                        background: `linear-gradient(160deg, ${activeMember.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
                      }}
                    >
                      <span lang="en">{getInitials(activeMember.name)}</span>
                    </div>
                  )}
                  <div
                    style={{
                      position: "absolute",
                      left: 10,
                      right: 10,
                      bottom: 10,
                      zIndex: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        padding: "5px 8px",
                        borderRadius: "999px",
                        background: withThemeOpacity("surfaceStrong", 0.76),
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        color: "#ffffff",
                        ...typography.caption,
                        fontWeight: fontWeights.semibold,
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        backdropFilter: "blur(10px)",
                        WebkitBackdropFilter: "blur(10px)",
                      }}
                    >
                      <span lang="en">Selected</span>
                    </span>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: activeMember.accent,
                        boxShadow: `0 0 0 5px ${withBrandOpacity("primary", 0.16)}`,
                        flexShrink: 0,
                      }}
                    />
                  </div>
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    {[
                      getMemberSpotlightLane(activeMember.role),
                      "A8S Core Team",
                      `Member ${String(activeMemberPosition + 1).padStart(2, "0")}`,
                    ].map((tag) => (
                      <span
                        key={tag}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "6px 10px",
                          borderRadius: "999px",
                          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                          background: withThemeOpacity("surface", 0.44),
                          color:
                            tag === "A8S Core Team"
                              ? themeColors.textMuted
                              : activeMember.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.semibold,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                        }}
                      >
                        <span lang="en">{tag}</span>
                      </span>
                    ))}
                  </div>

                  <div
                    style={{
                      marginTop: isMobile ? 12 : 16,
                      color: themeColors.text,
                      fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                      fontSize: isMobile ? 26 : isTablet ? 34 : 42,
                      lineHeight: 0.92,
                      fontWeight: fontWeights.black,
                      letterSpacing: "-0.05em",
                    }}
                  >
                    <span lang="en">{activeMember.name}</span>
                  </div>

                  <div
                    style={{
                      marginTop: 6,
                      color: "#ffffff",
                      fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                      fontSize: isMobile ? 12 : 13,
                      lineHeight: 1.2,
                      fontWeight: fontWeights.semibold,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      opacity: 0.92,
                    }}
                  >
                    <span lang="en">{activeMember.role}</span>
                  </div>

                  <p
                    style={{
                      margin: "14px 0 0",
                      maxWidth: 580,
                      color: themeColors.textMuted,
                      ...typography.body,
                      fontSize: isMobile ? 14 : 15,
                      lineHeight: 1.72,
                    }}
                  >
                    <span lang="en">{getMemberSpotlightSummary(activeMember)}</span>
                  </p>
                </div>

                {!isMobile ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr",
                      gap: 10,
                      alignContent: "start",
                    }}
                  >
                    {[
                      {
                        label: "Current Lane",
                        value: getMemberSpotlightLane(activeMember.role),
                      },
                      {
                        label: "Selected",
                        value: `${String(activeMemberPosition + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
                      },
                      {
                        label: "Interaction",
                        value: "Click portraits",
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "var(--radius-lg)",
                          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                          background: withThemeOpacity("surface", 0.4),
                          minHeight: 74,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div
                          style={{
                            ...typography.caption,
                            fontWeight: fontWeights.semibold,
                            letterSpacing: "0.12em",
                            textTransform: "uppercase",
                            color: withThemeOpacity("text", 0.54),
                          }}
                        >
                          <span lang="en">{item.label}</span>
                        </div>
                        <div
                          style={{
                            marginTop: 8,
                            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                            fontSize: item.label === "Selected" ? 24 : 18,
                            lineHeight: 1,
                            fontWeight: fontWeights.bold,
                            color:
                              item.label === "Current Lane"
                                ? activeMember.accent
                                : themeColors.text,
                            letterSpacing:
                              item.label === "Selected" ? "-0.05em" : "-0.03em",
                          }}
                        >
                          <span lang="en">{item.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      gridColumn: "1 / -1",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      paddingTop: 4,
                    }}
                  >
                    <div
                      style={{
                        ...typography.caption,
                        fontWeight: fontWeights.semibold,
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                        color: withThemeOpacity("text", 0.54),
                      }}
                    >
                      <span lang="en">Tap portraits to switch</span>
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                        fontSize: 20,
                        lineHeight: 1,
                        fontWeight: fontWeights.bold,
                        color: themeColors.text,
                        letterSpacing: "-0.04em",
                      }}
                    >
                      <span lang="en">
                        {String(activeMemberPosition + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
