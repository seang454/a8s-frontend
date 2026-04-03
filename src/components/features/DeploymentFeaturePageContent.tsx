"use client";

import Image from "next/image";
import {
  CheckCircle2,
  FolderGit2,
  Gauge,
  Globe2,
  type LucideIcon,
  Rocket,
  SlidersHorizontal,
  TerminalSquare,
} from "lucide-react";
import { useRef } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  CursorGlow,
  GuideMascot,
  Particles,
  ScrollToTopButton,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import {
  deploymentFeatureLogLines,
  deploymentFeatureStepMeta,
} from "@/data/deploymentFeatureData";
import { useDeploymentFeatureI18n } from "@/hooks/useDeploymentFeatureI18n";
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
import type { DeploymentFeatureStepKey } from "@/types/deploymentFeature";
import { DeploymentFeaturePageStyles } from "./DeploymentFeaturePageStyles";

const stepIconMap: Record<DeploymentFeatureStepKey, LucideIcon> = {
  importRepo: FolderGit2,
  configure: SlidersHorizontal,
  deploy: Rocket,
  monitor: Gauge,
};

const DEPLOYMENT_PAGE_IMAGE_SRC = "/feature/deployment-detail.png";
const KUBERNETES_BADGE_SRC = "/deploy_icon/kubernetes.svg";
const PROMETHEUS_BADGE_SRC = "/deploy_icon/prometheus.svg";
const GRAFANA_BADGE_SRC = "/deploy_icon/grafana.svg";

function GitHubLogo() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2C6.48 2 2 6.58 2 12.22c0 4.5 2.87 8.31 6.84 9.66.5.09.68-.22.68-.49 0-.24-.01-1.05-.01-1.9-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.11 2.91.85.09-.66.35-1.11.64-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.74 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.36 1.91-1.33 2.75-1.05 2.75-1.05.55 1.43.2 2.48.1 2.74.64.72 1.03 1.63 1.03 2.75 0 3.95-2.34 4.81-4.58 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.8 0 .27.18.59.69.49A10.25 10.25 0 0 0 22 12.22C22 6.58 17.52 2 12 2Z"
      />
    </svg>
  );
}

function GitLabLogo() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="#E24329"
        d="m12 21.58 4.42-13.61H7.58L12 21.58Z"
      />
      <path
        fill="#FC6D26"
        d="M12 21.58 7.58 7.97H1.39L12 21.58Z"
      />
      <path
        fill="#FCA326"
        d="M1.39 7.97.05 12.09a.92.92 0 0 0 .34 1.03L12 21.58 1.39 7.97Z"
      />
      <path
        fill="#FC6D26"
        d="M22.61 7.97H16.42L12 21.58 22.61 7.97Z"
      />
      <path
        fill="#FCA326"
        d="m22.61 7.97 1.34 4.12a.92.92 0 0 1-.34 1.03L12 21.58 22.61 7.97Z"
      />
      <path
        fill="#E24329"
        d="m16.42 7.97-1.9-5.84a.48.48 0 0 0-.91 0L12 7.97h4.42Z"
      />
      <path
        fill="#E24329"
        d="M12 7.97 10.39 2.13a.48.48 0 0 0-.91 0l-1.9 5.84H12Z"
      />
    </svg>
  );
}

function DeploymentMascot({
  autoMessageKey,
  autoShowMessage,
  className,
  greetingText,
  variant,
}: {
  autoMessageKey: string;
  autoShowMessage: boolean;
  className?: string;
  greetingText: string;
  variant: "preview" | "logs";
}) {
  return (
    <GuideMascot
      autoHideMs={2800}
      autoMessageKey={autoMessageKey}
      autoShowMessage={autoShowMessage}
      className={className}
      greetingText={greetingText}
      showGreetingOnHover
      style={
        variant === "logs"
          ? {
              transform: "scale(0.82)",
              transformOrigin: "left center",
            }
          : undefined
      }
    />
  );
}

export function DeploymentFeaturePageContent() {
  const { deploymentFeature } = useDeploymentFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const previewRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const logsRef = useRef<HTMLElement>(null);
  const previewInView = useInView(previewRef, 0.12);
  const stepsInView = useInView(stepsRef, 0.12);
  const logsInView = useInView(logsRef, 0.12);
  const isLightTheme = theme === "light";
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth < 1120;
  const isCompactDesktop = viewportWidth < 1320;

  return (
    <main
      className="deployment-page-shell"
      style={{
        minHeight: "100vh",
        position: "relative",
        overflowX: "clip",
        color: themeColors.text,
        background: isLightTheme
          ? `linear-gradient(180deg, #fffdfa 0%, ${withBrandOpacity("primary", 0.06)} 18%, #fff9f4 44%, ${themeColors.background} 100%)`
          : `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.06)} 18%, ${themeColors.background} 46%, ${withBrandOpacity("secondary", 0.035)} 100%)`,
      }}
    >
      <DeploymentFeaturePageStyles />
      <CursorGlow />
      <Particles />
      <Navbar />

      <div
        className="deployment-page-grid"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", isLightTheme ? 0.07 : 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", isLightTheme ? 0.07 : 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "34px 34px"
            : isMobile
              ? "42px 42px"
              : isTablet
                ? "54px 54px"
                : "72px 72px",
          opacity: isLightTheme ? 0.42 : 0.18,
          pointerEvents: "none",
        }}
      />
      <div
        className="deployment-page-orb"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 118,
          left: isPhone ? -80 : isMobile ? -40 : 20,
          width: isPhone ? 180 : isMobile ? 240 : 360,
          height: isPhone ? 180 : isMobile ? 240 : 360,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", isLightTheme ? 0.18 : 0.14)} 0%, transparent 68%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />
      <div
        className="deployment-page-orb"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 520,
          right: isPhone ? -90 : isMobile ? -60 : -20,
          width: isPhone ? 220 : isMobile ? 280 : 420,
          height: isPhone ? 220 : isMobile ? 280 : 420,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", isLightTheme ? 0.13 : 0.1)} 0%, transparent 70%)`,
          filter: "blur(22px)",
          pointerEvents: "none",
        }}
      />

      <section
        className="deployment-page-stage"
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          padding: isPhone
            ? "106px 14px 72px"
            : isMobile
              ? "118px 20px 80px"
              : isTablet
                ? "128px 30px 94px"
                : isCompactDesktop
                  ? "136px 44px 106px"
                  : "140px 64px 112px",
        }}
      >
        <section
          ref={previewRef}
          className={
            previewInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-preview"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-preview"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "70ms",
            maxWidth: 1160,
            margin: "0 auto",
            position: "relative",
          }}
          data-guide-side="left"
        >
          <div
            className="deployment-section-head deployment-feature-hero-head"
            style={{
              maxWidth: 760,
              margin: "0 auto",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.94 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: createGlassShadow(isLightTheme ? 0.06 : 0.12),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.preview.topTag} />
            </div>

            <h1
              style={{
                margin: isPhone ? "18px 0 0" : "22px 0 0",
                color: themeColors.text,
                ...typography.display,
                fontSize: isPhone
                  ? "clamp(38px, 12vw, 56px)"
                  : isMobile
                    ? "clamp(48px, 8vw, 72px)"
                    : "clamp(60px, 5.6vw, 86px)",
                lineHeight: isPhone ? 1.02 : 0.98,
                letterSpacing: isPhone ? "-1.8px" : "-2.8px",
              }}
            >
              <span style={{ display: "block" }}>
                <LocalizedText text={deploymentFeature.hero.titleLineOne} />
              </span>
              <span style={{ display: "block" }}>
                <LocalizedText text={deploymentFeature.hero.titleLineTwo} />{" "}
                <span
                  className="deployment-title-accent"
                  style={{
                    background: brandGradients.horizontal,
                  }}
                >
                  <LocalizedText text={deploymentFeature.hero.titleAccent} />
                </span>
              </span>
            </h1>

            <p
              style={{
                margin: isPhone ? "16px auto 0" : "18px auto 0",
                maxWidth: 620,
                color: themeColors.textMuted,
                ...typography.body,
                fontSize: isPhone ? 15 : 17,
                lineHeight: 1.72,
              }}
            >
              <LocalizedText text={deploymentFeature.hero.description} />
            </p>
          </div>

          <div
            className="deployment-preview-shell"
            style={{
              position: "relative",
              marginTop: isPhone ? 26 : 34,
              padding: isPhone ? "0" : "6px 0 0",
            }}
          >
            {!isMobile ? (
              <div
                className="deployment-preview-floating-dock deployment-preview-floating-badge-wrap deployment-preview-floating-badge-top-right"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: isTablet ? -8 : -10,
                  right: isTablet ? 8 : 14,
                  zIndex: 4,
                }}
              >
                <div className="deployment-preview-floating-badge">
                  <Image
                    src={KUBERNETES_BADGE_SRC}
                    alt=""
                    width={isTablet ? 30 : 34}
                    height={isTablet ? 30 : 34}
                    className="deployment-preview-kubernetes-mark"
                  />
                </div>
              </div>
            ) : null}

            {!isMobile ? (
              <div
                style={{
                  position: "absolute",
                  left: isTablet ? -52 : -74,
                  top: "50%",
                  zIndex: 4,
                  transform: "translateY(-50%)",
                }}
              >
                <DeploymentMascot
                  autoMessageKey="preview"
                  autoShowMessage={previewInView}
                  className="deployment-mini-mascot deployment-preview-mascot"
                  greetingText={deploymentFeature.mascot.preview}
                  variant="preview"
                />
              </div>
            ) : null}

            <div
              className="deployment-preview-board"
              style={{
                position: "relative",
                borderRadius: isPhone ? "var(--radius-xl)" : "var(--radius-2xl)",
                padding: isPhone ? "14px" : isTablet ? "18px" : "22px",
                border: createGlassBorder(isLightTheme ? 0.08 : 0.14),
                background: createGlassSurface({
                  angle: 158,
                  strongOpacity: isLightTheme ? 0.98 : 0.22,
                  surfaceOpacity: isLightTheme ? 0.94 : 0.14,
                  accentOpacity: isLightTheme ? 0.04 : 0.08,
                }),
                boxShadow: createGlassShadow(isLightTheme ? 0.08 : 0.18),
              }}
            >
                <div
                  className="deployment-preview-meta-row"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: isPhone ? 12 : 16,
                }}
              >
                <div
                  className="deployment-preview-meta-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 36,
                    padding: "0 14px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                      : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.16)} 0%, rgb(12 12 12 / 0.72) 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <CheckCircle2 size={14} color="#4ade80" />
                  <LocalizedText text={deploymentFeature.preview.topStatus} />
                </div>

                <div
                  className="deployment-preview-meta-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 36,
                    padding: "0 14px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withBrandOpacity("primary", 0.06)} 100%)`
                      : "rgb(12 12 12 / 0.6)",
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <Globe2 size={13} color={brandColors.primary} />
                  {deploymentFeature.preview.domainValue}
                </div>
              </div>

              <div
                className="deployment-preview-image-frame"
                style={{
                  position: "relative",
                  aspectRatio: "1440 / 967",
                  minHeight: isPhone ? 228 : undefined,
                  borderRadius: isPhone
                    ? "calc(var(--radius-xl) - 4px)"
                    : "calc(var(--radius-2xl) - 6px)",
                  overflow: "hidden",
                  border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.05 : 0.08)}`,
                  background: isLightTheme ? "#f7f1e8" : "#0b0b0b",
                }}
              >
                <Image
                  src={DEPLOYMENT_PAGE_IMAGE_SRC}
                  alt={deploymentFeature.preview.panelTitle}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, (max-width: 1120px) 90vw, 1100px"
                  className="deployment-preview-screenshot"
                  style={{
                    objectFit: "cover",
                    objectPosition: "50% 50%",
                    transform: isPhone
                      ? "scale(1.08)"
                      : isMobile
                        ? "scale(1.05)"
                        : "scale(1.01)",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      isLightTheme
                        ? "linear-gradient(180deg, rgb(255 255 255 / .06) 0%, rgb(255 255 255 / .03) 46%, rgb(248 239 229 / .08) 100%)"
                        : "linear-gradient(180deg, rgb(10 10 10 / .03) 0%, rgb(10 10 10 / .05) 54%, rgb(10 10 10 / .18) 100%)",
                  }}
                />
              </div>
            </div>

            {!isMobile ? (
              <div
                className="deployment-preview-floating-dock deployment-preview-floating-dock-left"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: isTablet ? -10 : 8,
                  bottom: isTablet ? -24 : -28,
                  zIndex: 4,
                }}
              >
                <div className="deployment-preview-floating-dock-icon">
                  <GitLabLogo />
                </div>
                <div className="deployment-preview-floating-dock-icon">
                  <GitHubLogo />
                </div>
              </div>
            ) : null}

            {!isMobile ? (
              <div
                className="deployment-preview-floating-dock deployment-preview-floating-dock-right"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  right: isTablet ? 10 : 28,
                  bottom: isTablet ? -22 : -26,
                  zIndex: 4,
                }}
              >
                <div className="deployment-preview-floating-dock-icon">
                  <Image
                    src={PROMETHEUS_BADGE_SRC}
                    alt=""
                    width={24}
                    height={24}
                  />
                </div>
                <div className="deployment-preview-floating-dock-icon">
                  <Image
                    src={GRAFANA_BADGE_SRC}
                    alt=""
                    width={24}
                    height={24}
                  />
                </div>
              </div>
            ) : null}

            {isMobile ? (
              <div
                style={{
                  marginTop: 16,
                  display: "flex",
                  justifyContent: "center",
                }}
              >
                <DeploymentMascot
                  autoMessageKey="preview"
                  autoShowMessage={previewInView}
                  className="deployment-mini-mascot deployment-preview-mascot"
                  greetingText={deploymentFeature.mascot.preview}
                  variant="preview"
                />
              </div>
            ) : null}
          </div>
        </section>

        <section
          ref={stepsRef}
          className={
            stepsInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-steps"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-steps"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "70ms",
            maxWidth: 1140,
            margin: isPhone ? "44px auto 0" : "62px auto 0",
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 720, margin: "0 auto", textAlign: "center" }}
          >
            <h2
              style={{
                margin: 0,
                color: brandColors.primary,
                ...typography.title,
                fontSize: isPhone ? 30 : 40,
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.steps.titleLineOne} />
            </h2>
            <h3
              style={{
                margin: "4px 0 0",
                color: brandColors.primary,
                ...typography.title,
                fontSize: isPhone ? 28 : 36,
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.steps.titleLineTwo} />
            </h3>
            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 420,
                color: themeColors.textMuted,
                ...typography.body,
              }}
            >
              <LocalizedText text={deploymentFeature.steps.description} />
            </p>
          </div>

          <div
            className="deployment-step-rail"
            style={{
              marginTop: isPhone ? 26 : 34,
              display: "grid",
              gridTemplateColumns: isPhone
                ? "1fr"
                : isMobile
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(4, minmax(0, 1fr))",
              gap: isPhone ? 18 : isMobile ? 16 : 18,
              alignItems: "start",
            }}
          >
            {deploymentFeatureStepMeta.map((item) => {
              const Icon = stepIconMap[item.key];
              const copy = deploymentFeature.steps.items[item.key];

              return (
                <div
                  key={item.key}
                  style={{
                    position: "relative",
                    paddingTop: isPhone ? 18 : 28,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: isPhone ? 22 : "50%",
                      transform: isPhone ? "none" : "translateX(-50%)",
                      zIndex: 2,
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                      background: `linear-gradient(180deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withBrandOpacity("primary", 0.1)} 100%)`,
                      boxShadow: `0 10px 18px ${withBrandOpacity("primary", 0.12)}`,
                      color: item.accent,
                      ...typography.caption,
                      fontWeight: fontWeights.black,
                    }}
                  >
                    {item.stepNumber}
                  </div>

                  <div
                    className="deployment-step-card"
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                      minHeight: isPhone ? 168 : 196,
                      padding: isPhone ? "24px 18px 18px" : "28px 18px 20px",
                      borderRadius: isPhone ? 22 : 24,
                      border: createGlassBorder(isLightTheme ? 0.14 : 0.18),
                      background: createGlassSurface({
                        strongOpacity: isLightTheme ? 0.96 : 0.28,
                        surfaceOpacity: isLightTheme ? 0.9 : 0.18,
                        accentOpacity: 0.08,
                      }),
                      boxShadow: createGlassShadow(isLightTheme ? 0.08 : 0.14),
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 18,
                        display: "grid",
                        placeItems: "center",
                        background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                        border: `1px solid ${item.accent}36`,
                        color: item.accent,
                      }}
                    >
                      <Icon size={24} />
                    </div>

                    <div>
                      <h4
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 18,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h4>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                        }}
                      >
                        <LocalizedText text={copy.desc} />
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          ref={logsRef}
          className={
            logsInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-logs"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-logs"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "80ms",
            maxWidth: 980,
            margin: isPhone ? "48px auto 0" : "68px auto 0",
          }}
          data-guide-side="left"
        >
          <div className="deployment-section-head" style={{ textAlign: "center" }}>
            <h2
              style={{
                margin: 0,
                color: brandColors.primary,
                ...typography.title,
                fontSize: isPhone ? 30 : 38,
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.logs.title} />
            </h2>
            <p
              style={{
                margin: "12px auto 0",
                maxWidth: 400,
                color: themeColors.textMuted,
                ...typography.body,
              }}
            >
              <LocalizedText text={deploymentFeature.logs.description} />
            </p>
          </div>

          <div
            className="deployment-logs-layout"
            style={{
              position: "relative",
              maxWidth: 760,
              margin: isPhone ? "26px auto 0" : "32px auto 0",
              paddingLeft: isMobile ? 0 : 86,
            }}
          >
            <div
              className="deployment-logs-mascot-wrap"
              style={{
                display: "flex",
                justifyContent: isMobile ? "center" : "flex-start",
                position: "relative",
                zIndex: 2,
                marginBottom: isMobile ? 8 : 0,
              }}
            >
              <DeploymentMascot
                autoMessageKey="logs"
                autoShowMessage={logsInView}
                className="deployment-mini-mascot deployment-logs-mascot"
                greetingText={deploymentFeature.mascot.logs}
                variant="logs"
              />
            </div>

            <div
              className="deployment-log-window"
              style={{
                position: "relative",
                zIndex: 1,
                overflow: "hidden",
                borderRadius: isPhone ? 24 : 28,
                border: createGlassBorder(isLightTheme ? 0.16 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.98 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                  accentOpacity: 0.07,
                }),
                boxShadow: createGlassShadow(isLightTheme ? 0.08 : 0.16),
              }}
            >
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  padding: isPhone ? "14px 14px 16px" : "16px 18px 18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    paddingBottom: 12,
                    borderBottom: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {["#ff5f57", "#ffbd2f", "#28c840"].map((color) => (
                      <span
                        key={color}
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: color,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      color: themeColors.textMuted,
                      ...typography.caption,
                      fontWeight: fontWeights.bold,
                    }}
                  >
                    <LocalizedText text={deploymentFeature.logs.windowTitle} />
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 14,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 30,
                    padding: "0 12px",
                    borderRadius: "var(--radius-pill)",
                    background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withThemeOpacity("surface", 0.74)} 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <TerminalSquare size={14} color={brandColors.primary} />
                  <LocalizedText text={deploymentFeature.logs.promptLabel} />
                </div>

                <pre
                  style={{
                    margin: "16px 0 0",
                    padding: isPhone ? "14px 14px 16px" : "16px 16px 18px",
                    borderRadius: "var(--radius-xl)",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.86 : 0.3)} 0%, ${withThemeOpacity("surface", isLightTheme ? 0.94 : 0.2)} 100%)`,
                    overflowX: "auto",
                    color: themeColors.textMuted,
                    fontFamily: "var(--font-geist-mono), monospace",
                    fontSize: isPhone ? 12 : 13,
                    lineHeight: 1.7,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  <code>
                    {deploymentFeatureLogLines.map((line, index) => (
                      <span
                        key={`${line}-${index}`}
                        className="deployment-log-line"
                      >
                        {line}
                        {index < deploymentFeatureLogLines.length - 1 ? "\n" : ""}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>
            </div>
          </div>
        </section>
      </section>

      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
