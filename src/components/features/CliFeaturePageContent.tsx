"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  FolderKanban,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  Rocket,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { Footer, Navbar } from "@/components/layout";
import {
  cliFeatureCommandMeta,
  cliFeatureOperationMeta,
  cliFeatureSetupMeta,
  cliFeatureStepMeta,
} from "@/data/cliFeatureData";
import { useCliFeatureI18n } from "@/hooks/useCliFeatureI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  brandGradients,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type {
  CliFeatureCommandKey,
  CliFeatureOperationItemKey,
  CliFeatureSetupItemKey,
} from "@/types/cliFeature";
import { CliFeaturePageStyles } from "./CliFeaturePageStyles";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);
const ScrollToTopButton = dynamic(
  () => import("../home/ScrollToTopButton").then((mod) => mod.ScrollToTopButton),
  { ssr: false },
);

const commandIconMap: Record<CliFeatureCommandKey, LucideIcon> = {
  deploy: Rocket,
  logs: ScrollText,
  secrets: LockKeyhole,
  services: Boxes,
  rollback: RotateCcw,
  status: Activity,
};

const setupIconMap: Record<CliFeatureSetupItemKey, LucideIcon> = {
  login: KeyRound,
  projects: FolderKanban,
  environment: SlidersHorizontal,
};

const operationIconMap: Record<CliFeatureOperationItemKey, LucideIcon> = {
  deploy: Rocket,
  redeploy: RefreshCw,
  rollback: RotateCcw,
  logs: ScrollText,
};

function WindowDots() {
  return (
    <div
      aria-hidden="true"
      style={{
        display: "inline-flex",
        gap: 8,
        alignItems: "center",
      }}
    >
      {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
        <span
          key={color}
          style={{
            width: 12,
            height: 12,
            borderRadius: 999,
            background: color,
            display: "inline-block",
            boxShadow: "inset 0 1px 0 rgb(255 255 255 / .16)",
          }}
        />
      ))}
    </div>
  );
}

function TerminalBrandMark({ isPhone }: { isPhone: boolean }) {
  return (
    <div
      className="cli-feature-terminal-brand-shell"
      aria-label="AUTONOMOUS"
      style={{
        fontSize: isPhone ? 38 : 82,
      }}
    >
      <div aria-hidden="true" className="cli-feature-terminal-brand-shadow cli-feature-terminal-brand-shadow-back">
        AUTONOMOUS
      </div>
      <div aria-hidden="true" className="cli-feature-terminal-brand-shadow cli-feature-terminal-brand-shadow-front">
        AUTONOMOUS
      </div>
      <div className="cli-feature-terminal-brand" lang="en">
        AUTONOMOUS
      </div>
    </div>
  );
}

function TerminalLine({
  line,
  showCursor = false,
  isPhone = false,
  delayMs = 0,
}: {
  line: string;
  showCursor?: boolean;
  isPhone?: boolean;
  delayMs?: number;
}) {
  if (line === "__SPACER__") {
    return (
      <div
        aria-hidden="true"
        className="cli-feature-terminal-spacer cli-feature-terminal-line-reveal"
        style={{
          minHeight: isPhone ? 54 : 118,
          ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        }}
      />
    );
  }

  if (line === "__DIVIDER__") {
    return (
      <div
        aria-hidden="true"
        className="cli-feature-terminal-divider cli-feature-terminal-line-reveal"
        style={{
          ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        }}
      />
    );
  }

  const isPrompt = line.startsWith("A8S >") || line.startsWith("$ ");
  const isVersionBanner = line.startsWith("Autonomous CLI v");
  const isSuccess =
    line.startsWith("Deployment successful") ||
    line.includes("connected") ||
    line.includes("successful");
  const isSectionHeading = line === "Tips:" || line === "Commands:";
  const isInfoSummary =
    line.startsWith("Autonomous CLI") ||
    line.startsWith("Environment") ||
    line.startsWith("User") ||
    line.startsWith("Cluster");
  const tone = isPrompt
    ? "#48d3d2"
    : isVersionBanner
      ? "#7fc95a"
    : isSuccess
      ? "#9bd26b"
      : isSectionHeading
        ? "#d0a33a"
        : isInfoSummary
          ? "#b3b8c4"
          : themeColors.textSoft;
  const fontWeight = isPrompt || isSectionHeading ? fontWeights.bold : fontWeights.medium;

  return (
    <div
      className="cli-feature-terminal-line cli-feature-terminal-line-reveal"
      style={{
        ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        color: tone,
        ...typography.bodySm,
        fontSize: isPhone ? 11.5 : 13,
        lineHeight: isPhone ? 1.54 : 1.58,
        fontWeight,
      }}
    >
      <span lang="en">{line}</span>
      {showCursor ? <span className="cli-feature-terminal-cursor" /> : null}
    </div>
  );
}

function HeroTerminal({
  lines,
  title,
  status,
  isPhone,
  isMobile,
  isTablet,
  isLightTheme,
}: {
  lines: string[];
  title: string;
  status: string;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isLightTheme: boolean;
}) {
  return (
    <div
      className="cli-feature-hero-terminal"
      style={{
        width: "100%",
        borderRadius: isPhone ? 24 : 30,
        border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.12 : 0.1)}`,
        background: isLightTheme
          ? "linear-gradient(180deg, rgb(42 43 52 / .97) 0%, rgb(29 30 38 / .99) 100%)"
          : "linear-gradient(180deg, rgb(36 36 42 / .985) 0%, rgb(25 25 29 / .992) 100%)",
        boxShadow: isLightTheme
          ? `0 30px 64px ${withThemeOpacity("shadow", 0.12)}`
          : `0 34px 80px ${withThemeOpacity("shadow", 0.18)}`,
      }}
    >
      <div
        className="cli-feature-terminal-header"
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          gap: 12,
          padding: isPhone ? "12px 16px" : "14px 18px",
          borderBottom: isLightTheme ? "1px solid rgb(255 255 255 / .08)" : "1px solid rgb(255 255 255 / .055)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <WindowDots />
          <span
            lang="en"
            style={{
              color: isLightTheme ? "rgb(255 255 255 / .76)" : "rgb(255 255 255 / .84)",
              ...typography.body,
              fontSize: isPhone ? 12 : 13,
              fontWeight: fontWeights.semibold,
              opacity: 0.42,
            }}
          >
            <LocalizedText text={title} />
          </span>
        </div>
        <span
          style={{
            marginLeft: "auto",
            padding: isPhone ? "4px 8px" : "5px 10px",
            borderRadius: 999,
            border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
            background: withBrandOpacity("primary", isLightTheme ? 0.12 : 0.1),
            color: "#ffb79b",
            ...typography.caption,
            fontWeight: fontWeights.bold,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            whiteSpace: "nowrap",
          }}
        >
          <LocalizedText text={status} />
        </span>
      </div>

      <div
        className="cli-feature-terminal-body"
        style={{
          position: "relative",
          zIndex: 1,
          padding: isPhone ? "16px 16px 22px" : "18px 22px 28px",
          display: "grid",
          gap: isPhone ? 14 : 16,
          justifyItems: "start",
          textAlign: "left",
        }}
      >
        <TerminalBrandMark isPhone={isPhone} />

        <div
          className="cli-feature-terminal-stream"
          lang="en"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: isPhone ? 5 : 6,
            paddingTop: 2,
            minHeight: isPhone ? 292 : isMobile ? 340 : isTablet ? 390 : 446,
            width: "100%",
          }}
        >
          {lines.map((line, index) => (
            <TerminalLine
              key={`${line}-${index}`}
              line={line}
              isPhone={isPhone}
              delayMs={140 + index * 38}
              showCursor={index === lines.length - 1}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CliSectionHeading({
  titleLineOne,
  titleLineTwo,
  description,
  isPhone,
  isMobile,
  themeText,
  themeTextMuted,
}: {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  isPhone: boolean;
  isMobile: boolean;
  themeText: string;
  themeTextMuted: string;
}) {
  return (
    <div
      style={{
        textAlign: "center",
        maxWidth: 760,
        margin: "0 auto",
      }}
    >
      <h2
        style={{
          margin: 0,
          color: themeText,
          ...typography.title,
          fontSize: isPhone ? 34 : isMobile ? 42 : 54,
          lineHeight: isPhone ? 1.16 : 1.04,
          fontWeight: fontWeights.black,
        }}
      >
        <span style={{ display: "block" }}>
          <LocalizedText text={titleLineOne} />
        </span>
        <span
          style={{
            display: "block",
            background: brandGradients.horizontal,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          <LocalizedText text={titleLineTwo} />
        </span>
      </h2>

      <p
        style={{
          margin: "16px auto 0",
          maxWidth: 680,
          color: themeTextMuted,
          ...typography.bodyLg,
          fontSize: isPhone ? 15 : 17,
          lineHeight: 1.66,
        }}
      >
        <LocalizedText text={description} />
      </p>
    </div>
  );
}

export function CliFeaturePageContent() {
  const { cliFeature } = useCliFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const heroRef = useRef<HTMLElement>(null);
  const setupRef = useRef<HTMLElement>(null);
  const commandsRef = useRef<HTMLElement>(null);
  const operationsRef = useRef<HTMLElement>(null);
  const examplesRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const [activeCommandIndex, setActiveCommandIndex] = useState(0);
  const [commandsPaused, setCommandsPaused] = useState(false);

  const heroInView = useInView(heroRef, 0.18);
  const setupInView = useInView(setupRef, 0.16);
  const commandsInView = useInView(commandsRef, 0.16);
  const operationsInView = useInView(operationsRef, 0.16);
  const examplesInView = useInView(examplesRef, 0.16);
  const stepsInView = useInView(stepsRef, 0.16);

  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 720;
  const isTablet = viewportWidth < 1080;
  const useStackedCommands = viewportWidth < 1040;
  const useStackedSetup = viewportWidth < 1160;
  const useStackedOperations = viewportWidth < 1220;
  const isLightTheme = theme === "light";

  const commandItems = useMemo(
    () =>
      cliFeatureCommandMeta.map((meta) => ({
        ...meta,
        ...cliFeature.commands.items[meta.key],
      })),
    [cliFeature.commands.items],
  );

  const stepItems = useMemo(
    () =>
      cliFeatureStepMeta.map((meta) => ({
        ...meta,
        ...cliFeature.steps.items[meta.key],
      })),
    [cliFeature.steps.items],
  );

  const setupItems = useMemo(
    () =>
      cliFeatureSetupMeta.map((meta) => ({
        ...meta,
        ...cliFeature.setup.items[meta.key],
      })),
    [cliFeature.setup.items],
  );

  const operationItems = useMemo(
    () =>
      cliFeatureOperationMeta.map((meta) => ({
        ...meta,
        ...cliFeature.operations.items[meta.key],
      })),
    [cliFeature.operations.items],
  );
  const featuredOperation = operationItems[0];
  const secondaryOperations = operationItems.slice(1);

  const activeCommand = commandItems[activeCommandIndex] ?? commandItems[0];
  const heroBadgeParts = useMemo(
    () =>
      cliFeature.hero.badge
        .split("—")
        .map((part) => part.trim())
        .filter(Boolean),
    [cliFeature.hero.badge],
  );
  const heroBadgePrimary = heroBadgeParts[0] ?? cliFeature.hero.badge;
  const heroBadgeSecondary = heroBadgeParts[1] ?? "";
  const featuredOperationFlow = useMemo(
    () => [
      {
        ...cliFeature.operations.featuredFlow.environment,
        icon: SlidersHorizontal,
      },
      {
        ...cliFeature.operations.featuredFlow.command,
        icon: Terminal,
      },
      {
        ...cliFeature.operations.featuredFlow.feedback,
        icon: Activity,
      },
    ],
    [cliFeature.operations.featuredFlow],
  );

  useEffect(() => {
    if (!commandsInView || commandsPaused || commandItems.length < 2) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveCommandIndex((current) => (current + 1) % commandItems.length);
    }, 3400);

    return () => window.clearInterval(intervalId);
  }, [commandItems.length, commandsInView, commandsPaused]);

  const stagePadding = isPhone
    ? "102px 16px 72px"
    : isMobile
      ? "112px 20px 84px"
      : isTablet
        ? "122px 32px 96px"
        : "132px 32px 108px";
  const sectionGap = isPhone ? 76 : isMobile ? 90 : isTablet ? 108 : 124;
  const pageBackground = isLightTheme
    ? `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.018)} 16%, ${withThemeOpacity("surface", 0.42)} 42%, ${withBrandOpacity("secondary", 0.012)} 72%, ${themeColors.background} 100%)`
    : `linear-gradient(180deg, ${themeColors.background} 0%, ${withThemeOpacity("surfaceStrong", 0.26)} 20%, ${themeColors.background} 56%, ${withBrandOpacity("secondary", 0.06)} 100%)`;
  const panelSurface = createGlassSurface({
    angle: 154,
    strongOpacity: isLightTheme ? 0.97 : 0.92,
    surfaceOpacity: isLightTheme ? 0.95 : 0.82,
    accentOpacity: isLightTheme ? 0.04 : 0.07,
  });
  const softPanelSurface = createGlassSurface({
    angle: 156,
    strongOpacity: isLightTheme ? 0.95 : 0.9,
    surfaceOpacity: isLightTheme ? 0.93 : 0.78,
    accentOpacity: isLightTheme ? 0.03 : 0.05,
  });
  const commandPanelColumns = useStackedCommands
    ? "1fr"
    : "minmax(270px, 300px) minmax(0, 1fr)";
  const terminalPanelBackground = isLightTheme
    ? "linear-gradient(180deg, rgb(35 36 46 / .975) 0%, rgb(23 24 32 / .992) 100%)"
    : "linear-gradient(180deg, rgb(20 20 28 / .98) 0%, rgb(10 10 14 / .99) 100%)";
  const terminalPanelShadow = isLightTheme
    ? `0 18px 36px ${withThemeOpacity("shadow", 0.12)}`
    : `0 18px 34px ${withThemeOpacity("shadow", 0.16)}`;
  const terminalHeaderBorder = isLightTheme ? "1px solid rgb(255 255 255 / .08)" : "1px solid rgb(255 255 255 / .06)";

  return (
    <main
      style={{
        minHeight: "100vh",
        position: "relative",
        overflowX: "clip",
        color: themeColors.text,
        background: pageBackground,
      }}
    >
      <CliFeaturePageStyles />
      <CursorGlow />
      <Particles />
      <Navbar />

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone ? "28px 28px" : isMobile ? "38px 38px" : "56px 56px",
          opacity: isLightTheme ? 0.06 : 0.08,
          pointerEvents: "none",
        }}
      />

      <section
        style={{
          position: "relative",
          zIndex: 1,
          padding: stagePadding,
        }}
      >
        <div
          style={{
            maxWidth: 1360,
            margin: "0 auto",
          }}
        >
          <section
            ref={heroRef}
            style={{
              position: "relative",
              textAlign: "center",
            }}
          >
            <div
              className={heroInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
                maxWidth: 860,
                margin: "0 auto",
                position: "relative",
                zIndex: 1,
              }}
            >
              {heroBadgeSecondary ? (
                <div
                  style={{
                    display: "inline-grid",
                    gap: 10,
                    justifyItems: "center",
                    padding: isPhone ? "12px 16px" : "14px 20px",
                    borderRadius: 24,
                    border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
                    background: isLightTheme
                      ? `linear-gradient(180deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                      : `linear-gradient(180deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withThemeOpacity("surfaceStrong", 0.72)} 100%)`,
                    boxShadow: `0 18px 34px ${withBrandOpacity("primary", 0.12)}`,
                    marginBottom: isPhone ? 18 : 22,
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "6px 12px",
                      borderRadius: 999,
                      border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                      background: withBrandOpacity("primary", 0.08),
                      color: brandColors.primary,
                      ...typography.caption,
                      fontWeight: fontWeights.bold,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: brandColors.primary,
                        boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.08)}`,
                      }}
                    />
                    <LocalizedText text={heroBadgePrimary} />
                  </span>
                  <span
                    style={{
                      color: themeColors.text,
                      ...typography.bodyStrong,
                      fontSize: isPhone ? 13 : 14,
                      fontWeight: fontWeights.semibold,
                      letterSpacing: "0.02em",
                      textTransform: "uppercase",
                    }}
                  >
                    <LocalizedText text={heroBadgeSecondary} />
                  </span>
                </div>
              ) : (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    padding: isPhone ? "8px 14px" : "9px 16px",
                    borderRadius: 999,
                    border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                    background: withBrandOpacity("primary", 0.08),
                    color: brandColors.primary,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    boxShadow: `0 14px 28px ${withBrandOpacity("primary", 0.1)}`,
                    marginBottom: isPhone ? 18 : 22,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      background: brandColors.primary,
                      boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.08)}`,
                    }}
                  />
                  <LocalizedText text={heroBadgePrimary} />
                </span>
              )}

              <h1
                style={{
                  margin: 0,
                  color: themeColors.text,
                  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                  fontSize: isPhone ? 42 : isMobile ? 56 : isTablet ? 68 : 78,
                  lineHeight: isPhone ? 1.08 : 1.02,
                  fontWeight: fontWeights.black,
                  letterSpacing: isPhone ? "-0.045em" : "-0.06em",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: isPhone ? 10 : 12,
                    flexWrap: isPhone ? "wrap" : "nowrap",
                  }}
                >
                  <span style={{ display: "inline-block" }}>
                    <LocalizedText text={cliFeature.hero.titleLineOne} />
                  </span>
                  <span
                    style={{
                      width: isPhone ? 44 : 54,
                      height: isPhone ? 44 : 54,
                      borderRadius: isPhone ? 14 : 16,
                      display: "grid",
                      placeItems: "center",
                      background: `linear-gradient(145deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withBrandOpacity("secondary", 0.1)} 100%)`,
                      border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                      boxShadow: `0 12px 24px ${withBrandOpacity("primary", 0.14)}`,
                      color: brandColors.primary,
                    }}
                  >
                    <Terminal size={isPhone ? 20 : 24} strokeWidth={2.1} />
                  </span>
                  <span style={{ display: "inline-block" }}>
                    <LocalizedText text={cliFeature.hero.titleLineTwo} />
                  </span>
                </span>
                <span
                  style={{
                    display: "block",
                    marginTop: ".06em",
                    background: brandGradients.horizontal,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  <LocalizedText text={cliFeature.hero.titleAccent} />
                </span>
              </h1>

              <p
                style={{
                  margin: isPhone ? "18px auto 0" : "20px auto 0",
                  maxWidth: 720,
                  color: themeColors.textMuted,
                  ...typography.bodyLg,
                  fontSize: isPhone ? 15 : 17,
                  lineHeight: 1.65,
                }}
              >
                <LocalizedText text={cliFeature.hero.description} />
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginTop: isPhone ? 20 : 24,
                }}
              >
                <Link
                  className="cli-feature-hero-cta"
                  href="/contact"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    minHeight: 50,
                    minWidth: isPhone ? "100%" : 160,
                    padding: "0 20px",
                    borderRadius: 14,
                    border: "none",
                    background: brandGradients.horizontal,
                    color: "#ffffff",
                    textDecoration: "none",
                    ...typography.button,
                    fontWeight: fontWeights.bold,
                    boxShadow: `0 14px 28px ${withBrandOpacity("primary", 0.18)}`,
                  }}
                >
                  <LocalizedText text={cliFeature.hero.primaryCta} />
                  <ArrowRight size={17} strokeWidth={2.2} />
                </Link>

                <Link
                  className="cli-feature-hero-cta"
                  href="/home"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    minHeight: 50,
                    minWidth: isPhone ? "100%" : 152,
                    padding: "0 20px",
                    borderRadius: 14,
                    border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                    background: withThemeOpacity("surface", 0.7),
                    color: themeColors.text,
                    textDecoration: "none",
                    ...typography.button,
                    fontWeight: fontWeights.semibold,
                  }}
                >
                  <ScrollText size={16} strokeWidth={2.1} />
                  <LocalizedText text={cliFeature.hero.secondaryCta} />
                </Link>
              </div>

              <div
                style={{
                  marginTop: 16,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "8px 14px",
                  borderRadius: 999,
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: withThemeOpacity("surface", 0.56),
                  color: themeColors.textMuted,
                  ...typography.bodySm,
                  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                }}
              >
                <LocalizedText text={cliFeature.hero.commandHint} />
              </div>
            </div>

            <div
              className={`${heroInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-floating`}
              style={{
                ["--cli-feature-delay" as string]: "180ms",
                position: "relative",
                zIndex: 1,
                width: isTablet ? "min(100%, 760px)" : "min(100%, 980px)",
                margin: isPhone ? "42px auto 0" : "52px auto 0",
                paddingBottom: isPhone ? 12 : 18,
                animationDelay: ".6s",
              }}
            >
              <div
                className="cli-feature-orbit is-spinning"
                aria-hidden="true"
                style={{
                  width: isPhone ? 320 : isTablet ? 460 : 560,
                  height: isPhone ? 320 : isTablet ? 460 : 560,
                }}
              >
                <span className="cli-feature-orbit-node" style={{ top: "10%", left: "16%" }} />
                <span className="cli-feature-orbit-node" style={{ top: "74%", left: "84%", animationDelay: ".6s" }} />
              </div>
              <div
                className="cli-feature-orbit"
                aria-hidden="true"
                style={{
                  width: isPhone ? 260 : isTablet ? 360 : 430,
                  height: isPhone ? 260 : isTablet ? 360 : 430,
                  borderStyle: "dashed",
                  opacity: 0.7,
                }}
              />

              <HeroTerminal
                lines={cliFeature.hero.terminalLines}
                title={cliFeature.hero.terminalWindowTitle}
                status={cliFeature.hero.terminalStatus}
                isPhone={isPhone}
                isMobile={isMobile}
                isTablet={isTablet}
                isLightTheme={isLightTheme}
              />
            </div>
          </section>

          <section
            ref={setupRef}
            style={{
              marginTop: sectionGap,
            }}
          >
            <div
              className={setupInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.setup.titleLineOne}
                titleLineTwo={cliFeature.setup.titleLineTwo}
                description={cliFeature.setup.description}
                isPhone={isPhone}
                isMobile={isMobile}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              style={{
                marginTop: isPhone ? 28 : 38,
                display: "grid",
                gridTemplateColumns: useStackedSetup ? "1fr" : "minmax(0, 280px) minmax(0, 1fr)",
                gap: isPhone ? 16 : isTablet ? 18 : 26,
                alignItems: "stretch",
              }}
            >
              <div
                className={setupInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
                style={{
                  ["--cli-feature-delay" as string]: "120ms",
                  borderRadius: 28,
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: panelSurface,
                  boxShadow: createGlassShadow(0.1),
                  padding: isPhone ? "18px" : "20px",
                  display: "grid",
                  gridTemplateRows: "auto auto 1fr",
                  gap: 18,
                  height: "100%",
                }}
              >
                <div
                  style={{
                    color: brandColors.primary,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                  }}
                >
                  <LocalizedText text={cliFeature.setup.flowLabel} />
                </div>

                <p
                  style={{
                    margin: 0,
                    color: themeColors.textMuted,
                    ...typography.body,
                    fontSize: isPhone ? 14.5 : 15.5,
                    lineHeight: 1.68,
                  }}
                >
                  <LocalizedText text={cliFeature.setup.flowDescription} />
                </p>

                <div
                  style={{
                    position: "relative",
                    display: "grid",
                    gap: 14,
                    paddingLeft: 20,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: 6,
                      top: 4,
                      bottom: 4,
                      width: 2,
                      borderRadius: 999,
                      background: withThemeOpacity("text", 0.12),
                    }}
                  />
                  {setupItems.map((item) => (
                    <div
                      key={`rail-${item.key}`}
                      style={{
                        position: "relative",
                        color: themeColors.textMuted,
                        ...typography.bodySm,
                        fontSize: 13,
                        lineHeight: 1.55,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          left: -18,
                          top: 8,
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          background: item.accent,
                          boxShadow: `0 0 0 6px ${item.accent}14`,
                        }}
                      />
                      <div
                        style={{
                          color: themeColors.text,
                          ...typography.bodyStrong,
                          fontWeight: fontWeights.bold,
                        }}
                      >
                        <LocalizedText text={item.title} />
                      </div>
                      <div>
                        <LocalizedText text={item.eyebrow} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: isPhone ? 14 : 16,
                  height: "100%",
                }}
              >
                {setupItems.map((item, index) => {
                  const Icon = setupIconMap[item.key];

                  return (
                    <article
                      key={item.key}
                      className={`${setupInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                      style={{
                        ["--cli-feature-delay" as string]: `${160 + index * 70}ms`,
                        borderRadius: 26,
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        background: softPanelSurface,
                        boxShadow: createGlassShadow(0.08),
                        padding: isPhone ? "16px" : "18px 20px",
                        display: "grid",
                        gridTemplateColumns: isPhone ? "1fr" : "auto minmax(0, 1fr) auto",
                        gap: isPhone ? 12 : 16,
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={{
                          width: 50,
                          height: 50,
                          borderRadius: 16,
                          display: "grid",
                          placeItems: "center",
                          background: `${item.accent}16`,
                          border: `1px solid ${item.accent}30`,
                          color: item.accent,
                        }}
                      >
                        <Icon size={20} strokeWidth={2.1} />
                      </span>

                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            color: item.accent,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                          }}
                        >
                          <LocalizedText text={item.eyebrow} />
                        </div>
                        <h3
                          style={{
                            margin: "6px 0 0",
                            color: themeColors.text,
                            ...typography.cardTitle,
                            fontSize: isPhone ? 22 : 24,
                            lineHeight: 1.1,
                            fontWeight: fontWeights.black,
                          }}
                        >
                          <LocalizedText text={item.title} />
                        </h3>
                        <p
                          style={{
                            margin: "8px 0 0",
                            color: themeColors.textMuted,
                            ...typography.body,
                            fontSize: isPhone ? 14.5 : 15,
                            lineHeight: 1.62,
                          }}
                        >
                          <LocalizedText text={item.description} />
                        </p>
                      </div>

                      <div
                        lang="en"
                        className="cli-feature-terminal-line"
                        style={{
                          padding: "10px 12px",
                          borderRadius: 16,
                          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                          background: withThemeOpacity("surface", 0.5),
                          color: item.accent,
                          ...typography.bodySm,
                          fontSize: 12.5,
                          lineHeight: 1.5,
                          minWidth: isPhone ? 0 : 210,
                        }}
                      >
                        <LocalizedText text={item.command} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          <section
            ref={commandsRef}
            style={{
              marginTop: sectionGap,
            }}
          >
            <div
              className={commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
                textAlign: "center",
                maxWidth: 760,
                margin: "0 auto",
              }}
            >
              <h2
                style={{
                  margin: 0,
                  color: themeColors.text,
                  ...typography.title,
                  fontSize: isPhone ? 34 : isMobile ? 42 : 54,
                  lineHeight: isPhone ? 1.16 : 1.04,
                  fontWeight: fontWeights.black,
                }}
              >
                <span style={{ display: "block" }}>
                  <LocalizedText text={cliFeature.commands.titleLineOne} />
                </span>
                <span
                  style={{
                    display: "block",
                    background: brandGradients.horizontal,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  <LocalizedText text={cliFeature.commands.titleLineTwo} />
                </span>
              </h2>

              <p
                style={{
                  margin: "16px auto 0",
                  maxWidth: 640,
                  color: themeColors.textMuted,
                  ...typography.bodyLg,
                  fontSize: isPhone ? 15 : 17,
                  lineHeight: 1.66,
                }}
              >
                <LocalizedText text={cliFeature.commands.description} />
              </p>
            </div>

            <div
              style={{
                marginTop: isPhone ? 28 : 38,
                display: "grid",
                gridTemplateColumns: commandPanelColumns,
                gap: isPhone ? 18 : isTablet ? 22 : 28,
                alignItems: "stretch",
              }}
              onMouseEnter={() => {
                setCommandsPaused(true);
              }}
              onMouseLeave={() => {
                setCommandsPaused(false);
              }}
            >
              <div
                className={commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
                style={{
                  ["--cli-feature-delay" as string]: "120ms",
                  height: "100%",
                }}
              >
                <div
                  style={{
                    position: "relative",
                    height: "100%",
                    borderRadius: isPhone ? 26 : 30,
                    border: createGlassBorder(0.14),
                    background: softPanelSurface,
                    boxShadow: createGlassShadow(0.08),
                    padding: isPhone ? "14px" : "16px",
                    display: "grid",
                    gap: 10,
                    alignContent: "start",
                  }}
                >
                  {!useStackedCommands ? (
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: 28,
                        top: 22,
                        bottom: 22,
                        width: 1,
                        borderRadius: 999,
                        background: withThemeOpacity("text", 0.12),
                      }}
                    />
                  ) : null}
                  {commandItems.map((item) => {
                    const Icon = commandIconMap[item.key];
                    const isActive = activeCommand?.key === item.key;

                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`cli-feature-command-nav-item${isActive ? " is-active" : ""}`}
                        onClick={() => {
                          setActiveCommandIndex(commandItems.findIndex((entry) => entry.key === item.key));
                        }}
                        style={{
                          position: "relative",
                          width: "100%",
                          display: "grid",
                          gridTemplateColumns: "auto minmax(0, 1fr)",
                          alignItems: "center",
                          gap: isPhone ? 12 : 14,
                          padding: isPhone ? "12px 14px" : "14px 16px",
                          paddingLeft: useStackedCommands ? (isPhone ? 14 : 16) : 24,
                          textAlign: "left",
                          borderRadius: 20,
                          border: `1px solid ${isActive ? withThemeOpacity("text", 0.08) : "transparent"}`,
                          background: isActive
                            ? (isLightTheme
                                ? "linear-gradient(180deg, rgb(255 255 255 / .94) 0%, rgb(248 245 239 / .9) 100%)"
                                : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`)
                            : "transparent",
                          color: themeColors.text,
                          boxShadow: isActive
                            ? `0 14px 24px ${withThemeOpacity("shadow", 0.08)}`
                            : "none",
                          cursor: "pointer",
                          overflow: "hidden",
                        }}
                      >
                        {!useStackedCommands ? (
                          <span
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              left: 27,
                              top: "50%",
                              width: 3,
                              height: isActive ? 34 : 0,
                              borderRadius: 999,
                              background: item.accent,
                              boxShadow: isActive ? `0 0 0 5px ${item.accent}12` : "none",
                              transform: "translate(-50%, -50%)",
                              transition:
                                "height .24s cubic-bezier(.22, 1, .36, 1), box-shadow .24s ease, background .24s ease",
                            }}
                          />
                        ) : null}
                        <span
                          style={{
                            width: 42,
                            height: 42,
                            flexShrink: 0,
                            borderRadius: 14,
                            display: "grid",
                            placeItems: "center",
                            background: isActive ? `${item.accent}12` : "transparent",
                            border: `1px solid ${item.accent}70`,
                            color: item.accent,
                          }}
                        >
                          <Icon size={17} strokeWidth={2.1} />
                        </span>
                        <span
                          style={{
                            minWidth: 0,
                            display: "grid",
                            gap: 2,
                          }}
                        >
                          <span
                            style={{
                              color: themeColors.text,
                              ...typography.bodyStrong,
                              fontSize: isPhone ? 14 : 15,
                              fontWeight: fontWeights.bold,
                              textTransform: "lowercase",
                              lineHeight: 1.25,
                            }}
                          >
                            <LocalizedText text={item.label} />
                          </span>
                          <span
                            style={{
                              color: themeColors.textMuted,
                              ...typography.bodySm,
                              fontSize: isPhone ? 12.5 : 13,
                              lineHeight: 1.35,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            <LocalizedText text={item.navSummary} />
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className={commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
                style={{
                  ["--cli-feature-delay" as string]: "180ms",
                  height: "100%",
                }}
              >
                <div
                  className="cli-feature-command-detail-card"
                  style={{
                    borderRadius: isPhone ? 26 : 30,
                    border: createGlassBorder(0.14),
                    background: panelSurface,
                    boxShadow: createGlassShadow(0.12),
                    padding: isPhone ? "18px" : isTablet ? "22px" : "24px 26px",
                    height: "100%",
                  }}
                >
                  <div
                    key={activeCommand.key}
                    className="cli-feature-command-content-swap"
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: 18,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 14,
                        flexWrap: isPhone ? "wrap" : "nowrap",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 14,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            width: isPhone ? 48 : 54,
                            height: isPhone ? 48 : 54,
                            borderRadius: 18,
                            display: "grid",
                            placeItems: "center",
                            background: `${activeCommand.accent}18`,
                            border: `1px solid ${activeCommand.accent}30`,
                            color: activeCommand.accent,
                            flexShrink: 0,
                          }}
                        >
                          {(() => {
                            const Icon = commandIconMap[activeCommand.key];
                            return <Icon size={isPhone ? 20 : 22} strokeWidth={2.1} />;
                          })()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              color: themeColors.text,
                              ...typography.title,
                              fontSize: isPhone ? 28 : isTablet ? 32 : 38,
                              lineHeight: 1.08,
                              fontWeight: fontWeights.black,
                              textWrap: "balance",
                            }}
                          >
                            <LocalizedText text={activeCommand.title} />
                          </div>
                          <p
                            style={{
                              margin: "12px 0 0",
                              maxWidth: 620,
                              color: themeColors.textMuted,
                              ...typography.body,
                              fontSize: isPhone ? 14.5 : 16,
                              lineHeight: 1.66,
                            }}
                          >
                            <LocalizedText text={activeCommand.description} />
                          </p>
                        </div>
                      </div>

                      <div
                        style={{
                          padding: "7px 11px",
                          borderRadius: 999,
                          border: `1px solid ${activeCommand.accent}24`,
                          background: `${activeCommand.accent}10`,
                          color: activeCommand.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.bold,
                          whiteSpace: "nowrap",
                          maxWidth: "100%",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <LocalizedText text={activeCommand.command} />
                      </div>
                    </div>

                    <div
                      className="cli-feature-shell-window"
                      style={{
                        borderRadius: 24,
                        overflow: "hidden",
                        border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                        background: terminalPanelBackground,
                        boxShadow: terminalPanelShadow,
                      }}
                      >
                        <div
                          className="cli-feature-shell-window-head"
                          style={{
                            display: "flex",
                            alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          padding: isPhone ? "14px 16px" : "16px 20px",
                          borderBottom: terminalHeaderBorder,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <WindowDots />
                          <span
                            lang="en"
                            className="cli-feature-shell-window-title"
                            style={{
                              color: "rgb(255 255 255 / .84)",
                              ...typography.body,
                              fontSize: isPhone ? 12 : 13,
                              fontWeight: fontWeights.semibold,
                            }}
                          >
                            <LocalizedText text={activeCommand.terminalLabel} />
                          </span>
                        </div>
                        <span
                          className="cli-feature-shell-window-meta"
                          style={{
                            color: "rgb(255 255 255 / .56)",
                            ...typography.caption,
                            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                          }}
                        >
                          <LocalizedText text={activeCommand.command} />
                        </span>
                      </div>

                      <div
                        lang="en"
                        style={{
                          padding: isPhone ? "16px" : "18px 20px",
                          display: "grid",
                          gap: 5,
                        }}
                      >
                        {activeCommand.terminalLines.map((line, index) => (
                          <TerminalLine
                            key={`${activeCommand.key}-${line}-${index}`}
                            line={line}
                            isPhone={isPhone}
                            showCursor={index === activeCommand.terminalLines.length - 1}
                          />
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 8,
                        alignItems: "center",
                      }}
                    >
                      {activeCommand.tags.map((tag) => (
                        <span
                          key={`${activeCommand.key}-${tag}`}
                          className="cli-feature-command-chip"
                          style={{
                            padding: "6px 10px",
                            borderRadius: 999,
                            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                            background: withThemeOpacity("surface", 0.32),
                            color: themeColors.textMuted,
                            ...typography.caption,
                            fontWeight: fontWeights.medium,
                          }}
                        >
                          <LocalizedText text={tag} />
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            ref={operationsRef}
            style={{
              marginTop: sectionGap,
            }}
          >
            <div
              className={operationsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.operations.titleLineOne}
                titleLineTwo={cliFeature.operations.titleLineTwo}
                description={cliFeature.operations.description}
                isPhone={isPhone}
                isMobile={isMobile}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              style={{
                marginTop: isPhone ? 28 : 38,
                display: "grid",
                gridTemplateColumns: useStackedOperations ? "1fr" : "minmax(0, 1.12fr) minmax(0, 0.88fr)",
                gap: isPhone ? 16 : isTablet ? 18 : 24,
              }}
            >
              {featuredOperation ? (
                <article
                  className={`${operationsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                  style={{
                    ["--cli-feature-delay" as string]: "120ms",
                    position: "relative",
                    borderRadius: 30,
                    border: createGlassBorder(isLightTheme ? 0.14 : 0.12),
                    background: panelSurface,
                    boxShadow: createGlassShadow(isLightTheme ? 0.1 : 0.12),
                    padding: isPhone ? "18px" : isTablet ? "22px" : "24px 24px 22px",
                    display: "grid",
                    gap: isPhone ? 18 : 22,
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      pointerEvents: "none",
                      borderRadius: "inherit",
                      background: isLightTheme
                        ? `radial-gradient(circle at 84% 14%, ${withBrandOpacity("primary", 0.09)} 0%, transparent 26%),
                           radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.05)} 0%, transparent 34%)`
                        : `radial-gradient(circle at 84% 14%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 24%),
                           radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.05)} 0%, transparent 34%)`,
                      zIndex: 0,
                    }}
                  />

                  <div
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: isPhone ? 14 : 16,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 10,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 16,
                            display: "grid",
                            placeItems: "center",
                            background: `${featuredOperation.accent}14`,
                            border: `1px solid ${featuredOperation.accent}22`,
                            color: featuredOperation.accent,
                            flexShrink: 0,
                          }}
                        >
                          {(() => {
                            const Icon = operationIconMap[featuredOperation.key];
                            return <Icon size={18} strokeWidth={2.1} />;
                          })()}
                        </span>
                        <div
                          style={{
                            color: featuredOperation.accent,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                          }}
                        >
                          <LocalizedText text={featuredOperation.detail} />
                        </div>
                      </div>

                      <span
                        style={{
                          padding: "7px 11px",
                          borderRadius: 999,
                          border: `1px solid ${featuredOperation.accent}${isLightTheme ? "24" : "20"}`,
                          background: `${featuredOperation.accent}${isLightTheme ? "10" : "0c"}`,
                          color: featuredOperation.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.bold,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <LocalizedText text={cliFeature.operations.featuredBadge} />
                      </span>
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: isPhone ? 30 : isTablet ? 34 : 42,
                          lineHeight: 1.02,
                          fontWeight: fontWeights.black,
                          letterSpacing: isPhone ? "-0.03em" : "-0.05em",
                          textWrap: "balance",
                          maxWidth: 720,
                        }}
                      >
                        <LocalizedText text={featuredOperation.title} />
                      </h3>

                      <p
                        style={{
                          margin: "12px 0 0",
                          color: themeColors.textMuted,
                          ...typography.body,
                          fontSize: isPhone ? 14.5 : 16,
                          lineHeight: 1.66,
                          maxWidth: 760,
                        }}
                      >
                        <LocalizedText text={featuredOperation.description} />
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: isPhone ? 14 : 18,
                      alignItems: "stretch",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: isPhone ? "1fr" : "repeat(3, minmax(0, 1fr))",
                        gap: 12,
                        alignContent: "start",
                        padding: isPhone ? "14px" : "16px",
                        borderRadius: 24,
                        border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.76)} 0%, ${withBrandOpacity("primary", 0.03)} 100%)`
                          : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.46)} 0%, ${withThemeOpacity("surface", 0.3)} 100%)`,
                      }}
                      >
                        <div
                          style={{
                            color: themeColors.textMuted,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            padding: "2px 2px 0",
                            gridColumn: "1 / -1",
                          }}
                        >
                          <LocalizedText text={cliFeature.operations.featuredRailLabel} />
                        </div>
                      {featuredOperationFlow.map((item, index) => {
                        const Icon = item.icon;

                        return (
                          <div
                            key={item.title}
                            style={{
                              display: "grid",
                              gridTemplateColumns: "auto minmax(0, 1fr)",
                              gap: 12,
                              alignItems: "start",
                              padding: isPhone ? "12px 10px" : "13px 10px",
                              borderTop: isPhone
                                ? index === 0
                                  ? "none"
                                  : `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`
                                : "none",
                              borderLeft: !isPhone && index > 0
                                ? `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`
                                : "none",
                            }}
                          >
                            <span
                              style={{
                                width: 36,
                                height: 36,
                                borderRadius: 12,
                                display: "grid",
                                placeItems: "center",
                                background: `${featuredOperation.accent}${index === 1 ? "16" : "10"}`,
                                border: `1px solid ${featuredOperation.accent}${index === 1 ? "2a" : "1e"}`,
                                color: featuredOperation.accent,
                                flexShrink: 0,
                              }}
                            >
                              <Icon size={16} strokeWidth={2.1} />
                            </span>

                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  color: themeColors.text,
                                  ...typography.body,
                                  fontSize: isPhone ? 14.5 : 15,
                                  fontWeight: fontWeights.semibold,
                                  lineHeight: 1.35,
                                }}
                              >
                                <LocalizedText text={item.title} />
                              </div>
                              <div
                                lang="en"
                                style={{
                                  marginTop: 5,
                                  color: index === 1 ? featuredOperation.accent : themeColors.textMuted,
                                  ...typography.caption,
                                  fontSize: 12.5,
                                  fontWeight: index === 1 ? fontWeights.semibold : fontWeights.medium,
                                  letterSpacing: index === 1 ? "0.01em" : undefined,
                                }}
                              >
                                {item.detail}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              ) : null}

              <div
                style={{
                  display: "grid",
                  gap: isPhone ? 14 : 16,
                }}
              >
                {secondaryOperations.map((item, index) => {
                  const Icon = operationIconMap[item.key];

                  return (
                    <article
                      key={item.key}
                      className={`${operationsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                      style={{
                        ["--cli-feature-delay" as string]: `${180 + index * 60}ms`,
                        borderRadius: 26,
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        background: softPanelSurface,
                        boxShadow: createGlassShadow(0.08),
                        padding: isPhone ? "16px" : "18px 20px",
                        display: "grid",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 14,
                        }}
                      >
                        <span
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: 16,
                            display: "grid",
                            placeItems: "center",
                            background: `${item.accent}16`,
                            border: `1px solid ${item.accent}2a`,
                            color: item.accent,
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={19} strokeWidth={2.1} />
                        </span>

                        <div style={{ minWidth: 0 }}>
                          <h3
                            style={{
                              margin: 0,
                              color: themeColors.text,
                              ...typography.cardTitle,
                              fontSize: isPhone ? 22 : 24,
                              lineHeight: 1.08,
                              fontWeight: fontWeights.black,
                            }}
                          >
                            <LocalizedText text={item.title} />
                          </h3>
                          <div
                            style={{
                              marginTop: 6,
                              color: item.accent,
                              ...typography.caption,
                              fontWeight: fontWeights.bold,
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                            }}
                          >
                            <LocalizedText text={item.detail} />
                          </div>
                        </div>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          color: themeColors.textMuted,
                          ...typography.body,
                          fontSize: isPhone ? 14.5 : 15.5,
                          lineHeight: 1.66,
                        }}
                      >
                        <LocalizedText text={item.description} />
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          <section
            ref={examplesRef}
            style={{
              marginTop: sectionGap,
            }}
          >
            <div
              className={examplesInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.examples.titleLineOne}
                titleLineTwo={cliFeature.examples.titleLineTwo}
                description={cliFeature.examples.description}
                isPhone={isPhone}
                isMobile={isMobile}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              style={{
                marginTop: isPhone ? 28 : 38,
                display: "grid",
                gap: isPhone ? 18 : 22,
              }}
            >
              <div
                className={examplesInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
                style={{
                  ["--cli-feature-delay" as string]: "120ms",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: 12,
                }}
              >
                {cliFeature.examples.chips.map((chip, index) => (
                  <div
                    key={chip}
                    className="cli-feature-command-chip"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 14px",
                      borderRadius: 999,
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: withThemeOpacity("surface", 0.5),
                      color: themeColors.textMuted,
                      ...typography.caption,
                      fontWeight: fontWeights.semibold,
                    }}
                  >
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        background: withBrandOpacity("primary", 0.12),
                        color: brandColors.primary,
                        fontSize: 11,
                        fontWeight: fontWeights.bold,
                      }}
                    >
                      {index + 1}
                    </span>
                    <LocalizedText text={chip} />
                  </div>
                ))}
              </div>

              <div
                className={examplesInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
                style={{
                  ["--cli-feature-delay" as string]: "180ms",
                  animationDelay: ".9s",
                }}
              >
                <div
                  className="cli-feature-command-detail-card cli-feature-floating"
                  style={{
                    borderRadius: isPhone ? 26 : 30,
                    border: createGlassBorder(0.14),
                    background: panelSurface,
                    boxShadow: createGlassShadow(0.12),
                    padding: isPhone ? "18px" : isTablet ? "22px" : "24px 26px",
                    animationDelay: "1.1s",
                  }}
                >
                  <div
                    style={{
                      marginBottom: 18,
                      color: themeColors.textMuted,
                      ...typography.body,
                      fontSize: isPhone ? 14.5 : 15.5,
                      lineHeight: 1.66,
                    }}
                  >
                    <LocalizedText text={cliFeature.examples.helperText} />
                  </div>

                    <div
                      className="cli-feature-shell-window"
                      style={{
                        borderRadius: 24,
                        overflow: "hidden",
                        border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                        background: terminalPanelBackground,
                        boxShadow: terminalPanelShadow,
                      }}
                    >
                      <div
                        className="cli-feature-shell-window-head"
                        style={{
                          display: "flex",
                          alignItems: "center",
                        justifyContent: "space-between",
                          gap: 12,
                          padding: isPhone ? "14px 16px" : "16px 20px",
                          borderBottom: terminalHeaderBorder,
                        }}
                      >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <WindowDots />
                        <span
                          lang="en"
                          className="cli-feature-shell-window-title"
                          style={{
                            color: "rgb(255 255 255 / .84)",
                            ...typography.body,
                            fontSize: isPhone ? 12 : 13,
                            fontWeight: fontWeights.semibold,
                          }}
                        >
                          <LocalizedText text={cliFeature.examples.terminalTitle} />
                        </span>
                      </div>
                      <span
                        className="cli-feature-shell-window-meta"
                        style={{
                          color: "rgb(255 255 255 / .56)",
                          ...typography.caption,
                          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                        }}
                      >
                        a8s cli
                      </span>
                    </div>

                    <div
                      lang="en"
                      style={{
                        padding: isPhone ? "16px" : "18px 20px",
                        display: "grid",
                        gap: 5,
                      }}
                    >
                      {cliFeature.examples.lines.map((line, index) => (
                        <TerminalLine
                          key={`${line}-${index}`}
                          line={line}
                          isPhone={isPhone}
                          showCursor={index === cliFeature.examples.lines.length - 1}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            ref={stepsRef}
            style={{
              marginTop: sectionGap,
            }}
          >
            <div
              className={stepsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.steps.titleLineOne}
                titleLineTwo={cliFeature.steps.titleLineTwo}
                description={cliFeature.steps.description}
                isPhone={isPhone}
                isMobile={isMobile}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              className="cli-feature-step-grid"
              style={{
                marginTop: isPhone ? 30 : 40,
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
                gap: isPhone ? 16 : isTablet ? 18 : 22,
              }}
            >
              {stepItems.map((item, index) => (
                <article
                  key={item.key}
                  className={`${stepsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                  style={{
                    ["--cli-feature-delay" as string]: `${120 + index * 70}ms`,
                    borderRadius: 28,
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: softPanelSurface,
                    boxShadow: createGlassShadow(0.08),
                    padding: isPhone ? "18px" : "20px 20px 18px",
                    display: "grid",
                    gap: 16,
                    minHeight: isMobile ? 0 : 260,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        background: `${item.accent}18`,
                        border: `1px solid ${item.accent}30`,
                        color: item.accent,
                        ...typography.bodyStrong,
                        fontWeight: fontWeights.black,
                      }}
                    >
                      {item.number}
                    </div>

                    <CheckCircle2
                      size={18}
                      strokeWidth={2.2}
                      style={{
                        color: item.accent,
                        opacity: 0.8,
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gap: 10 }}>
                    <h3
                      style={{
                        margin: 0,
                        color: themeColors.text,
                        ...typography.cardTitle,
                        fontSize: isPhone ? 24 : 28,
                        lineHeight: 1.08,
                        fontWeight: fontWeights.black,
                      }}
                    >
                      <LocalizedText text={item.title} />
                    </h3>

                    <p
                      style={{
                        margin: 0,
                        color: themeColors.textMuted,
                        ...typography.body,
                        fontSize: isPhone ? 14.5 : 15.5,
                        lineHeight: 1.66,
                        maxWidth: 460,
                      }}
                    >
                      <LocalizedText text={item.description} />
                    </p>
                  </div>

                  <div
                    lang="en"
                    style={{
                      marginTop: "auto",
                      padding: "14px 14px 12px",
                      borderRadius: 20,
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: withThemeOpacity("surface", 0.56),
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    {item.commandLines.map((line, lineIndex) => (
                      <div
                        key={`${item.key}-${lineIndex}`}
                        className="cli-feature-terminal-line"
                        style={{
                          color: line.startsWith("$") ? item.accent : themeColors.textSoft,
                          ...typography.bodySm,
                          fontSize: 12.5,
                          lineHeight: 1.58,
                        }}
                      >
                        <LocalizedText text={line} />
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>

      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
