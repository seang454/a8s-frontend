"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { poweredTechStack, techStack } from "../../data/homeData";
import { useInView } from "../../hooks/useInView";
import { LocalizedText } from "@/components/LocalizedText";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

const poweredBoardCircuitPaths = [
  {
    d: "M600 84 V126 H165 V196",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0s, 0s",
  },
  {
    d: "M600 84 V126 H600 V196",
    accent: "neutral",
    baseStroke: "rgba(255,255,255,0.09)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.24s, 0.12s",
  },
  {
    d: "M600 84 V126 H1035 V196",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.2,
    delay: "0.4s, 0.2s",
  },
  {
    d: "M600 84 V306 H140 V390",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.56s, 0.28s",
  },
  {
    d: "M600 84 V306 H430 V390",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.76s, 0.38s",
  },
  {
    d: "M600 84 V306 H725 V390",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.98s, 0.49s",
  },
  {
    d: "M600 84 V306 H1055 V390",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.18s, 0.59s",
  },
] as const;

const poweredBoardCircuitNodes = [
  [600, 84],
  [165, 196],
  [600, 196],
  [1035, 196],
  [140, 390],
  [430, 390],
  [725, 390],
  [1055, 390],
] as const;

function TechStackMark({
  name,
  src,
  srcGroup,
  symbol,
  symbolGroup,
  accent,
  size,
}: {
  name: string;
  src?: string;
  srcGroup?: { src: string; alt: string }[];
  symbol?: string;
  symbolGroup?: { label: string; accent: string }[];
  accent: string;
  size: number;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt={`${name} logo`}
        width={size}
        height={size}
        sizes={`${size}px`}
        style={{
          width: size,
          height: size,
          objectFit: "contain",
        }}
      />
    );
  }

  if (srcGroup?.length) {
    return (
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: size + 12,
          height: size,
          paddingInline: 4,
        }}
      >
        {srcGroup.map((entry, index) => {
          const badgeSize = Math.max(24, Math.round(size * 0.74));

          return (
            <span
              key={`${name}-${entry.alt}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: badgeSize,
                height: badgeSize,
                marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
                borderRadius: "50%",
                border: createGlassBorder(0.08),
                background: createGlassSurface({
                  angle: 145,
                  strongOpacity: 0.8,
                  surfaceOpacity: 0.58,
                  accentOpacity: 0.06,
                }),
                boxShadow: createGlassShadow(0.08),
                overflow: "hidden",
              }}
            >
              <Image
                src={entry.src}
                alt={`${entry.alt} logo`}
                width={Math.round(badgeSize * 0.64)}
                height={Math.round(badgeSize * 0.64)}
                sizes={`${Math.round(badgeSize * 0.64)}px`}
                style={{
                  width: Math.round(badgeSize * 0.64),
                  height: Math.round(badgeSize * 0.64),
                  objectFit: "contain",
                }}
              />
            </span>
          );
        })}
      </span>
    );
  }

  if (symbolGroup?.length) {
    return (
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: size + 8,
          height: size,
          paddingInline: 4,
        }}
      >
        {symbolGroup.map((entry, index) => (
          <span
            key={`${name}-${entry.label}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: Math.max(24, Math.round(size * 0.74)),
              height: Math.max(24, Math.round(size * 0.74)),
              marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
              borderRadius: "50%",
              border: createGlassBorder(0.08),
              background: createGlassSurface({
                angle: 145,
                strongOpacity: 0.8,
                surfaceOpacity: 0.58,
                accentOpacity: 0.06,
              }),
              color: entry.accent,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: Math.max(14, Math.round(size * 0.28)),
              lineHeight: 1,
              fontWeight: fontWeights.black,
              letterSpacing: "-0.04em",
              boxShadow: createGlassShadow(0.08),
            }}
          >
            <span lang="en">{entry.label}</span>
          </span>
        ))}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: size,
        height: size,
        paddingInline: Math.max(8, Math.round(size * 0.18)),
        borderRadius: Math.round(size * 0.34),
        background: `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.72)} 0%, ${withBrandOpacity("primary", 0.12)} 100%)`,
        color: accent,
        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
        fontSize: Math.max(16, Math.round(size * 0.38)),
        lineHeight: 1,
        fontWeight: fontWeights.black,
        letterSpacing: symbol === "Go" ? "-0.06em" : "-0.04em",
      }}
    >
      <span lang="en">{symbol}</span>
    </span>
  );
}

export function TechStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, 0.18);
  const { messages } = useHomeI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const [themeAssetsReady, setThemeAssetsReady] = useState(false);
  const items = [...techStack, ...techStack, ...techStack];
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 720;
  const isTablet = viewportWidth < 1100;
  const isDesktopBoard = viewportWidth >= 1280;

  const sectionPadding = isPhone
    ? "60px 0 72px"
    : isMobile
      ? "70px 0 80px"
      : isTablet
        ? "82px 0 92px"
        : "92px 0 104px";
  const headingPadding = isPhone
    ? "0 14px"
    : isMobile
      ? "0 24px"
      : isTablet
        ? "0 32px"
        : "0 80px";
  const boardPadding = isPhone
    ? "96px 20px 20px"
    : isMobile
      ? "106px 24px 22px"
      : isTablet
        ? "116px 32px 26px"
        : "132px 44px 34px";
  const iconSize = isPhone ? 34 : isMobile ? 40 : 48;
  const marqueeHeadingPadding = isPhone
    ? "0 14px"
    : isMobile
      ? "0 20px"
      : isTablet
        ? "0 32px"
        : "0 80px";
  const marqueeLanePadding = isPhone
    ? 18
    : isMobile
      ? 28
      : isTablet
        ? 52
        : 86;
  const marqueeLaneVerticalPadding = isPhone ? 18 : isMobile ? 22 : isTablet ? 28 : 34;
  const edgeFadeWidth = isPhone ? 108 : isMobile ? 136 : isTablet ? 196 : 260;
  const marqueeIconPadding = isMobile ? 10 : 14;
  const marqueeIconSize = isMobile ? 36 : 44;

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setThemeAssetsReady(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <section
      ref={sectionRef}
      style={{
        padding: sectionPadding,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes home-tech-core-pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgb(var(--brand-primary-rgb) / .12), 0 18px 34px rgb(var(--app-shadow-rgb) / .14);
          }
          50% {
            box-shadow: 0 0 0 14px rgb(var(--brand-primary-rgb) / .04), 0 20px 36px rgb(var(--app-shadow-rgb) / .16);
          }
        }

        @keyframes home-tech-core-float {
          0%, 100% {
            transform: translateX(-50%) translateY(0);
          }
          50% {
            transform: translateX(-50%) translateY(-4px);
          }
        }

        @keyframes home-tech-circuit-flow {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -28;
          }
        }

        @keyframes home-tech-circuit-flicker {
          0%, 100% {
            opacity: .32;
            filter: brightness(.92);
          }
          50% {
            opacity: .94;
            filter: brightness(1.16);
          }
        }

        @keyframes home-tech-node-pulse {
          0%, 100% {
            opacity: .4;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.28);
          }
        }

        @keyframes home-tech-card-rise {
          0% {
            opacity: 0;
            transform: translate3d(0, 30px, 0) scale(.96);
            filter: blur(10px);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes home-tech-pin-flicker {
          0%, 100% {
            opacity: .42;
          }
          50% {
            opacity: .92;
          }
        }

        .home-tech-powered-board {
          opacity: 0;
          transform: translate3d(0, 28px, 0) scale(.985);
          filter: blur(12px);
          transition:
            opacity .76s cubic-bezier(.22, 1, .36, 1),
            transform .76s cubic-bezier(.22, 1, .36, 1),
            filter .76s cubic-bezier(.22, 1, .36, 1);
        }

        .home-tech-powered-board.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }

        .home-tech-powered-board::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background:
            radial-gradient(circle at 12% 18%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 24%),
            radial-gradient(circle at 86% 78%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 24%),
            linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 24%, transparent 100%),
            linear-gradient(90deg, rgb(255 255 255 / .016) 1px, transparent 1px),
            linear-gradient(180deg, rgb(255 255 255 / .012) 1px, transparent 1px);
          background-size: auto, auto, auto, 88px 88px, 88px 88px;
          pointer-events: none;
          z-index: 0;
        }

        .home-tech-powered-board::after {
          content: "";
          position: absolute;
          inset: 14px;
          border-radius: calc(var(--radius-2xl) - 10px);
          border: 1px solid rgb(var(--app-text-rgb) / .05);
          pointer-events: none;
          z-index: 0;
        }

        .home-tech-powered-core {
          animation:
            home-tech-core-pulse 3.6s ease-in-out infinite,
            home-tech-core-float 4.8s ease-in-out infinite;
        }

        .home-tech-powered-core-pin-row,
        .home-tech-powered-core-pin-column {
          position: absolute;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          pointer-events: none;
        }

        .home-tech-powered-core-pin-row.is-top {
          top: -12px;
          left: 50%;
          transform: translateX(-50%);
        }

        .home-tech-powered-core-pin-row.is-bottom {
          bottom: -12px;
          left: 50%;
          transform: translateX(-50%);
        }

        .home-tech-powered-core-pin-column {
          flex-direction: column;
          gap: 7px;
        }

        .home-tech-powered-core-pin-column.is-left {
          left: -12px;
          top: 50%;
          transform: translateY(-50%);
        }

        .home-tech-powered-core-pin-column.is-right {
          right: -12px;
          top: 50%;
          transform: translateY(-50%);
        }

        .home-tech-powered-core-pin {
          width: 8px;
          height: 18px;
          border-radius: 999px;
          border: 1px solid rgb(255 255 255 / .08);
          background: linear-gradient(180deg, rgb(255 255 255 / .7) 0%, rgb(255 255 255 / .18) 100%);
          box-shadow: 0 0 10px rgb(var(--brand-primary-rgb) / .12);
          animation: home-tech-pin-flicker 2.8s ease-in-out infinite;
        }

        .home-tech-powered-core-pin-column .home-tech-powered-core-pin {
          width: 18px;
          height: 8px;
        }

        .home-tech-powered-core-connector {
          position: absolute;
          left: 50%;
          top: calc(100% - 2px);
          width: 22px;
          height: 118px;
          transform: translateX(-50%);
          pointer-events: none;
          z-index: -1;
        }

        .home-tech-powered-core-connector::before {
          content: "";
          position: absolute;
          left: 50%;
          top: 0;
          width: 2px;
          height: 94px;
          transform: translateX(-50%);
          background: linear-gradient(
            180deg,
            rgb(var(--brand-primary-rgb) / .68) 0%,
            rgb(var(--brand-secondary-rgb) / .52) 48%,
            rgb(255 255 255 / .08) 100%
          );
          box-shadow: 0 0 12px rgb(var(--brand-primary-rgb) / .24);
        }

        .home-tech-powered-core-connector::after {
          content: "";
          position: absolute;
          left: 50%;
          top: 84px;
          width: 16px;
          height: 16px;
          transform: translateX(-50%);
          border-radius: 999px;
          background: linear-gradient(
            180deg,
            rgb(var(--brand-primary-rgb) / .82) 0%,
            rgb(var(--brand-secondary-rgb) / .7) 100%
          );
          box-shadow:
            0 0 0 4px rgb(var(--brand-primary-rgb) / .08),
            0 0 16px rgb(var(--brand-primary-rgb) / .24);
        }

        .home-tech-powered-circuit path.is-active {
          animation:
            home-tech-circuit-flow 2.8s linear infinite,
            home-tech-circuit-flicker 2.1s ease-in-out infinite;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .home-tech-powered-circuit-node {
          animation: home-tech-node-pulse 2.6s ease-in-out infinite;
          transform-origin: center;
        }

        .home-tech-powered-card-wrap {
          opacity: 0;
        }

        .home-tech-powered-board.is-visible .home-tech-powered-card-wrap {
          animation: home-tech-card-rise .72s cubic-bezier(.22, 1, .36, 1) forwards;
        }

        .home-tech-powered-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          transition:
            transform .36s cubic-bezier(.22, 1, .36, 1),
            border-color .28s ease,
            background .28s ease,
            box-shadow .28s ease;
        }

        .home-tech-powered-card::before {
          content: "";
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 84% 16%, var(--tech-accent-soft, rgb(var(--brand-primary-rgb) / .12)) 0%, transparent 28%),
            linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 28%, transparent 100%);
          pointer-events: none;
          z-index: 0;
        }

        .home-tech-powered-card::after {
          content: "";
          position: absolute;
          inset: -26% -18%;
          background: linear-gradient(112deg, transparent 30%, rgb(255 255 255 / .1) 48%, transparent 64%);
          opacity: .22;
          transform: translate3d(-112%, 0, 0) rotate(10deg);
          pointer-events: none;
          z-index: 0;
          mix-blend-mode: screen;
          transition:
            transform .74s cubic-bezier(.22, 1, .36, 1),
            opacity .28s ease;
        }

        .home-tech-powered-card > * {
          position: relative;
          z-index: 1;
        }

        .home-tech-powered-icon-shell,
        .home-tech-powered-card-accent,
        .home-tech-powered-arrow {
          transition:
            transform .34s cubic-bezier(.22, 1, .36, 1),
            border-color .28s ease,
            background .28s ease,
            box-shadow .28s ease,
            opacity .28s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .home-tech-powered-card:hover {
            transform: translateY(-8px);
            border-color: var(--tech-accent-border, rgb(var(--brand-primary-rgb) / .28)) !important;
            box-shadow: 0 22px 42px rgb(var(--app-shadow-rgb) / .14);
            background: linear-gradient(180deg, rgb(var(--app-surface-strong-rgb) / .98) 0%, rgb(var(--app-surface-rgb) / .96) 100%) !important;
          }

          .home-tech-powered-card:hover::after {
            opacity: .56;
            transform: translate3d(92%, 0, 0) rotate(10deg);
          }

          .home-tech-powered-card:hover .home-tech-powered-icon-shell {
            transform: translateY(-2px) scale(1.04);
            border-color: var(--tech-accent-border, rgb(var(--brand-primary-rgb) / .24));
            box-shadow: 0 16px 28px rgb(var(--app-shadow-rgb) / .14);
          }

          .home-tech-powered-card:hover .home-tech-powered-card-accent {
            transform: scaleX(1.04);
            box-shadow: 0 0 18px var(--tech-accent-shadow, rgb(var(--brand-primary-rgb) / .3));
          }

          .home-tech-powered-card:hover .home-tech-powered-arrow {
            transform: translate3d(2px, -2px, 0);
            color: var(--tech-accent-color, var(--primary)) !important;
            opacity: .96;
          }

          .home-tech-powered-card:hover .home-tech-powered-card-title {
            letter-spacing: -0.05em;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .home-tech-powered-board,
          .home-tech-powered-card-wrap,
          .home-tech-powered-card,
          .home-tech-powered-card::after,
          .home-tech-powered-icon-shell,
          .home-tech-powered-card-accent,
          .home-tech-powered-arrow,
          .home-tech-powered-core,
          .home-tech-powered-core-connector,
          .home-tech-powered-core-pin,
          .home-tech-powered-circuit path.is-active {
            animation: none !important;
            transition: none !important;
            transform: none !important;
            filter: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 52,
          left: "-4%",
          width: isPhone ? 160 : isMobile ? 210 : 280,
          height: isPhone ? 160 : isMobile ? 210 : 280,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 72%)`,
          filter: "blur(14px)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: "-4%",
          bottom: 20,
          width: isPhone ? 180 : isMobile ? 220 : 320,
          height: isPhone ? 180 : isMobile ? 220 : 320,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.09)} 0%, transparent 72%)`,
          filter: "blur(16px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          maxWidth: isDesktopBoard ? 1460 : isTablet ? 1200 : 960,
          margin: "0 auto",
          paddingInline: isPhone ? 18 : isMobile ? 24 : isTablet ? 32 : 52,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            padding: marqueeHeadingPadding,
            marginBottom: isPhone ? 24 : isMobile ? 28 : 34,
            textAlign: "center",
          }}
        >
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
            <p
              style={{
                color: brandColors.primary,
                ...typography.eyebrow,
                marginBottom: 8,
              }}
            >
              <LocalizedText text={messages.techStack.eyebrow} />
            </p>
            <h2
              style={{
                color: themeColors.text,
                ...typography.title,
                margin: 0,
              }}
            >
              <LocalizedText text={messages.techStack.title} />
            </h2>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            marginLeft: "calc(50% - 50vw)",
            marginRight: "calc(50% - 50vw)",
            width: "100vw",
            overflow: "hidden",
            padding: `${marqueeLaneVerticalPadding}px 0`,
            borderTop: `1px solid ${withThemeOpacity("text", 0.05)}`,
            borderBottom: `1px solid ${withThemeOpacity("text", 0.05)}`,
            background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.2)} 0%, ${withThemeOpacity("surface", 0.44)} 14%, ${withThemeOpacity("background", 0.82)} 50%, ${withThemeOpacity("surface", 0.44)} 86%, ${withThemeOpacity("surfaceStrong", 0.2)} 100%)`,
            boxShadow: `inset 0 46px 110px ${withThemeOpacity("background", 0.72)}, inset 0 -46px 110px ${withThemeOpacity("background", 0.72)}`,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.07)} 0%, transparent 18%, transparent 82%, ${withBrandOpacity("secondary", 0.07)} 100%), linear-gradient(180deg, ${withThemeOpacity("text", 0.015)} 1px, transparent 1px), linear-gradient(90deg, ${withThemeOpacity("text", 0.015)} 1px, transparent 1px)`,
              backgroundSize: "auto, 100% 42px, 92px 100%",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: edgeFadeWidth,
              zIndex: 2,
              background: `linear-gradient(90deg, ${withThemeOpacity("background", 0.98)} 0%, ${withThemeOpacity("background", 0.86)} 36%, ${withThemeOpacity("background", 0.42)} 68%, transparent 100%)`,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: edgeFadeWidth,
              zIndex: 2,
              background: `linear-gradient(270deg, ${withThemeOpacity("background", 0.98)} 0%, ${withThemeOpacity("background", 0.86)} 36%, ${withThemeOpacity("background", 0.42)} 68%, transparent 100%)`,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "relative",
              zIndex: 1,
              paddingInline: marqueeLanePadding,
            }}
          >
            <div className="marquee-track">
              {items.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <div
                    className="tech-icon"
                    style={{
                      padding: marqueeIconPadding,
                      borderRadius: "var(--radius-md)",
                      background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.42)} 0%, ${withThemeOpacity("surface", 0.26)} 100%)`,
                      border: `1px solid ${themeColors.border}`,
                      transition:
                        "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
                    }}
                    onMouseEnter={(event) => {
                      event.currentTarget.style.transform =
                        "translateY(-8px) scale(1.1)";
                      event.currentTarget.style.boxShadow =
                        `0 8px 18px ${withBrandOpacity("primary", 0.16)}`;
                      event.currentTarget.style.borderColor =
                        withBrandOpacity("primary", 0.5);
                    }}
                    onMouseLeave={(event) => {
                      event.currentTarget.style.transform =
                        "translateY(0) scale(1)";
                      event.currentTarget.style.boxShadow = "none";
                      event.currentTarget.style.borderColor = themeColors.border;
                    }}
                  >
                    <Image
                      src={
                        !themeAssetsReady
                          ? item.src
                          : theme === "light"
                            ? item.lightSrc ?? item.src
                            : item.darkSrc ?? item.src
                      }
                      alt={`${item.name} logo`}
                      width={marqueeIconSize}
                      height={marqueeIconSize}
                      sizes={`${marqueeIconSize}px`}
                      style={{
                        width: marqueeIconSize,
                        height: marqueeIconSize,
                        objectFit: "contain",
                      }}
                    />
                  </div>
                  <span
                    style={{
                      ...typography.caption,
                      fontSize: isMobile ? 11 : 12,
                      color: themeColors.textSoft,
                    }}
                  >
                    <LocalizedText text={item.name} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: headingPadding,
            marginTop: isPhone ? 54 : isMobile ? 62 : isTablet ? 74 : 86,
            marginBottom: isPhone ? 28 : isMobile ? 36 : 44,
            textAlign: "center",
          }}
        >
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
            <p
              style={{
                color: brandColors.primary,
                ...typography.eyebrow,
                marginBottom: 10,
              }}
            >
              <LocalizedText text={messages.poweredStack.eyebrow} />
            </p>
            <h2
              style={{
                color: themeColors.text,
                ...typography.title,
                margin: 0,
                maxWidth: isPhone ? 360 : 980,
                marginInline: "auto",
                textWrap: "balance",
              }}
            >
              <LocalizedText text={messages.poweredStack.title} />
            </h2>
          </div>
        </div>

        <div
          className={`home-tech-powered-board${inView ? " is-visible" : ""}`}
          style={{
            position: "relative",
            padding: boardPadding,
            borderRadius: "var(--radius-2xl)",
            border: createGlassBorder(0.12),
            background: createGlassSurface({
              angle: 156,
              strongOpacity: 0.96,
              surfaceOpacity: 0.88,
              accentOpacity: 0.08,
            }),
            boxShadow: `0 28px 74px ${withThemeOpacity("shadow", 0.14)}`,
            overflow: "hidden",
            minHeight: isPhone ? 0 : isMobile ? 0 : 590,
          }}
        >
          {!isMobile ? (
            <svg
              className="home-tech-powered-circuit"
              viewBox="0 0 1200 560"
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                opacity: 0.84,
                zIndex: 0,
              }}
            >
              <defs>
                <filter id="home-tech-circuit-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feColorMatrix
                    in="blur"
                    type="matrix"
                    values="1 0 0 0 0
                            0 1 0 0 0
                            0 0 1 0 0
                            0 0 0 1 0"
                  />
                </filter>
              </defs>
              {poweredBoardCircuitPaths.map((path) => (
                <path
                  key={`base-${path.d}`}
                  d={path.d}
                  fill="none"
                  stroke={path.baseStroke}
                  strokeWidth={path.baseWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {poweredBoardCircuitPaths.map((path) => (
                <path
                  key={`active-${path.d}`}
                  className="is-active"
                  d={path.d}
                  fill="none"
                  stroke={
                    path.accent === "secondary"
                      ? withBrandOpacity("secondary", 0.82)
                      : path.accent === "primary"
                        ? withBrandOpacity("primary", 0.76)
                        : withThemeOpacity("text", 0.55)
                  }
                  strokeWidth={path.activeWidth}
                  strokeDasharray="10 14"
                  filter="url(#home-tech-circuit-glow)"
                  style={{
                    animationDelay: path.delay,
                  }}
                />
              ))}
              {poweredBoardCircuitNodes.map(([x, y], index) => (
                <circle
                  key={`${x}-${y}`}
                  className="home-tech-powered-circuit-node"
                  cx={x}
                  cy={y}
                  r="4"
                  fill={
                    index < 3
                      ? withBrandOpacity("primary", 0.58)
                      : withBrandOpacity("secondary", 0.58)
                  }
                  style={{ animationDelay: `${index * 0.18}s` }}
                />
              ))}
            </svg>
          ) : null}

          <div
            className="home-tech-powered-core"
            style={{
              position: "absolute",
              left: "50%",
              top: isPhone ? 18 : isMobile ? 22 : isTablet ? 26 : 30,
              minWidth: isPhone ? 156 : isMobile ? 170 : 198,
              padding: isPhone ? "12px 18px" : isMobile ? "13px 20px" : "15px 26px",
              borderRadius: "var(--radius-xl)",
              border: createGlassBorder(0.18),
              background: createGlassSurface({
                angle: 156,
                strongOpacity: 0.96,
                surfaceOpacity: 0.86,
                accentOpacity: 0.08,
              }),
              boxShadow: createGlassShadow(0.14),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              zIndex: 1,
            }}
          >
            <div className="home-tech-powered-core-pin-row is-top" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <span
                  key={`core-pin-top-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${index * 0.18}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-pin-row is-bottom" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <span
                  key={`core-pin-bottom-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${0.6 + index * 0.16}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-pin-column is-left" aria-hidden="true">
              {Array.from({ length: 3 }).map((_, index) => (
                <span
                  key={`core-pin-left-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${0.3 + index * 0.14}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-pin-column is-right" aria-hidden="true">
              {Array.from({ length: 3 }).map((_, index) => (
                <span
                  key={`core-pin-right-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${0.9 + index * 0.14}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-connector" aria-hidden="true" />
            <span
              aria-hidden="true"
              style={{
                width: isPhone ? 10 : 12,
                height: isPhone ? 10 : 12,
                borderRadius: "50%",
                background: brandColors.primary,
                boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.1)}`,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                color: themeColors.text,
                ...typography.bodyStrong,
                fontSize: isPhone ? 16 : isMobile ? 17 : 22,
                letterSpacing: "-0.03em",
              }}
            >
              <LocalizedText text={messages.poweredStack.eyebrow} />
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: isDesktopBoard
                ? "repeat(12, minmax(0, 1fr))"
                : isTablet
                  ? "repeat(3, minmax(0, 1fr))"
                  : isMobile
                    ? "repeat(2, minmax(0, 1fr))"
                    : "1fr",
              gap: isPhone ? 14 : isMobile ? 16 : isTablet ? 18 : 18,
              paddingTop: isDesktopBoard ? 126 : isTablet ? 108 : isMobile ? 98 : 86,
            }}
          >
            {poweredTechStack.map((item, index) => (
              <div
                key={item.name}
                className="home-tech-powered-card-wrap"
                style={{
                  gridColumn: isDesktopBoard ? item.desktopColumn : undefined,
                  gridRow: isDesktopBoard ? item.desktopRow : undefined,
                  animationDelay: `${0.16 + index * 0.08}s`,
                }}
              >
                <article
                  className="home-tech-powered-card"
                  style={{
                    ["--tech-accent-color" as string]: item.accent,
                    ["--tech-accent-soft" as string]: `${item.accent}22`,
                    ["--tech-accent-border" as string]: `${item.accent}66`,
                    ["--tech-accent-shadow" as string]: `${item.accent}55`,
                    minHeight: isPhone ? 170 : isMobile ? 182 : isTablet ? 196 : 210,
                    padding: isPhone ? "15px 13px 13px" : isMobile ? "16px 15px 14px" : "21px 20px 18px",
                    borderRadius: "var(--radius-xl)",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withThemeOpacity("surface", 0.9)} 100%)`,
                    boxShadow: `0 14px 28px ${withThemeOpacity("shadow", 0.08)}`,
                    display: "grid",
                    alignContent: "space-between",
                    gap: isPhone ? 14 : 18,
                  }}
                >
                  <div
                    className="home-tech-powered-card-accent"
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: 3,
                      background: `linear-gradient(90deg, ${item.accent} 0%, ${withBrandOpacity("secondary", 0.72)} 100%)`,
                      opacity: 0.96,
                    }}
                  />

                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div
                      className="home-tech-powered-icon-shell"
                      style={{
                        width: isPhone ? 58 : isMobile ? 66 : 74,
                        height: isPhone ? 58 : isMobile ? 66 : 74,
                        borderRadius: isPhone ? 18 : 22,
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.78)} 0%, ${withThemeOpacity("surface", 0.54)} 100%)`,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: `0 12px 22px ${withThemeOpacity("shadow", 0.1)}`,
                      }}
                    >
                    <TechStackMark
                      name={item.name}
                      src={item.src}
                      srcGroup={item.srcGroup}
                      symbol={item.symbol}
                      symbolGroup={item.symbolGroup}
                      accent={item.accent}
                        size={iconSize}
                      />
                    </div>

                    <span
                      className="home-tech-powered-arrow"
                      aria-hidden="true"
                      style={{
                        color: withThemeOpacity("text", 0.36),
                        ...typography.bodyStrong,
                        fontSize: isPhone ? 18 : 20,
                        lineHeight: 1,
                        opacity: 0.82,
                      }}
                    >
                      <span lang="en">↗</span>
                    </span>
                  </div>

                  <div style={{ display: "grid", gap: isPhone ? 8 : 10 }}>
                    <h3
                      className="home-tech-powered-card-title"
                      style={{
                        margin: 0,
                        color: themeColors.text,
                        ...typography.cardTitle,
                        transition: "letter-spacing .28s ease",
                      }}
                    >
                      <LocalizedText text={item.name} />
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        color: themeColors.textMuted,
                        ...typography.caption,
                        maxWidth: isDesktopBoard ? 360 : "100%",
                        textWrap: "pretty",
                      }}
                    >
                      <LocalizedText text={item.description} />
                    </p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
