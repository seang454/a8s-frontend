"use client";

import Link from "next/link";
import { ArrowRight, ScrollText, Terminal } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  withBrandOpacity,
  withThemeOpacity,
  themeColors,
} from "@/styles/colors";
import {
  borderRadius,
  getFeatureIconRadius,
} from "@/styles/border";
import {
  featureHeroTypography,
  getFeatureHeroDescriptionTypography,
  getFeatureHeroTitleFontSize,
  getFeatureHeroTitleLetterSpacing,
  getFeatureHeroTitleLineHeight,
  getFeatureHeroTitleMinHeight,
} from "@/styles/typography";
import { fontWeights } from "@/styles/typography";
import type { CliFeaturePageCopy } from "@/types/cliFeature";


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

export interface CliHeroProps {
  cliFeature: CliFeaturePageCopy;
  viewportWidth: number;
  heroInView: boolean;
  isLightTheme: boolean;
  isPhone: boolean;
  isTablet: boolean;
  isMobile: boolean;
  heroRef: React.RefObject<HTMLElement | null>;
}

export function CliHero({
  cliFeature,
  viewportWidth,
  heroInView,
  isLightTheme,
  isPhone,
  isTablet,
  isMobile,
  heroRef,
}: CliHeroProps) {

  return (
    <section className="relative text-center" ref={heroRef}>
      <div
        className={`${heroInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} max-w-215 mx-auto relative z-1`}
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
  
        <h1
          className="m-0 text-content weight-black"
          style={{
            fontFamily: featureHeroTypography.title.fontFamily,
            fontWeight: featureHeroTypography.title.fontWeight,
            fontSize: getFeatureHeroTitleFontSize(viewportWidth),
            minHeight: getFeatureHeroTitleMinHeight(viewportWidth),
            lineHeight: getFeatureHeroTitleLineHeight(viewportWidth),
            letterSpacing: getFeatureHeroTitleLetterSpacing(viewportWidth),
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
          title={cliFeature.hero.terminalTitle}
          status={cliFeature.hero.terminalStatus}
          isPhone={isPhone}
          isMobile={isMobile}
          isTablet={isTablet}
          isLightTheme={isLightTheme}
        />
      </div>
    </section>
  );
}
