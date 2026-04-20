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
  borderRadius,
  getFeatureCardRadius,
  getFeatureIconRadius,
  getFeaturePanelRadius,
} from "@/styles/border";
import {
  brandColors,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import {
  featureHeroTypography,
  fontWeights,
  getFeatureHeroBadgeTypography,
  getFeatureHeroDescriptionTypography,
  getFeatureHeroSubtitleTypography,
  getFeatureHeroTitleFontSize,
  getFeatureHeroTitleLetterSpacing,
  getFeatureHeroTitleLineHeight,
  getFeatureHeroTitleMinHeight,
  getResponsiveCardTitleTypography,
  getResponsiveTitleTypography,
  getSectionSubtitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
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
    <div className="inline-flex gap-2 items-center" aria-hidden="true">
      {["#ff5f57", "#febc2e", "#28c840"].map((color, index) => (
        <span
          className="cli-feature-window-dot w-3 h-3 rounded-full inline-block"
          key={color}
          style={{
            ["--cli-feature-dot-delay" as string]: `${index * 160}ms`,
            background: color,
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
      <div
        aria-hidden="true"
        className="cli-feature-terminal-brand-shadow cli-feature-terminal-brand-shadow-back"
      >
        AUTONOMOUS
      </div>
      <div
        aria-hidden="true"
        className="cli-feature-terminal-brand-shadow cli-feature-terminal-brand-shadow-front"
      >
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
  const isProgressLine = line.startsWith("Progress:");
  const lineClassName = [
    "cli-feature-terminal-line",
    "cli-feature-terminal-line-reveal",
    "type-body-sm",
    isPrompt ? "is-prompt" : "",
    isSuccess ? "is-success" : "",
    isProgressLine ? "is-progress" : "",
  ]
    .filter(Boolean)
    .join(" ");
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
  const fontWeight =
    isPrompt || isSectionHeading ? fontWeights.bold : fontWeights.medium;

  return (
    <div
      className={lineClassName}
      style={{
        ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        color: tone,
        fontSize: isPhone ? 11.5 : 13,
        lineHeight: isPhone ? 1.54 : 1.58,
        fontWeight,
      }}
    >
      <span className="cli-feature-terminal-line-text" lang="en">
        {line}
      </span>
      {showCursor ? <span className="cli-feature-terminal-cursor" /> : null}
      {isProgressLine ? (
        <span
          className="cli-feature-terminal-progress-track"
          aria-hidden="true"
        >
          <span className="cli-feature-terminal-progress-fill" />
        </span>
      ) : null}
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
      className="cli-feature-hero-terminal w-full"
      style={{
        borderRadius: isPhone ? borderRadius.xl : borderRadius.xxl,
        border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.12 : 0.1)}`,
        background:
          "linear-gradient(180deg, rgb(36 36 42 / .985) 0%, rgb(25 25 29 / .992) 100%)",
        boxShadow: isLightTheme
          ? `0 26px 54px ${withThemeOpacity("shadow", 0.1)}`
          : `0 34px 80px ${withThemeOpacity("shadow", 0.18)}`,
      }}
    >
      <div className="cli-feature-terminal-scan" aria-hidden="true" />
      <div
        className="cli-feature-terminal-header relative z-1 flex items-center justify-start gap-3"
        style={{
          padding: isPhone ? "12px 16px" : "14px 18px",
          borderBottom: isLightTheme
            ? "1px solid rgb(255 255 255 / .08)"
            : "1px solid rgb(255 255 255 / .055)",
        }}
      >
        <div className="flex items-center gap-3">
          <WindowDots />
          <span
            className="type-body weight-semibold opacity-42"
            lang="en"
            style={{
              color: "rgb(255 255 255 / .84)",
              fontSize: isPhone ? 12 : 13,
            }}
          >
            <LocalizedText text={title} />
          </span>
        </div>
        <span
          className="ml-auto rounded-full type-caption weight-bold uppercase"
          data-terminal-status="true"
          style={{
            padding: isPhone ? "4px 8px" : "5px 10px",
            border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
            background: withBrandOpacity("primary", isLightTheme ? 0.12 : 0.1),
            color: "#ffb79b",
            letterSpacing: "0.08em",
            whiteSpace: "nowrap",
          }}
        >
          <LocalizedText text={status} />
        </span>
      </div>

      <div
        className="cli-feature-terminal-body relative z-1 grid justify-items-start text-left"
        style={{
          padding: isPhone ? "16px 16px 22px" : "18px 22px 28px",
          gap: isPhone ? 14 : 16,
        }}
      >
        <TerminalBrandMark isPhone={isPhone} />

        <div
          className="cli-feature-terminal-stream flex flex-col items-start pt-0.5 w-full"
          lang="en"
          style={{
            gap: isPhone ? 5 : 6,
            minHeight: isPhone ? 292 : isMobile ? 340 : isTablet ? 390 : 446,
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
  viewportWidth,
  themeText,
  themeTextMuted,
}: {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  viewportWidth: number;
  themeText: string;
  themeTextMuted: string;
}) {
  return (
    <div className="text-center max-w-190 mx-auto">
      <h2
        className="m-0 type-title weight-black"
        style={{
          ...getSectionTitleTypography(viewportWidth),
          color: themeText,
        }}
      >
        <span className="block">
          <LocalizedText text={titleLineOne} />
        </span>
        <span
          className="block bg-brand-gradient"
          style={{
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          <LocalizedText text={titleLineTwo} />
        </span>
      </h2>

      <p
        className="max-w-170 type-subtitle"
        style={{
          ...getSectionSubtitleTypography(viewportWidth),
          margin: "16px auto 0",
          color: themeTextMuted,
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
  const terminalPanelBackground =
    "linear-gradient(180deg, rgb(20 20 28 / .98) 0%, rgb(10 10 14 / .99) 100%)";
  const terminalPanelShadow = isLightTheme
    ? `0 18px 34px ${withThemeOpacity("shadow", 0.1)}`
    : `0 18px 34px ${withThemeOpacity("shadow", 0.16)}`;
  const terminalHeaderBorder = isLightTheme
    ? "1px solid rgba(91, 68, 46, 0.1)"
    : "1px solid rgb(255 255 255 / .06)";

  return (
    <main
      className="min-h-screen relative overflow-x-clip text-content"
      style={{
        background: pageBackground,
      }}
    >
      <CliFeaturePageStyles />
      <CursorGlow />
      <Particles />

      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "28px 28px"
            : isMobile
              ? "38px 38px"
              : "56px 56px",
          opacity: isLightTheme ? 0.06 : 0.08,
        }}
      />

      <section
        className="relative z-1"
        style={{
          padding: stagePadding,
        }}
      >
        <div className="max-w-340 mx-auto">
          <section className="relative text-center" ref={heroRef}>
            <div
              className={`${heroInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} max-w-215 mx-auto relative z-1`}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              {heroBadgeSecondary ? (
                <div
                  className="gap-2.5 justify-items-center rounded-6"
                  style={{
                    display: "inline-grid",
                    borderRadius: getFeaturePanelRadius(viewportWidth),
                    padding: isPhone ? "12px 16px" : "14px 20px",
                    border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
                    background: isLightTheme
                      ? `linear-gradient(180deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                      : `linear-gradient(180deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withThemeOpacity("surfaceStrong", 0.72)} 100%)`,
                    boxShadow: `0 18px 34px ${withBrandOpacity("primary", 0.12)}`,
                    marginBottom: isPhone ? 18 : 22,
                  }}
                >
                  <span
                    className="inline-flex items-center gap-2.5 rounded-full text-primary type-caption weight-bold uppercase"
                    style={{
                      padding: "6px 12px",
                      borderRadius: borderRadius.pill,
                      border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                      background: withBrandOpacity("primary", 0.08),
                      ...getFeatureHeroBadgeTypography(viewportWidth),
                      letterSpacing: "0.12em",
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        background: brandColors.primary,
                        boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.08)}`,
                      }}
                    />
                    <LocalizedText text={heroBadgePrimary} />
                  </span>
                  <span
                    className="text-content type-body-strong weight-semibold uppercase"
                    style={{
                      ...getFeatureHeroSubtitleTypography(viewportWidth),
                      letterSpacing: "0.02em",
                    }}
                  >
                    <LocalizedText text={heroBadgeSecondary} />
                  </span>
                </div>
              ) : (
                <span
                  className="inline-flex items-center gap-2.5 rounded-full text-primary type-caption weight-bold uppercase"
                  style={{
                    padding: isPhone ? "8px 14px" : "9px 16px",
                    borderRadius: borderRadius.pill,
                    border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                    background: withBrandOpacity("primary", 0.08),
                    ...getFeatureHeroBadgeTypography(viewportWidth),
                    letterSpacing: "0.12em",
                    boxShadow: `0 14px 28px ${withBrandOpacity("primary", 0.1)}`,
                    marginBottom: isPhone ? 18 : 22,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      background: brandColors.primary,
                      boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.08)}`,
                    }}
                  />
                  <LocalizedText text={heroBadgePrimary} />
                </span>
              )}

              <h1
                className="m-0 text-content weight-black"
                style={{
                  fontFamily: featureHeroTypography.title.fontFamily,
                  fontWeight: featureHeroTypography.title.fontWeight,
                  fontSize: getFeatureHeroTitleFontSize(viewportWidth),
                  minHeight: getFeatureHeroTitleMinHeight(viewportWidth),
                  lineHeight: getFeatureHeroTitleLineHeight(viewportWidth),
                  letterSpacing:
                    getFeatureHeroTitleLetterSpacing(viewportWidth),
                }}
              >
                <span
                  className="feature-hero-title-line"
                  style={{
                    whiteSpace: "nowrap",
                  }}
                >
                  <LocalizedText text={cliFeature.hero.titleLineOne} />{" "}
                  <span
                    aria-hidden="true"
                    className="text-primary"
                    style={{
                      display: "inline-grid",
                      width: isPhone ? 44 : 54,
                      height: isPhone ? 44 : 54,
                      marginInlineEnd: isPhone ? 8 : 10,
                      borderRadius: getFeatureIconRadius(viewportWidth),
                      placeItems: "center",
                      verticalAlign: "middle",
                      background: `linear-gradient(145deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withBrandOpacity("secondary", 0.1)} 100%)`,
                      border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                      boxShadow: `0 12px 24px ${withBrandOpacity("primary", 0.14)}`,
                    }}
                  >
                    <Terminal size={isPhone ? 20 : 24} strokeWidth={2.1} />
                  </span>{" "}
                  <LocalizedText text={cliFeature.hero.titleLineTwo} />
                </span>
                <span
                  className="feature-hero-title-line bg-brand-gradient"
                  style={{
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  <LocalizedText text={cliFeature.hero.titleAccent} />
                </span>
              </h1>

              <p
                className="max-w-180 text-muted type-body-lg"
                style={{
                  margin: isPhone ? "18px auto 0" : "20px auto 0",
                  ...getFeatureHeroDescriptionTypography(viewportWidth),
                }}
              >
                <LocalizedText text={cliFeature.hero.description} />
              </p>

              <div
                className="flex items-center justify-center gap-3 flex-wrap"
                style={{
                  marginTop: isPhone ? 20 : 24,
                }}
              >
                <Link
                  className="cli-feature-hero-cta inline-flex items-center justify-center gap-2 min-h-12.5 rounded-3.5 bg-brand-gradient no-underline type-button weight-bold"
                  href="/contact"
                  style={{
                    minWidth: isPhone ? "100%" : 160,
                    padding: "0 20px",
                    borderRadius: borderRadius.pill,
                    border: "none",
                    color: "#ffffff",
                    boxShadow: `0 14px 28px ${withBrandOpacity("primary", 0.18)}`,
                  }}
                >
                  <LocalizedText text={cliFeature.hero.primaryCta} />
                  <ArrowRight size={17} strokeWidth={2.2} />
                </Link>

                <Link
                  className="cli-feature-hero-cta inline-flex items-center justify-center gap-2 min-h-12.5 rounded-3.5 text-content no-underline type-button weight-semibold"
                  href="/home"
                  style={{
                    minWidth: isPhone ? "100%" : 152,
                    padding: "0 20px",
                    borderRadius: borderRadius.pill,
                    border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                    background: withThemeOpacity("surface", 0.7),
                  }}
                >
                  <ScrollText size={16} strokeWidth={2.1} />
                  <LocalizedText text={cliFeature.hero.secondaryCta} />
                </Link>
              </div>

              <div
                className="mt-4 inline-flex items-center justify-center rounded-full text-muted type-body-sm"
                style={{
                  padding: "8px 14px",
                  borderRadius: borderRadius.pill,
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: withThemeOpacity("surface", 0.56),
                  fontFamily:
                    "var(--font-body-latin), Arial, Helvetica, sans-serif",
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
                <span
                  className="cli-feature-orbit-node"
                  style={{ top: "10%", left: "16%" }}
                />
                <span
                  className="cli-feature-orbit-node"
                  style={{ top: "74%", left: "84%", animationDelay: ".6s" }}
                />
              </div>
              <div
                className="cli-feature-orbit opacity-70"
                aria-hidden="true"
                style={{
                  width: isPhone ? 260 : isTablet ? 360 : 430,
                  height: isPhone ? 260 : isTablet ? 360 : 430,
                  borderStyle: "dashed",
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
              className={
                setupInView
                  ? "cli-feature-reveal is-visible"
                  : "cli-feature-reveal"
              }
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.setup.titleLineOne}
                titleLineTwo={cliFeature.setup.titleLineTwo}
                description={cliFeature.setup.description}
                viewportWidth={viewportWidth}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              className="grid items-stretch"
              style={{
                marginTop: isPhone ? 28 : 38,
                gridTemplateColumns: useStackedSetup
                  ? "1fr"
                  : "minmax(0, 280px) minmax(0, 1fr)",
                gap: isPhone ? 16 : isTablet ? 18 : 26,
              }}
            >
              <div
                className={`${setupInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} rounded-7 grid gap-4.5 h-full`}
                style={{
                  ["--cli-feature-delay" as string]: "120ms",
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: panelSurface,
                  boxShadow: createGlassShadow(0.1),
                  padding: isPhone ? "18px" : "20px",
                  gridTemplateRows: "auto auto 1fr",
                }}
              >
                <div
                  className="text-primary type-caption weight-bold uppercase"
                  style={{
                    letterSpacing: "0.12em",
                  }}
                >
                  <LocalizedText text={cliFeature.setup.flowLabel} />
                </div>

                <p
                  className="m-0 text-muted type-body"
                  style={{
                    fontSize: isPhone ? 14.5 : 15.5,
                    lineHeight: 1.68,
                  }}
                >
                  <LocalizedText text={cliFeature.setup.flowDescription} />
                </p>

                <div className="relative grid gap-3.5 pl-5">
                  <span
                    className="absolute left-1.5 top-1 bottom-1 w-0.5 rounded-full"
                    aria-hidden="true"
                    style={{
                      background: withThemeOpacity("text", 0.12),
                    }}
                  />
                  {setupItems.map((item) => (
                    <div
                      className="relative text-muted type-body-sm"
                      key={`rail-${item.key}`}
                      style={{
                        fontSize: 13,
                        lineHeight: 1.55,
                      }}
                    >
                      <span
                        className="absolute top-2 w-2.5 h-2.5 rounded-full"
                        aria-hidden="true"
                        style={{
                          left: -18,
                          background: item.accent,
                          boxShadow: `0 0 0 6px ${item.accent}14`,
                        }}
                      />
                      <div className="text-content type-body-strong weight-bold">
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
                className="grid h-full"
                style={{
                  gap: isPhone ? 14 : 16,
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
                        borderRadius: getFeatureCardRadius(viewportWidth),
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        background: softPanelSurface,
                        boxShadow: createGlassShadow(0.08),
                        padding: isPhone ? "16px" : "18px 20px",
                        display: "grid",
                        gridTemplateColumns: isPhone
                          ? "1fr"
                          : "auto minmax(0, 1fr) auto",
                        gap: isPhone ? 12 : 16,
                        alignItems: "center",
                      }}
                    >
                      <span
                        className="w-12.5 h-12.5 rounded-4 grid"
                        style={{
                          borderRadius: getFeatureIconRadius(viewportWidth),
                          placeItems: "center",
                          background: `${item.accent}16`,
                          border: `1px solid ${item.accent}30`,
                          color: item.accent,
                        }}
                      >
                        <Icon size={20} strokeWidth={2.1} />
                      </span>

                      <div className="min-w-0">
                        <div
                          className="type-caption weight-bold uppercase"
                          style={{
                            color: item.accent,
                            letterSpacing: "0.08em",
                          }}
                        >
                          <LocalizedText text={item.eyebrow} />
                        </div>
                        <h3
                          className="text-content type-card-title weight-black"
                          style={{
                            margin: "6px 0 0",
                            ...getResponsiveCardTitleTypography(viewportWidth, {
                              fontSize: {
                                phone: 22,
                                desktop: 24,
                              },
                              lineHeight: {
                                default: 1.1,
                              },
                              letterSpacing: "-0.03em",
                            }),
                          }}
                        >
                          <LocalizedText text={item.title} />
                        </h3>
                        <p
                          className="text-muted type-card-description"
                          style={{
                            margin: "8px 0 0",
                            lineHeight: 1.62,
                          }}
                        >
                          <LocalizedText text={item.description} />
                        </p>
                      </div>

                      <div
                        lang="en"
                        className="cli-feature-terminal-line rounded-4 type-body-sm"
                        style={{
                          borderRadius: borderRadius.md,
                          padding: "10px 12px",
                          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                          background: withThemeOpacity("surface", 0.5),
                          color: item.accent,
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
              className={`${commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} text-center max-w-190 mx-auto`}
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <h2
                className="m-0 text-content type-title weight-black"
                style={{
                  ...getSectionTitleTypography(viewportWidth),
                }}
              >
                <span className="block">
                  <LocalizedText text={cliFeature.commands.titleLineOne} />
                </span>
                <span
                  className="block bg-brand-gradient"
                  style={{
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  <LocalizedText text={cliFeature.commands.titleLineTwo} />
                </span>
              </h2>

              <p
                className="max-w-160 text-muted type-subtitle"
                style={{
                  ...getSectionSubtitleTypography(viewportWidth),
                  margin: "16px auto 0",
                }}
              >
                <LocalizedText text={cliFeature.commands.description} />
              </p>
            </div>

            <div
              className="grid items-stretch"
              style={{
                marginTop: isPhone ? 28 : 38,
                gridTemplateColumns: commandPanelColumns,
                gap: isPhone ? 18 : isTablet ? 22 : 28,
              }}
              onMouseEnter={() => {
                setCommandsPaused(true);
              }}
              onMouseLeave={() => {
                setCommandsPaused(false);
              }}
            >
              <div
                className={`${commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} h-full`}
                style={{
                  ["--cli-feature-delay" as string]: "120ms",
                }}
              >
                <div
                  className="relative h-full grid gap-2.5 content-start"
                  style={{
                    borderRadius: getFeaturePanelRadius(viewportWidth),
                    border: createGlassBorder(0.14),
                    background: softPanelSurface,
                    boxShadow: createGlassShadow(0.08),
                    padding: isPhone ? "14px" : "16px",
                  }}
                >
                  {!useStackedCommands ? (
                    <span
                      className="absolute left-7 top-5.5 bottom-5.5 w-px rounded-full"
                      aria-hidden="true"
                      style={{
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
                          setActiveCommandIndex(
                            commandItems.findIndex(
                              (entry) => entry.key === item.key,
                            ),
                          );
                        }}
                        style={{
                          position: "relative",
                          width: "100%",
                          display: "grid",
                          gridTemplateColumns: "auto minmax(0, 1fr)",
                          alignItems: "center",
                          gap: isPhone ? 12 : 14,
                          padding: isPhone ? "12px 14px" : "14px 16px",
                          paddingLeft: useStackedCommands
                            ? isPhone
                              ? 14
                              : 16
                            : 24,
                          textAlign: "left",
                          borderRadius: borderRadius.lg,
                          border: `1px solid ${isActive ? withThemeOpacity("text", 0.08) : "transparent"}`,
                          background: isActive
                            ? isLightTheme
                              ? "linear-gradient(180deg, rgb(255 255 255 / .94) 0%, rgb(248 245 239 / .9) 100%)"
                              : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`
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
                            className="absolute left-6.75 w-0.75 rounded-full"
                            aria-hidden="true"
                            style={{
                              top: "50%",
                              height: isActive ? 34 : 0,
                              background: item.accent,
                              boxShadow: isActive
                                ? `0 0 0 5px ${item.accent}12`
                                : "none",
                              transform: "translate(-50%, -50%)",
                              transition:
                                "height .24s cubic-bezier(.22, 1, .36, 1), box-shadow .24s ease, background .24s ease",
                            }}
                          />
                        ) : null}
                        <span
                          className="w-10.5 h-10.5 rounded-3.5 grid"
                          style={{
                            borderRadius: getFeatureIconRadius(viewportWidth),
                            flexShrink: 0,
                            placeItems: "center",
                            background: isActive
                              ? `${item.accent}12`
                              : "transparent",
                            border: `1px solid ${item.accent}70`,
                            color: item.accent,
                          }}
                        >
                          <Icon size={17} strokeWidth={2.1} />
                        </span>
                        <span className="min-w-0 grid gap-0.5">
                          <span
                            className="text-content type-body-strong weight-bold lowercase"
                            style={{
                              fontSize: isPhone ? 14 : 15,
                              lineHeight: 1.25,
                            }}
                          >
                            <LocalizedText text={item.label} />
                          </span>
                          <span
                            className="text-muted type-body-sm overflow-hidden"
                            style={{
                              fontSize: isPhone ? 12.5 : 13,
                              lineHeight: 1.35,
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
                className={`${commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} h-full`}
                style={{
                  ["--cli-feature-delay" as string]: "180ms",
                }}
              >
                <div
                  className="cli-feature-command-detail-card h-full"
                  style={{
                    borderRadius: getFeaturePanelRadius(viewportWidth),
                    border: createGlassBorder(0.14),
                    background: panelSurface,
                    boxShadow: createGlassShadow(0.12),
                    padding: isPhone ? "18px" : isTablet ? "22px" : "24px 26px",
                  }}
                >
                  <div
                    key={activeCommand.key}
                    className="cli-feature-command-content-swap relative z-1 grid gap-4.5"
                  >
                    <div
                      className="flex items-start justify-between gap-3.5"
                      style={{
                        flexWrap: isPhone ? "wrap" : "nowrap",
                      }}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className="rounded-4.5 grid"
                          style={{
                            width: isPhone ? 48 : 54,
                            height: isPhone ? 48 : 54,
                            borderRadius: getFeatureIconRadius(viewportWidth),
                            placeItems: "center",
                            background: `${activeCommand.accent}18`,
                            border: `1px solid ${activeCommand.accent}30`,
                            color: activeCommand.accent,
                            flexShrink: 0,
                          }}
                        >
                          {(() => {
                            const Icon = commandIconMap[activeCommand.key];
                            return (
                              <Icon
                                size={isPhone ? 20 : 22}
                                strokeWidth={2.1}
                              />
                            );
                          })()}
                        </span>
                        <div className="min-w-0">
                          <div
                            className="text-content type-title weight-black"
                            style={{
                              ...getResponsiveTitleTypography(viewportWidth, {
                                fontSize: {
                                  phone: 28,
                                  tablet: 32,
                                  desktop: 38,
                                },
                                lineHeight: {
                                  default: 1.08,
                                },
                                letterSpacing: "-0.04em",
                              }),
                              textWrap: "balance",
                            }}
                          >
                            <LocalizedText text={activeCommand.title} />
                          </div>
                          <p
                            className="max-w-155 text-muted type-card-description"
                            style={{
                              margin: "12px 0 0",
                              lineHeight: 1.66,
                            }}
                          >
                            <LocalizedText text={activeCommand.description} />
                          </p>
                        </div>
                      </div>

                      <div
                        className="rounded-full type-caption weight-bold max-w-full overflow-hidden"
                        style={{
                          padding: "7px 11px",
                          border: `1px solid ${activeCommand.accent}24`,
                          background: `${activeCommand.accent}10`,
                          color: activeCommand.accent,
                          whiteSpace: "nowrap",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <LocalizedText text={activeCommand.command} />
                      </div>
                    </div>

                    <div
                      className="cli-feature-shell-window rounded-6 overflow-hidden"
                      style={{
                        borderRadius: getFeaturePanelRadius(viewportWidth),
                        border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                        background: terminalPanelBackground,
                        boxShadow: terminalPanelShadow,
                      }}
                    >
                      <div
                        className="cli-feature-shell-window-head flex items-center justify-between gap-3"
                        style={{
                          padding: isPhone ? "14px 16px" : "16px 20px",
                          borderBottom: terminalHeaderBorder,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <WindowDots />
                          <span
                            lang="en"
                            className="cli-feature-shell-window-title type-body weight-semibold"
                            style={{
                              color: "rgb(255 255 255 / .84)",
                              fontSize: isPhone ? 12 : 13,
                            }}
                          >
                            <LocalizedText text={activeCommand.terminalLabel} />
                          </span>
                        </div>
                        <span
                          className="cli-feature-shell-window-meta type-caption"
                          style={{
                            color: "rgb(255 255 255 / .56)",
                            fontFamily:
                              "var(--font-body-latin), Arial, Helvetica, sans-serif",
                          }}
                        >
                          <LocalizedText text={activeCommand.command} />
                        </span>
                      </div>

                      <div
                        className="grid gap-1.25"
                        lang="en"
                        style={{
                          padding: isPhone ? "16px" : "18px 20px",
                        }}
                      >
                        {activeCommand.terminalLines.map((line, index) => (
                          <TerminalLine
                            key={`${activeCommand.key}-${line}-${index}`}
                            line={line}
                            isPhone={isPhone}
                            showCursor={
                              index === activeCommand.terminalLines.length - 1
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 items-center">
                      {activeCommand.tags.map((tag) => (
                        <span
                          key={`${activeCommand.key}-${tag}`}
                          className="cli-feature-command-chip rounded-full text-muted type-caption weight-medium"
                          style={{
                            padding: "6px 10px",
                            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                            background: withThemeOpacity("surface", 0.32),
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
              className={
                operationsInView
                  ? "cli-feature-reveal is-visible"
                  : "cli-feature-reveal"
              }
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.operations.titleLineOne}
                titleLineTwo={cliFeature.operations.titleLineTwo}
                description={cliFeature.operations.description}
                viewportWidth={viewportWidth}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              className="grid"
              style={{
                marginTop: isPhone ? 28 : 38,
                gridTemplateColumns: useStackedOperations
                  ? "1fr"
                  : "minmax(0, 1.12fr) minmax(0, 0.88fr)",
                gap: isPhone ? 16 : isTablet ? 18 : 24,
              }}
            >
              {featuredOperation ? (
                <article
                  className={`${operationsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                  style={{
                    ["--cli-feature-delay" as string]: "120ms",
                    position: "relative",
                    borderRadius: getFeaturePanelRadius(viewportWidth),
                    border: createGlassBorder(isLightTheme ? 0.14 : 0.12),
                    background: panelSurface,
                    boxShadow: createGlassShadow(isLightTheme ? 0.1 : 0.12),
                    padding: isPhone
                      ? "18px"
                      : isTablet
                        ? "22px"
                        : "24px 24px 22px",
                    display: "grid",
                    gap: isPhone ? 18 : 22,
                  }}
                >
                  <div
                    className="absolute inset-0 pointer-events-none z-0"
                    aria-hidden="true"
                    style={{
                      borderRadius: "inherit",
                      background: isLightTheme
                        ? `radial-gradient(circle at 84% 14%, ${withBrandOpacity("primary", 0.09)} 0%, transparent 26%),
                           radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.05)} 0%, transparent 34%)`
                        : `radial-gradient(circle at 84% 14%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 24%),
                           radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.05)} 0%, transparent 34%)`,
                    }}
                  />

                  <div
                    className="relative z-1 grid"
                    style={{
                      gap: isPhone ? 14 : 16,
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-10.5 h-10.5 rounded-4 grid"
                          style={{
                            borderRadius: getFeatureIconRadius(viewportWidth),
                            placeItems: "center",
                            background: `${featuredOperation.accent}14`,
                            border: `1px solid ${featuredOperation.accent}22`,
                            color: featuredOperation.accent,
                            flexShrink: 0,
                          }}
                        >
                          {(() => {
                            const Icon =
                              operationIconMap[featuredOperation.key];
                            return <Icon size={18} strokeWidth={2.1} />;
                          })()}
                        </span>
                        <div
                          className="type-caption weight-bold uppercase"
                          style={{
                            color: featuredOperation.accent,
                            letterSpacing: "0.08em",
                          }}
                        >
                          <LocalizedText text={featuredOperation.detail} />
                        </div>
                      </div>

                      <span
                        className="rounded-full type-caption weight-bold"
                        style={{
                          padding: "7px 11px",
                          border: `1px solid ${featuredOperation.accent}${isLightTheme ? "24" : "20"}`,
                          background: `${featuredOperation.accent}${isLightTheme ? "10" : "0c"}`,
                          color: featuredOperation.accent,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <LocalizedText
                          text={cliFeature.operations.featuredBadge}
                        />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3
                        className="m-0 text-content type-card-title weight-black max-w-180"
                        style={{
                          ...getResponsiveCardTitleTypography(viewportWidth, {
                            fontSize: {
                              phone: 30,
                              tablet: 34,
                              desktop: 42,
                            },
                            lineHeight: {
                              default: 1.02,
                            },
                            letterSpacing: isPhone ? "-0.03em" : "-0.05em",
                          }),
                          textWrap: "balance",
                        }}
                      >
                        <LocalizedText text={featuredOperation.title} />
                      </h3>

                      <p
                        className="text-muted type-card-description max-w-190"
                        style={{
                          margin: "12px 0 0",
                          lineHeight: 1.66,
                        }}
                      >
                        <LocalizedText text={featuredOperation.description} />
                      </p>
                    </div>
                  </div>

                  <div
                    className="relative z-1 grid items-stretch"
                    style={{
                      gap: isPhone ? 14 : 18,
                    }}
                  >
                    <div
                      className="grid gap-3 content-start rounded-6"
                      style={{
                        borderRadius: isPhone ? borderRadius.lg : borderRadius.xl,
                        gridTemplateColumns: isPhone
                          ? "1fr"
                          : "repeat(3, minmax(0, 1fr))",
                        padding: isPhone ? "14px" : "16px",
                        border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.76)} 0%, ${withBrandOpacity("primary", 0.03)} 100%)`
                          : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.46)} 0%, ${withThemeOpacity("surface", 0.3)} 100%)`,
                      }}
                    >
                      <div
                        className="text-muted type-caption weight-bold uppercase col-span-full"
                        style={{
                          letterSpacing: "0.08em",
                          padding: "2px 2px 0",
                        }}
                      >
                        <LocalizedText
                          text={cliFeature.operations.featuredRailLabel}
                        />
                      </div>
                      {featuredOperationFlow.map((item, index) => {
                        const Icon = item.icon;

                        return (
                          <div
                            className="grid gap-3 items-start"
                            key={item.title}
                            style={{
                              gridTemplateColumns: "auto minmax(0, 1fr)",
                              padding: isPhone ? "12px 10px" : "13px 10px",
                              borderTop: isPhone
                                ? index === 0
                                  ? "none"
                                  : `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`
                                : "none",
                              borderLeft:
                                !isPhone && index > 0
                                  ? `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`
                                  : "none",
                            }}
                          >
                            <span
                              className="w-9 h-9 rounded-3 grid"
                              style={{
                                borderRadius: borderRadius.md,
                                placeItems: "center",
                                background: `${featuredOperation.accent}${index === 1 ? "16" : "10"}`,
                                border: `1px solid ${featuredOperation.accent}${index === 1 ? "2a" : "1e"}`,
                                color: featuredOperation.accent,
                                flexShrink: 0,
                              }}
                            >
                              <Icon size={16} strokeWidth={2.1} />
                            </span>

                            <div className="min-w-0">
                              <div
                                className="text-content type-body weight-semibold"
                                style={{
                                  fontSize: isPhone ? 14.5 : 15,
                                  lineHeight: 1.35,
                                }}
                              >
                                <LocalizedText text={item.title} />
                              </div>
                              <div
                                className="mt-1.25 type-caption"
                                lang="en"
                                style={{
                                  color:
                                    index === 1
                                      ? featuredOperation.accent
                                      : themeColors.textMuted,
                                  fontSize: 12.5,
                                  fontWeight:
                                    index === 1
                                      ? fontWeights.semibold
                                      : fontWeights.medium,
                                  letterSpacing:
                                    index === 1 ? "0.01em" : undefined,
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
                className="grid"
                style={{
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
                        borderRadius: getFeatureCardRadius(viewportWidth),
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        background: softPanelSurface,
                        boxShadow: createGlassShadow(0.08),
                        padding: isPhone ? "16px" : "18px 20px",
                        display: "grid",
                        gap: 12,
                      }}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className="w-11.5 h-11.5 rounded-4 grid"
                          style={{
                            borderRadius: getFeatureIconRadius(viewportWidth),
                            placeItems: "center",
                            background: `${item.accent}16`,
                            border: `1px solid ${item.accent}2a`,
                            color: item.accent,
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={19} strokeWidth={2.1} />
                        </span>

                        <div className="min-w-0">
                          <h3
                            className="m-0 text-content type-card-title weight-black"
                            style={{
                              ...getResponsiveCardTitleTypography(viewportWidth, {
                                fontSize: {
                                  phone: 22,
                                  desktop: 24,
                                },
                                lineHeight: {
                                  default: 1.08,
                                },
                                letterSpacing: "-0.03em",
                              }),
                            }}
                          >
                            <LocalizedText text={item.title} />
                          </h3>
                          <div
                            className="mt-1.5 type-caption weight-bold uppercase"
                            style={{
                              color: item.accent,
                              letterSpacing: "0.06em",
                            }}
                          >
                            <LocalizedText text={item.detail} />
                          </div>
                        </div>
                      </div>

                      <p
                        className="m-0 text-muted type-card-description"
                        style={{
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
              className={
                examplesInView
                  ? "cli-feature-reveal is-visible"
                  : "cli-feature-reveal"
              }
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.examples.titleLineOne}
                titleLineTwo={cliFeature.examples.titleLineTwo}
                description={cliFeature.examples.description}
                viewportWidth={viewportWidth}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              className="grid"
              style={{
                marginTop: isPhone ? 28 : 38,
                gap: isPhone ? 18 : 22,
              }}
            >
              <div
                className={`${examplesInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} flex flex-wrap justify-center gap-3`}
                style={{
                  ["--cli-feature-delay" as string]: "120ms",
                }}
              >
                {cliFeature.examples.chips.map((chip, index) => (
                  <div
                    key={chip}
                    className="cli-feature-command-chip inline-flex items-center gap-2.5 rounded-full text-muted type-caption weight-semibold"
                    style={{
                      padding: "10px 14px",
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: withThemeOpacity("surface", 0.5),
                    }}
                  >
                    <span
                      className="w-6 h-6 rounded-full grid text-primary weight-bold"
                      style={{
                        placeItems: "center",
                        background: withBrandOpacity("primary", 0.12),
                        fontSize: 11,
                      }}
                    >
                      {index + 1}
                    </span>
                    <LocalizedText text={chip} />
                  </div>
                ))}
              </div>

              <div
                className={
                  examplesInView
                    ? "cli-feature-reveal is-visible"
                    : "cli-feature-reveal"
                }
                style={{
                  ["--cli-feature-delay" as string]: "180ms",
                  animationDelay: ".9s",
                }}
              >
                <div
                  className="cli-feature-command-detail-card cli-feature-floating"
                  style={{
                    borderRadius: getFeaturePanelRadius(viewportWidth),
                    border: createGlassBorder(0.14),
                    background: panelSurface,
                    boxShadow: createGlassShadow(0.12),
                    padding: isPhone ? "18px" : isTablet ? "22px" : "24px 26px",
                    animationDelay: "1.1s",
                  }}
                >
                  <div
                    className="mb-4.5 text-muted type-body"
                    style={{
                      fontSize: isPhone ? 14.5 : 15.5,
                      lineHeight: 1.66,
                    }}
                  >
                    <LocalizedText text={cliFeature.examples.helperText} />
                  </div>

                  <div
                    className="cli-feature-shell-window rounded-6 overflow-hidden"
                    style={{
                      borderRadius: getFeaturePanelRadius(viewportWidth),
                      border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                      background: terminalPanelBackground,
                      boxShadow: terminalPanelShadow,
                    }}
                  >
                    <div
                      className="cli-feature-shell-window-head flex items-center justify-between gap-3"
                      style={{
                        padding: isPhone ? "14px 16px" : "16px 20px",
                        borderBottom: terminalHeaderBorder,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <WindowDots />
                        <span
                          lang="en"
                          className="cli-feature-shell-window-title type-body weight-semibold"
                          style={{
                            color: "rgb(255 255 255 / .84)",
                            fontSize: isPhone ? 12 : 13,
                          }}
                        >
                          <LocalizedText
                            text={cliFeature.examples.terminalTitle}
                          />
                        </span>
                      </div>
                      <span
                        className="cli-feature-shell-window-meta type-caption"
                        style={{
                          color: "rgb(255 255 255 / .56)",
                          fontFamily:
                            "var(--font-body-latin), Arial, Helvetica, sans-serif",
                        }}
                      >
                        a8s cli
                      </span>
                    </div>

                    <div
                      className="grid gap-1.25"
                      lang="en"
                      style={{
                        padding: isPhone ? "16px" : "18px 20px",
                      }}
                    >
                      {cliFeature.examples.lines.map((line, index) => (
                        <TerminalLine
                          key={`${line}-${index}`}
                          line={line}
                          isPhone={isPhone}
                          showCursor={
                            index === cliFeature.examples.lines.length - 1
                          }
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
              className={
                stepsInView
                  ? "cli-feature-reveal is-visible"
                  : "cli-feature-reveal"
              }
              style={{
                ["--cli-feature-delay" as string]: "40ms",
              }}
            >
              <CliSectionHeading
                titleLineOne={cliFeature.steps.titleLineOne}
                titleLineTwo={cliFeature.steps.titleLineTwo}
                description={cliFeature.steps.description}
                viewportWidth={viewportWidth}
                themeText={themeColors.text}
                themeTextMuted={themeColors.textMuted}
              />
            </div>

            <div
              className="cli-feature-step-grid grid"
              style={{
                marginTop: isPhone ? 30 : 40,
                gridTemplateColumns: isMobile
                  ? "1fr"
                  : "repeat(2, minmax(0, 1fr))",
                gap: isPhone ? 16 : isTablet ? 18 : 22,
              }}
            >
              {stepItems.map((item, index) => (
                <article
                  key={item.key}
                  className={`${stepsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                  style={{
                    ["--cli-feature-delay" as string]: `${120 + index * 70}ms`,
                    borderRadius: getFeatureCardRadius(viewportWidth),
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: softPanelSurface,
                    boxShadow: createGlassShadow(0.08),
                    padding: isPhone ? "18px" : "20px 20px 18px",
                    display: "grid",
                    gap: 16,
                    minHeight: isMobile ? 0 : 260,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="w-10.5 h-10.5 rounded-full grid type-body-strong weight-black"
                      style={{
                        placeItems: "center",
                        background: `${item.accent}18`,
                        border: `1px solid ${item.accent}30`,
                        color: item.accent,
                      }}
                    >
                      {item.number}
                    </div>

                    <CheckCircle2
                      className="opacity-80"
                      size={18}
                      strokeWidth={2.2}
                      style={{
                        color: item.accent,
                      }}
                    />
                  </div>

                  <div className="grid gap-2.5">
                    <h3
                      className="m-0 text-content type-card-title weight-black"
                      style={{
                        ...getResponsiveCardTitleTypography(viewportWidth, {
                          fontSize: {
                            phone: 24,
                            desktop: 28,
                          },
                          lineHeight: {
                            default: 1.08,
                          },
                          letterSpacing: "-0.04em",
                        }),
                      }}
                    >
                      <LocalizedText text={item.title} />
                    </h3>

                    <p
                      className="m-0 text-muted type-card-description max-w-115"
                      style={{
                        lineHeight: 1.66,
                      }}
                    >
                      <LocalizedText text={item.description} />
                    </p>
                  </div>

                  <div
                    className="mt-auto rounded-5 grid gap-1.5"
                    lang="en"
                    style={{
                      borderRadius: isPhone ? borderRadius.lg : borderRadius.xl,
                      padding: "14px 14px 12px",
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: withThemeOpacity("surface", 0.56),
                    }}
                  >
                    {item.commandLines.map((line, lineIndex) => (
                      <div
                        key={`${item.key}-${lineIndex}`}
                        className="cli-feature-terminal-line type-body-sm"
                        style={{
                          color: line.startsWith("$")
                            ? item.accent
                            : themeColors.textSoft,
                          fontSize: 13.5,
                          lineHeight: 1.62,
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
    </main>
  );
}
