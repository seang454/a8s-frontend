"use client";

import Image from "next/image";
import { useState } from "react";
import { Users } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import { spotlightMembers, type AboutPerson } from "../../data/aboutData";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getCardMetrics(index: number, isMobile: boolean, isTablet: boolean) {
  const desktopHeights = [296, 258, 318, 244, 288, 268, 312, 238, 282, 252];
  const tabletHeights = [268, 236, 288, 226, 258, 244, 282, 222, 252, 232];
  const mobileHeights = [238, 214, 252, 206, 232, 220, 246, 202, 228, 212];

  const desktopShifts = [0, 36, 8, 44, 12, 34, 6, 46, 18, 30];
  const tabletShifts = [0, 28, 6, 34, 10, 24, 4, 36, 12, 20];
  const mobileShifts = [0, 18, 4, 22, 8, 16, 4, 20, 8, 14];

  return {
    width: isMobile ? 118 : isTablet ? 126 : 98,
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
}: {
  person: AboutPerson;
  index: number;
  isMobile: boolean;
  isTablet: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = getInitials(person.name);
  const { width, height, shift } = getCardMetrics(index, isMobile, isTablet);

  return (
    <article
      className="about-editorial-card"
      aria-label={`${person.name} ${person.role}`}
      title={person.name}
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
      }}
    >
      {person.imageSrc && !imageFailed ? (
        <Image
          fill
          src={person.imageSrc}
          alt={person.name}
          sizes={
            isMobile
              ? "118px"
              : isTablet
                ? "126px"
                : "(max-width: 1440px) 98px, 98px"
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
          left: 12,
          right: 12,
          bottom: 14,
          opacity: 0,
          transform: "translateY(14px)",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: "#ffffff",
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(12, width * 0.13),
            lineHeight: 1.08,
            fontWeight: fontWeights.semibold,
            letterSpacing: "-0.02em",
            textShadow: "0 4px 16px rgb(0 0 0 / 0.28)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <span lang="en">{person.name}</span>
        </div>
        <div
          style={{
            marginTop: 4,
            color: person.accent,
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(9, width * 0.09),
            lineHeight: 1.2,
            fontWeight: fontWeights.semibold,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            textShadow: "0 3px 12px rgb(0 0 0 / 0.2)",
          }}
        >
          <span lang="en">{person.role}</span>
        </div>
      </div>
    </article>
  );
}

export function AboutHero() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth < 1024;
  const total = spotlightMembers.length;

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
        }

        .about-editorial-strip {
          scrollbar-width: none;
        }

        .about-editorial-strip::-webkit-scrollbar {
          display: none;
        }

        @media (hover: hover) and (pointer: fine) {
          .about-editorial-card:hover {
            z-index: 2;
            transform: translateY(calc(var(--about-editorial-shift, 0px) - 12px)) scale(1.022);
            box-shadow: 0 18px 30px rgb(0 0 0 / 0.14);
          }

          .about-editorial-card:hover .about-editorial-image {
            transform: scale(1.09);
            filter: saturate(1.02) brightness(0.88) contrast(1.06);
          }

          .about-editorial-card:hover .about-editorial-overlay {
            opacity: 0.68;
          }

          .about-editorial-card:hover .about-editorial-bottom-glow {
            opacity: 0.9;
          }

          .about-editorial-card:hover .about-editorial-accent,
          .about-editorial-card:hover .about-editorial-copy {
            opacity: 1;
          }

          .about-editorial-card:hover .about-editorial-copy {
            transform: translateY(0);
          }

          .about-editorial-card:hover .about-editorial-index {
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

        @media (prefers-reduced-motion: reduce) {
          .about-editorial-badge,
          .about-editorial-title-word,
          .about-editorial-sub,
          .about-editorial-count,
          .about-editorial-card {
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
            paddingInline: isMobile ? 2 : 0,
          }}
        >
          <div
            className="about-editorial-strip"
            style={{
              display: "flex",
              gap: isMobile ? 8 : 10,
              alignItems: "flex-end",
              justifyContent: isTablet ? "flex-start" : "center",
              overflowX: isTablet ? "auto" : "visible",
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
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
