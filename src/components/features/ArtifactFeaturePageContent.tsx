"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import {
  Archive,
  ArrowRight,
  BellRing,
  CheckCircle2,
  LockKeyhole,
  ScrollText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { Footer, Navbar } from "@/components/layout";
import {
  artifactFeatureBenefitMeta,
  artifactFeatureScanLogLines,
} from "@/data/artifactFeatureData";
import { useArtifactFeatureI18n } from "@/hooks/useArtifactFeatureI18n";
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
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type {
  ArtifactFeatureBenefitKey,
  ArtifactFeatureRbacPanelKey,
} from "@/types/artifactFeature";
import { ArtifactFeaturePageStyles } from "./ArtifactFeaturePageStyles";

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

const ARTIFACT_HERO_IMAGE_SRC = "/artifact-feature/productivity.png";

const benefitIconMap: Record<ArtifactFeatureBenefitKey, LucideIcon> = {
  trivy: ShieldCheck,
  rbac: LockKeyhole,
  webhooks: BellRing,
  audit: ScrollText,
};

const rbacPanelIconMap: Record<ArtifactFeatureRbacPanelKey, LucideIcon> = {
  roles: LockKeyhole,
  policies: Archive,
};

function WindowDots() {
  return (
    <div
      aria-hidden="true"
      style={{
        display: "inline-flex",
        gap: 6,
        alignItems: "center",
      }}
    >
      {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
        <span
          key={color}
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: color,
            display: "inline-block",
          }}
        />
      ))}
    </div>
  );
}

function ArtifactScanWindow({
  logStreamRef,
  visibleLogCount,
  title,
  streamLabel,
}: {
  logStreamRef: React.RefObject<HTMLPreElement | null>;
  visibleLogCount: number;
  title: string;
  streamLabel: string;
}) {
  return (
    <div
      className="artifact-scan-window artifact-stage-rise"
      style={{
        ["--artifact-item-delay" as string]: "220ms",
        borderRadius: 30,
        border: createGlassBorder(0.14),
        background:
          "linear-gradient(180deg, rgba(24,24,28,0.98) 0%, rgba(12,12,16,0.94) 100%)",
        boxShadow: "0 22px 50px rgba(0,0,0,0.16)",
        padding: "18px 18px 16px",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <WindowDots />
          <span
            style={{
              color: "#ffffff",
              ...typography.body,
              fontSize: 13,
              fontWeight: fontWeights.semibold,
            }}
          >
            <LocalizedText text={title} />
          </span>
        </div>
        <span
          style={{
            padding: "5px 10px",
            borderRadius: 999,
            background: "rgba(255,106,34,0.16)",
            border: "1px solid rgba(255,106,34,0.24)",
            color: "#fdba74",
            ...typography.body,
            fontSize: 11.5,
            fontWeight: fontWeights.semibold,
          }}
        >
          <LocalizedText text={streamLabel} />
        </span>
      </div>

      <pre
        ref={logStreamRef}
        className="artifact-log-stream"
        style={{
          margin: 0,
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "auto",
          padding: "14px 14px 16px",
          borderRadius: 20,
          border: "1px solid rgba(255,255,255,0.08)",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)",
          fontFamily: "var(--font-geist-mono), var(--font-mono), monospace",
          fontSize: 12,
          lineHeight: 1.72,
          whiteSpace: "pre-wrap",
        }}
      >
        <code>
          {artifactFeatureScanLogLines.slice(0, visibleLogCount).map((line, index, visibleLines) => (
            <span
              key={`${line}-${index}`}
              className="artifact-log-line"
              style={{
                color: line.includes("CVE=")
                  ? "#fdba74"
                  : line.includes("warning")
                    ? "#fda4af"
                    : line.includes("status=verified") || line.includes("result=pass")
                      ? "#4ade80"
                      : "rgba(255,255,255,0.8)",
              }}
            >
              {line}
              {index === visibleLines.length - 1 ? (
                <span className="artifact-log-caret" aria-hidden="true">▍</span>
              ) : null}
              {index < visibleLines.length - 1 ? "\n" : ""}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

export function ArtifactFeaturePageContent() {
  const { artifactFeature } = useArtifactFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 640;
  const isMobile = viewportWidth < 960;
  const isDarkTheme = theme === "dark";
  const heroRef = useRef<HTMLDivElement>(null);
  const registryRef = useRef<HTMLDivElement>(null);
  const scansRef = useRef<HTMLDivElement>(null);
  const rbacRef = useRef<HTMLDivElement>(null);
  const logStreamRef = useRef<HTMLPreElement>(null);
  const heroInView = useInView(heroRef, 0.18);
  const registryInView = useInView(registryRef, 0.18);
  const scansInView = useInView(scansRef, 0.18);
  const rbacInView = useInView(rbacRef, 0.18);
  const [visibleLogCount, setVisibleLogCount] = useState(0);

  const sectionMaxWidth = isPhone
    ? "calc(100vw - 28px)"
    : isMobile
      ? "min(100vw - 48px, 1040px)"
      : "min(1120px, calc(100vw - 72px))";
  const sectionSpacing = isPhone ? 108 : isMobile ? 126 : 152;
  const sectionSeparation = isPhone ? 46 : isMobile ? 62 : 78;
  const pageBackground = isDarkTheme
    ? "linear-gradient(180deg, #130d0a 0%, #160f0d 40%, #120d0b 100%)"
    : "linear-gradient(180deg, #fcf3e6 0%, #fff8ee 38%, #fff5e9 100%)";
  const gridColor = isDarkTheme ? "rgba(255,255,255,0.05)" : "rgba(255,106,34,0.05)";

  useEffect(() => {
    if (!scansInView) {
      const resetTimeoutId = window.setTimeout(() => {
        setVisibleLogCount(0);
      }, 0);

      return () => window.clearTimeout(resetTimeoutId);
    }

    const totalLines = artifactFeatureScanLogLines.length;
    const delay =
      visibleLogCount === 0 ? 260 : visibleLogCount >= totalLines ? 1700 : 200;

    const timeoutId = window.setTimeout(() => {
      setVisibleLogCount((current) => {
        if (current === 0) {
          return 1;
        }

        if (current >= totalLines) {
          return 1;
        }

        return current + 1;
      });
    }, delay);

    return () => window.clearTimeout(timeoutId);
  }, [scansInView, visibleLogCount]);

  useEffect(() => {
    const node = logStreamRef.current;

    if (!node) {
      return;
    }

    node.scrollTo({
      top: node.scrollHeight,
      behavior: visibleLogCount <= 1 ? "auto" : "smooth",
    });
  }, [visibleLogCount]);

  return (
    <main
      className="artifact-feature-shell"
      style={{
        minHeight: "100vh",
        background: pageBackground,
        color: themeColors.text,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <ArtifactFeaturePageStyles />
      <CursorGlow />
      <Particles />

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
          backgroundSize: isPhone ? "46px 46px" : "58px 58px",
          opacity: isDarkTheme ? 0.62 : 0.54,
          pointerEvents: "none",
        }}
      />

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 80,
          right: "-10%",
          width: isPhone ? 220 : 380,
          height: isPhone ? 220 : 380,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.16)} 0%, transparent 72%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />

      <Navbar />

      <section
        style={{
          position: "relative",
          paddingTop: isPhone ? 110 : 136,
          paddingBottom: sectionSpacing,
        }}
      >
        <div
          ref={heroRef}
          className={heroInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
          style={{
            ["--artifact-reveal-delay" as string]: "40ms",
            width: sectionMaxWidth,
            margin: "0 auto",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div className="artifact-hero-grid">
            <div
              className="artifact-stage-rise"
              style={{
                ["--artifact-item-delay" as string]: "90ms",
              }}
            >
              <h1
                style={{
                  margin: 0,
                  color: themeColors.text,
                  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                  fontSize: isPhone ? 42 : isMobile ? 60 : 74,
                  lineHeight: isPhone ? 1.08 : 1.03,
                  fontWeight: fontWeights.black,
                  letterSpacing: isPhone ? "-0.05em" : "-0.055em",
                  textWrap: "balance",
                }}
              >
                <span className="artifact-hero-title-line">
                  <LocalizedText text={artifactFeature.hero.titleLineOne} />
                </span>
                <span className="artifact-hero-title-line">
                  <LocalizedText text={artifactFeature.hero.titleLineTwo} />
                </span>
                <span
                  className="artifact-hero-title-line artifact-hero-accent"
                  style={{
                    background: brandGradients.horizontal,
                    display: "inline-block",
                  }}
                >
                  <LocalizedText text={artifactFeature.hero.titleAccent} />
                </span>
              </h1>

              <p
                style={{
                  margin: "18px 0 0",
                  maxWidth: 560,
                  color: themeColors.textMuted,
                  ...typography.bodyLg,
                  fontSize: isPhone ? 15 : 16,
                  lineHeight: 1.66,
                }}
              >
                <LocalizedText text={artifactFeature.hero.description} />
              </p>

              <div
                className="artifact-stage-fade"
                style={{
                  ["--artifact-item-delay" as string]: "170ms",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 12,
                  marginTop: 24,
                }}
              >
                <button
                  type="button"
                  style={{
                    minHeight: 44,
                    padding: "0 18px",
                    borderRadius: 999,
                    border: "none",
                    background: brandGradients.horizontal,
                    color: "#ffffff",
                    ...typography.body,
                    fontSize: 14,
                    fontWeight: fontWeights.bold,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    boxShadow: "0 12px 24px rgba(255,106,34,0.16)",
                  }}
                >
                  <LocalizedText text={artifactFeature.hero.primaryCta} />
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  style={{
                    minHeight: 44,
                    padding: "0 18px",
                    borderRadius: 999,
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isDarkTheme
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(255,252,248,0.9)",
                    color: themeColors.text,
                    ...typography.body,
                    fontSize: 14,
                    fontWeight: fontWeights.semibold,
                    cursor: "pointer",
                  }}
                >
                  <LocalizedText text={artifactFeature.hero.secondaryCta} />
                </button>
              </div>
            </div>

            <div
              className="artifact-hero-visual artifact-stage-fade"
              style={{
                ["--artifact-item-delay" as string]: "150ms",
              }}
            >
              <span className="artifact-hero-universe" />
              <span className="artifact-hero-glow" />
              <span className="artifact-hero-orbit artifact-hero-orbit-outer" />
              <span className="artifact-hero-orbit artifact-hero-orbit-inner" />
              <span className="artifact-hero-spark artifact-hero-spark-one" />
              <span className="artifact-hero-spark artifact-hero-spark-two" />
              <span className="artifact-hero-spark artifact-hero-spark-three" />
              <div className="artifact-hero-image-shell">
                <Image
                  src={ARTIFACT_HERO_IMAGE_SRC}
                  alt="Harbor artifact registry illustration"
                  width={512}
                  height={512}
                  sizes="(max-width: 720px) 280px, (max-width: 1100px) 340px, 420px"
                  className="artifact-hero-image"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        ref={registryRef}
        className={registryInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
        style={{
          ["--artifact-reveal-delay" as string]: "66ms",
          width: sectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
          position: "relative",
        }}
      >
        <div
          className="artifact-stage-rise"
          style={{
            ["--artifact-item-delay" as string]: "90ms",
            maxWidth: 720,
            margin: "0 auto 34px",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.display,
              fontSize: isPhone ? 30 : 40,
              lineHeight: 1.08,
              letterSpacing: "-0.05em",
              textWrap: "balance",
            }}
          >
            <LocalizedText text={artifactFeature.registry.title} />
          </h2>
          <p
            style={{
              margin: "14px auto 0",
              maxWidth: 660,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: 15,
              lineHeight: 1.64,
            }}
          >
            <LocalizedText text={artifactFeature.registry.description} />
          </p>
        </div>

        <div className="artifact-benefit-grid">
          {artifactFeatureBenefitMeta.map((item, index) => {
            const Icon = benefitIconMap[item.key];
            const copy = artifactFeature.registry.items[item.key];

            return (
              <article
                key={item.key}
                className="artifact-benefit-card artifact-stage-rise"
                style={{
                  ["--artifact-item-delay" as string]: `${140 + index * 55}ms`,
                  borderRadius: 26,
                  border: isDarkTheme
                    ? createGlassBorder(0.08)
                    : `1px solid ${withBrandOpacity("primary", 0.08)}`,
                  background: isDarkTheme
                    ? createGlassSurface({
                        angle: 156,
                        strongOpacity: 0.82,
                        surfaceOpacity: 0.68,
                        accentOpacity: 0.06,
                      })
                    : "linear-gradient(180deg, rgba(255,252,249,0.97) 0%, rgba(255,245,238,0.92) 100%)",
                  boxShadow: isDarkTheme
                    ? createGlassShadow(0.06)
                    : "0 18px 34px rgba(170,102,54,0.08)",
                  padding: isPhone ? "22px 20px" : "24px 22px",
                }}
              >
                <div
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: 18,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: `1px solid ${item.accent}34`,
                    background: `${item.accent}14`,
                    color: item.accent,
                    marginBottom: 18,
                  }}
                >
                  <Icon size={22} strokeWidth={2.05} />
                </div>
                <h3
                  style={{
                    margin: 0,
                    color: themeColors.text,
                    ...typography.cardTitle,
                    fontSize: 21,
                    lineHeight: 1.14,
                    letterSpacing: "-0.04em",
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  style={{
                    margin: "12px 0 0",
                    color: themeColors.textMuted,
                    ...typography.body,
                    fontSize: 15,
                    lineHeight: 1.64,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section
        ref={scansRef}
        className={scansInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
        style={{
          ["--artifact-reveal-delay" as string]: "74ms",
          width: sectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
          position: "relative",
        }}
      >
        <div
          className="artifact-stage-rise"
          style={{
            ["--artifact-item-delay" as string]: "90ms",
            maxWidth: 660,
            margin: "0 auto 34px",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.display,
              fontSize: isPhone ? 30 : 40,
              lineHeight: 1.08,
              letterSpacing: "-0.05em",
              textWrap: "balance",
            }}
          >
            <span style={{ display: "block" }}>
              <LocalizedText text={artifactFeature.scans.titleLineOne} />
            </span>
            <span style={{ display: "block" }}>
              <LocalizedText text={artifactFeature.scans.titleLineTwo} />
            </span>
          </h2>
          <p
            style={{
              margin: "14px auto 0",
              maxWidth: 660,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: 15,
              lineHeight: 1.64,
            }}
          >
            <LocalizedText text={artifactFeature.scans.description} />
          </p>
        </div>

        <div className="artifact-scan-shell">
          <div
            className="artifact-scan-info-card artifact-stage-rise"
            style={{
              ["--artifact-item-delay" as string]: "150ms",
              borderRadius: 28,
              border: isDarkTheme
                ? createGlassBorder(0.08)
                : `1px solid ${withBrandOpacity("primary", 0.08)}`,
              background: isDarkTheme
                ? createGlassSurface({
                    angle: 152,
                    strongOpacity: 0.82,
                    surfaceOpacity: 0.68,
                    accentOpacity: 0.06,
                  })
                : "linear-gradient(180deg, rgba(255,251,247,0.98) 0%, rgba(255,245,238,0.9) 100%)",
              boxShadow: isDarkTheme
                ? createGlassShadow(0.06)
                : "0 20px 36px rgba(170,102,54,0.08)",
              padding: isPhone ? "22px 20px" : "26px 24px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 18,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
                background: withBrandOpacity("primary", 0.12),
                color: brandColors.primary,
                marginBottom: 18,
              }}
            >
              <ShieldCheck size={24} strokeWidth={2.05} />
            </div>
            <div
              style={{
                display: "grid",
                gap: 14,
              }}
            >
              {artifactFeature.scans.points.map((point) => (
                <div
                  key={point}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: brandColors.primary,
                      boxShadow: `0 0 0 8px ${withBrandOpacity("primary", 0.08)}`,
                      marginTop: 8,
                      flexShrink: 0,
                    }}
                  />
                  <p
                    style={{
                      margin: 0,
                      color: themeColors.textMuted,
                      ...typography.bodyLg,
                      fontSize: 15,
                      lineHeight: 1.64,
                    }}
                  >
                    <LocalizedText text={point} />
                  </p>
                </div>
              ))}
            </div>
          </div>

          <ArtifactScanWindow
            logStreamRef={logStreamRef}
            streamLabel={artifactFeature.scans.streamLabel}
            title={artifactFeature.scans.windowTitle}
            visibleLogCount={visibleLogCount}
          />
        </div>
      </section>

      <section
        ref={rbacRef}
        className={rbacInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
        style={{
          ["--artifact-reveal-delay" as string]: "82ms",
          width: sectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: isPhone ? 108 : 136,
          position: "relative",
        }}
      >
        <div
          className="artifact-stage-rise"
          style={{
            ["--artifact-item-delay" as string]: "90ms",
            maxWidth: 720,
            margin: "0 auto 34px",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.display,
              fontSize: isPhone ? 30 : 40,
              lineHeight: 1.08,
              letterSpacing: "-0.05em",
              textWrap: "balance",
            }}
          >
            <LocalizedText text={artifactFeature.rbac.title} />
          </h2>
          <p
            style={{
              margin: "14px auto 0",
              maxWidth: 660,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: 15,
              lineHeight: 1.64,
            }}
          >
            <LocalizedText text={artifactFeature.rbac.description} />
          </p>
        </div>

        <div className="artifact-rbac-panel-grid">
          {(["roles", "policies"] as const).map((key, index) => {
            const Icon = rbacPanelIconMap[key];
            const copy = artifactFeature.rbac.panels[key];
            const accent = key === "roles" ? brandColors.primary : "#60a5fa";

            return (
              <article
                key={key}
                className="artifact-rbac-panel artifact-stage-rise"
                style={{
                  ["--artifact-item-delay" as string]: `${140 + index * 60}ms`,
                  borderRadius: 28,
                  border: isDarkTheme
                    ? createGlassBorder(0.08)
                    : `1px solid ${accent}22`,
                  background:
                    isDarkTheme
                      ? createGlassSurface({
                          angle: 156,
                          strongOpacity: 0.8,
                          surfaceOpacity: 0.66,
                          accentOpacity: 0.04,
                        })
                      : key === "roles"
                        ? "linear-gradient(180deg, rgba(255,106,34,0.09) 0%, rgba(255,250,246,0.95) 100%)"
                        : "linear-gradient(180deg, rgba(96,165,250,0.09) 0%, rgba(248,252,255,0.95) 100%)",
                  boxShadow: isDarkTheme
                    ? createGlassShadow(0.06)
                    : "0 18px 34px rgba(170,102,54,0.08)",
                  padding: isPhone ? "22px 20px" : "26px 24px",
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 18,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: `1px solid ${accent}34`,
                    background: `${accent}14`,
                    color: accent,
                    marginBottom: 18,
                  }}
                >
                  <Icon size={22} strokeWidth={2.05} />
                </div>
                <h3
                  style={{
                    margin: 0,
                    color: themeColors.text,
                    ...typography.cardTitle,
                    fontSize: 22,
                    lineHeight: 1.14,
                    letterSpacing: "-0.04em",
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  style={{
                    margin: "12px 0 0",
                    color: themeColors.textMuted,
                    ...typography.body,
                    fontSize: 15,
                    lineHeight: 1.64,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>
                <div
                  style={{
                    display: "grid",
                    gap: 10,
                    marginTop: 18,
                  }}
                >
                  {copy.points.map((point) => (
                    <div
                      key={point}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 10,
                      }}
                    >
                      <CheckCircle2
                        size={16}
                        strokeWidth={2.2}
                        color={accent}
                        style={{ marginTop: 3, flexShrink: 0 }}
                      />
                      <p
                        style={{
                          margin: 0,
                          color: themeColors.textMuted,
                          ...typography.body,
                          fontSize: 14.5,
                          lineHeight: 1.58,
                        }}
                      >
                        <LocalizedText text={point} />
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        <article
          className="artifact-rbac-table artifact-stage-rise"
          style={{
            ["--artifact-item-delay" as string]: "240ms",
            borderRadius: 28,
            border: isDarkTheme
              ? createGlassBorder(0.08)
              : `1px solid ${withBrandOpacity("primary", 0.08)}`,
            background: isDarkTheme
              ? createGlassSurface({
                  angle: 156,
                  strongOpacity: 0.82,
                  surfaceOpacity: 0.68,
                  accentOpacity: 0.05,
                })
              : "linear-gradient(180deg, rgba(255,252,249,0.97) 0%, rgba(255,247,241,0.92) 100%)",
            boxShadow: isDarkTheme
              ? createGlassShadow(0.06)
              : "0 20px 38px rgba(170,102,54,0.08)",
            padding: isPhone ? "20px 16px" : "22px 20px",
          }}
        >
          <div
            style={{
              marginBottom: 14,
            }}
          >
            <h3
              style={{
                margin: 0,
                color: themeColors.text,
                ...typography.cardTitle,
                fontSize: 21,
                lineHeight: 1.14,
                letterSpacing: "-0.04em",
              }}
            >
              <LocalizedText text={artifactFeature.rbac.matrix.title} />
            </h3>
            <p
              style={{
                margin: "10px 0 0",
                color: themeColors.textMuted,
                ...typography.body,
                fontSize: 14.5,
                lineHeight: 1.6,
              }}
            >
              <LocalizedText text={artifactFeature.rbac.matrix.description} />
            </p>
          </div>

          <div
            style={{
              overflowX: "auto",
            }}
          >
            <table>
              <thead>
                <tr>
                  <th
                    style={{
                      color: themeColors.textMuted,
                      ...typography.caption,
                      fontSize: 11.5,
                      fontWeight: fontWeights.bold,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    <LocalizedText text={artifactFeature.rbac.matrix.actionHeader} />
                  </th>
                  {(["developer", "maintainer", "owner"] as const).map((role) => (
                    <th
                      key={role}
                      style={{
                        color: themeColors.textMuted,
                        ...typography.caption,
                        fontSize: 11.5,
                        fontWeight: fontWeights.bold,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      <LocalizedText text={artifactFeature.rbac.matrix.roleHeaders[role]} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {artifactFeature.rbac.matrix.rows.map((row) => (
                  <tr key={row.action}>
                    <td
                      style={{
                        minWidth: 220,
                        color: themeColors.text,
                        ...typography.body,
                        fontSize: 14.5,
                        fontWeight: fontWeights.medium,
                      }}
                    >
                      <LocalizedText text={row.action} />
                    </td>
                    {(["developer", "maintainer", "owner"] as const).map((role) => {
                      const value = row[role];
                      const isAllowed = value === "Yes" || value === "បាន";
                      const accent = isAllowed ? "#22c55e" : "#f87171";

                      return (
                        <td
                          key={`${row.action}-${role}`}
                          style={{
                            color: accent,
                            ...typography.body,
                            fontSize: 14,
                            fontWeight: fontWeights.semibold,
                          }}
                        >
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <Footer />
      <ScrollToTopButton />
    </main>
  );
}
