"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, ScrollText, Terminal } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  withBrandOpacity,
  withThemeOpacity,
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

function TerminalBrandMark({ isPhone, isMobile, isTablet }: { isPhone: boolean; isMobile: boolean; isTablet: boolean }) {
  const fontSize = isPhone ? 19 : isMobile ? 32 : isTablet ? 42 : 52;
  return (
    <div
      className="cli-feature-terminal-brand-shell tui-font-pixel"
      aria-label="AUTONOMOUS"
      style={{
        fontSize,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        position: "relative",
      }}
    >
      <div
        aria-hidden="true"
        className="cli-feature-terminal-brand-shadow cli-feature-terminal-brand-shadow-back"
        style={{
          position: "absolute",
          left: "50%",
          transform: "translateX(-50%)",
          marginLeft: isPhone ? "2px" : "4px",
          marginTop: isPhone ? "2px" : "4px",
          top: 0,
        }}
      >
        AUTONOMOUS
      </div>
      <div
        aria-hidden="true"
        className="cli-feature-terminal-brand-shadow cli-feature-terminal-brand-shadow-front"
        style={{
          position: "absolute",
          left: "50%",
          transform: "translateX(-50%)",
          marginLeft: isPhone ? "1px" : "2px",
          marginTop: isPhone ? "1px" : "2px",
          top: 0,
        }}
      >
        AUTONOMOUS
      </div>
      <div 
        className="cli-feature-terminal-brand" 
        lang="en"
        style={{
          position: "relative",
          zIndex: 2,
        }}
      >
        AUTONOMOUS
      </div>
    </div>
  );
}

function ConsoleScreen({
  isPhone,
  isMobile,
  onReset,
}: {
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  onReset: () => void;
}) {
  // Keydown listener to reset/logout on 'o' or 'q'
  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "o" || key === "q") {
        onReset();
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [onReset]);

  return (
    <div
      className="flex flex-col w-full h-full text-left font-mono"
      style={{
        background: "#14110f",
        color: "#f6efe8",
        fontSize: isPhone ? 10.5 : isMobile ? 12 : 13,
      }}
    >
      {/* Top Header Bar */}
      <div
        className="w-full flex items-center justify-between px-3 py-1 font-bold text-white animate-tui-pop"
        style={{ background: "#ff5c2f", fontSize: isPhone ? 10.5 : 12.5, animationDelay: "0ms" }}
      >
        <span>a8s-cli</span>
        <span>0 projects</span>
        <span>updated 8s ago</span>
      </div>

      {/* Main Panels Container */}
      <div className="flex flex-1 w-full" style={{ minHeight: isPhone ? 280 : 340 }}>
        {/* Left Column: SECTION */}
        <div
          className="flex flex-col p-3 border-r border-[#2e2620]"
          style={{
            width: isPhone ? "48%" : isMobile ? "42%" : "32%",
            gap: isPhone ? 10 : 14,
          }}
        >
          <div className="animate-tui-pop" style={{ animationDelay: "80ms" }}>
            <div
              className="text-zinc-500 font-bold mb-1.5 uppercase tracking-wider"
              style={{ fontSize: isPhone ? 9.5 : 10.5 }}
            >
              SECTION
            </div>

            <div className="flex flex-col gap-1.5">
              <div
                className="text-zinc-500 font-semibold"
                style={{ fontSize: isPhone ? 9.5 : 10.5 }}
              >
                WORKSPACE
              </div>

              {/* Projects Selected Option */}
              <div
                className="border rounded px-2 py-1 font-bold text-center sm:text-left animate-tui-pop"
                style={{
                  borderColor: "#ff5c2f",
                  color: "#f6efe8",
                  fontSize: isPhone ? 10 : 12,
                  animationDelay: "140ms"
                }}
              >
                &gt; Projects
              </div>

              {/* Deployment Option */}
              <div
                className="border border-zinc-900 rounded px-2 py-1 text-zinc-500 text-center sm:text-left animate-tui-pop"
                style={{ fontSize: isPhone ? 10 : 12, animationDelay: "200ms" }}
              >
                Deployment
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 animate-tui-pop" style={{ animationDelay: "260ms" }}>
            <div
              className="text-zinc-500 font-semibold"
              style={{ fontSize: isPhone ? 9.5 : 10.5 }}
            >
              SECURITY
            </div>
            <div
              className="border border-zinc-900 rounded px-2 py-1 text-zinc-500 text-center sm:text-left"
              style={{ fontSize: isPhone ? 10 : 12 }}
            >
              Image Scanner
            </div>
          </div>

          <div className="flex flex-col gap-1 animate-tui-pop" style={{ animationDelay: "320ms" }}>
            <div
              className="text-zinc-500 font-semibold"
              style={{ fontSize: isPhone ? 9.5 : 10.5 }}
            >
              OBSERVABILITY
            </div>
            <div
              className="border border-zinc-900 rounded px-2 py-1 text-zinc-500 text-center sm:text-left"
              style={{ fontSize: isPhone ? 10 : 12 }}
            >
              Logs
            </div>
            <div
              className="border border-zinc-900 rounded px-2 py-1 text-zinc-500 text-center sm:text-left"
              style={{ fontSize: isPhone ? 10 : 12 }}
            >
              Monitoring
            </div>
          </div>

          <div className="flex flex-col gap-1 animate-tui-pop" style={{ animationDelay: "380ms" }}>
            <div
              className="text-zinc-500 font-semibold"
              style={{ fontSize: isPhone ? 9.5 : 10.5 }}
            >
              SETTINGS
            </div>
            <div
              className="border border-zinc-900 rounded px-2 py-1 text-zinc-500 text-center sm:text-left"
              style={{ fontSize: isPhone ? 10 : 12 }}
            >
              User
            </div>
          </div>

          <div className="text-zinc-600 mt-auto animate-tui-pop" style={{ fontSize: isPhone ? 9.5 : 10.5, animationDelay: "420ms" }}>
            enter opens selected section
          </div>
        </div>

        {/* Right Column: Projects Info */}
        <div
          className="flex flex-col flex-1 p-3 sm:p-4"
          style={{ gap: isPhone ? 10 : 16 }}
        >
          <div className="animate-tui-pop" style={{ animationDelay: "240ms" }}>
            <div className="font-bold text-base sm:text-base text-zinc-100">Projects</div>
            <div
              className="flex items-center gap-1 font-bold mt-0.5"
              style={{ color: "#ff5c2f", fontSize: isPhone ? 10.5 : 12 }}
            >
              <span className="text-base">●</span> selected
            </div>
          </div>

          <hr className="border-[#2e2620] m-0 w-full animate-tui-pop" style={{ animationDelay: "300ms" }} />

          {/* Info Block */}
          <div
            className="flex flex-col gap-1.5 font-mono text-zinc-300 w-full"
            style={{ maxWidth: 260, fontSize: isPhone ? 10 : 12 }}
          >
            <div className="flex justify-between animate-tui-pop" style={{ animationDelay: "360ms" }}>
              <span className="text-zinc-500">Section</span>
              <span className="font-semibold text-right">Workspace</span>
            </div>
            <div className="flex justify-between animate-tui-pop" style={{ animationDelay: "420ms" }}>
              <span className="text-zinc-500">Auth</span>
              <span className="font-semibold text-right text-emerald-400">ready</span>
            </div>
            <div className="flex justify-between animate-tui-pop" style={{ animationDelay: "480ms" }}>
              <span className="text-zinc-500">Projects</span>
              <span className="font-semibold text-right">0 live</span>
            </div>
          </div>

          <hr className="border-[#2e2620] m-0 w-full animate-tui-pop" style={{ animationDelay: "540ms" }} />

          <div className="text-zinc-400 mt-2 animate-tui-pop" style={{ fontSize: isPhone ? 10 : 12, animationDelay: "600ms" }}>
            Press enter to open Projects.
          </div>
        </div>
      </div>

      {/* Bottom Shortcuts Bar */}
      <div
        className="w-full border-t border-[#2e2620] px-3 py-1.5 flex flex-wrap gap-x-3 gap-y-1 text-zinc-500 text-base sm:text-base font-semibold select-none animate-tui-pop"
        style={{ background: "#0c0a09", animationDelay: "700ms" }}
      >
        <div className="flex gap-0.5">
          <span className="text-orange-500 font-bold">k/up</span>
          <span>prev</span>
        </div>
        <div className="flex gap-0.5">
          <span className="text-orange-500 font-bold">j/down</span>
          <span>next</span>
        </div>
        <div className="flex gap-0.5">
          <span className="text-orange-500 font-bold">tab</span>
          <span>focus</span>
        </div>
        <div className="flex gap-0.5">
          <span className="text-orange-500 font-bold">enter</span>
          <span>open</span>
        </div>
        <div className="flex gap-0.5">
          <span className="text-orange-500 font-bold">/</span>
          <span>search</span>
        </div>
        <div className="flex gap-0.5">
          <span className="text-orange-500 font-bold">r</span>
          <span>refresh</span>
        </div>
        <div className="flex gap-0.5 cursor-pointer hover:opacity-85" onClick={onReset}>
          <span className="text-orange-500 font-bold">o</span>
          <span>logout</span>
        </div>
        <div className="flex gap-0.5 cursor-pointer hover:opacity-85" onClick={onReset}>
          <span className="text-orange-500 font-bold">q</span>
          <span>quit</span>
        </div>
      </div>
    </div>
  );
}

function HeroTerminal({
  isPhone,
  isMobile,
  isTablet,
}: {
  lines: string[];
  title: string;
  status: string;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isLightTheme: boolean;
}) {
  const [screen, setScreen] = useState<"login" | "loading" | "console">("login");

  useEffect(() => {
    if (screen === "login") {
      const timer = setTimeout(() => {
        setScreen("loading");
      }, 2000);
      return () => clearTimeout(timer);
    } else if (screen === "loading") {
      const timer = setTimeout(() => {
        setScreen("console");
      }, 2400); // 2.4 seconds loading transition to let lines animate in stagger
      return () => clearTimeout(timer);
    }
  }, [screen]);

  return (
    <div
      className="cli-feature-hero-terminal w-full tui-theme-bg"
      style={{
        borderRadius: isPhone ? borderRadius.xl : borderRadius.xxl,
        border: "1px solid #2e2620",
        background: "#14110f",
        boxShadow: "0 34px 80px rgba(0,0,0,0.4)",
      }}
    >
      <div className="cli-feature-terminal-scan" aria-hidden="true" />
      
      <div
        className="cli-feature-terminal-header relative z-1 flex items-center justify-start gap-3"
        style={{
          padding: isPhone ? "12px 16px" : "14px 18px",
          borderBottom: "1px solid #2e2620",
        }}
      >
        <div className="flex items-center gap-3">
          <WindowDots />
        </div>
      </div>

      <div
        className="cli-feature-terminal-body relative z-1 w-full"
        style={{
          padding: screen === "console" ? 0 : isPhone ? "32px 16px" : "48px 22px",
          minHeight: isPhone ? 320 : isMobile ? 360 : isTablet ? 380 : 400,
          display: screen === "console" ? "flex" : "grid",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {screen === "login" && (
          <div
            className="flex flex-col items-center justify-center text-center w-full my-auto"
            style={{ gap: isPhone ? 28 : 36 }}
          >
            <div className="animate-tui-title">
              <TerminalBrandMark isPhone={isPhone} isMobile={isMobile} isTablet={isTablet} />
            </div>

            <div
              className="flex flex-col items-center gap-3 w-full tui-font-mono"
              style={{ fontSize: isPhone ? 12.5 : 14 }}
            >
              {/* Option 1: Login with Keycloak */}
              <div className="tui-option-row animate-tui-pop" style={{ animationDelay: "150ms" }}>
                <span className="tui-pointer" style={{ opacity: 1 }}>
                  &gt;
                </span>
                <div className="tui-box is-selected">
                  <span className="font-semibold text-left">→ Login with Keycloak</span>
                  <span className="opacity-40">|</span>
                </div>
              </div>

              {/* Option 2: Quit */}
              <div className="tui-option-row animate-tui-pop" style={{ animationDelay: "250ms" }}>
                <span className="tui-pointer" style={{ opacity: 0 }}>
                  &gt;
                </span>
                <div className="tui-box is-unselected">
                  <span className="font-semibold text-left">x Quit</span>
                  <span className="opacity-40">|</span>
                </div>
              </div>
            </div>

            {/* Help instructions */}
            <div 
              className="tui-info-text flex items-center justify-center gap-1.5 tui-font-mono animate-tui-pop"
              style={{ animationDelay: "350ms" }}
            >
              <span className="text-amber-400 font-bold">*</span>
              <span>Press enter to authenticate with Keycloak</span>
            </div>
          </div>
        )}

        {screen === "loading" && (
          <div
            className="flex flex-col items-start text-left tui-font-mono my-auto max-w-md w-full"
            style={{ gap: 14, padding: isPhone ? "0 10px" : "0 20px" }}
          >
            <div 
              className="text-[#a4968c] font-bold text-base uppercase tracking-widest mb-1.5 animate-tui-pop"
              style={{ animationDelay: "0ms" }}
            >
              AUTHENTICATION PIPELINE
            </div>
            
            <div 
              className="type-body-sm animate-tui-pop"
              style={{ color: "#38bdf8", animationDelay: "250ms", fontSize: isPhone ? 11.5 : 13.5 }}
            >
              Connecting to keycloak.autonomous.ai...
            </div>
            
            <div 
              className="type-body-sm animate-tui-pop"
              style={{ color: "#4ade80", animationDelay: "550ms", fontSize: isPhone ? 11.5 : 13.5 }}
            >
              ✔ Received callback authorization code
            </div>
            
            <div 
              className="type-body-sm animate-tui-pop"
              style={{ color: "#4ade80", animationDelay: "850ms", fontSize: isPhone ? 11.5 : 13.5 }}
            >
              ✔ Successfully authenticated with Keycloak!
            </div>
            
            <div 
              className="type-body-sm animate-tui-pop"
              style={{ color: "#4ade80", animationDelay: "1150ms", fontSize: isPhone ? 11.5 : 13.5 }}
            >
              ✔ Loading CLI workspace...
            </div>
            
            <div 
              className="type-body-sm text-zinc-300 flex items-center gap-1.5 mt-2 animate-tui-pop"
              style={{ animationDelay: "1450ms", fontSize: isPhone ? 11.5 : 13.5 }}
            >
              <span>Opening session.</span>
              <span className="tui-cursor" />
            </div>
          </div>
        )}

        {screen === "console" && (
          <ConsoleScreen
            isPhone={isPhone}
            isMobile={isMobile}
            isTablet={isTablet}
            onReset={() => setScreen("login")}
          />
        )}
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
