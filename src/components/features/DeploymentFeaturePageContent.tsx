"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Database,
  FolderGit2,
  Gauge,
  GitBranch,
  Globe2,
  type LucideIcon,
  Package,
  RotateCcw,
  Rocket,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  TerminalSquare,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  GuideMascot,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import {
  deploymentFeatureCapabilityMeta,
  deploymentFeatureEnvironmentMeta,
  deploymentFeatureFlowStageMeta,
  deploymentFeatureLogLines,
  deploymentFeatureStepMeta,
  deploymentFeatureTypeMeta,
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
import type {
  DeploymentFeatureCapabilityKey,
  DeploymentFeatureFlowStageKey,
  DeploymentFeatureStepKey,
  DeploymentFeatureTypeKey,
} from "@/types/deploymentFeature";
import { DeploymentFeaturePageStyles } from "./DeploymentFeaturePageStyles";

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

const stepIconMap: Record<DeploymentFeatureStepKey, LucideIcon> = {
  importRepo: FolderGit2,
  configure: SlidersHorizontal,
  deploy: Rocket,
  monitor: Gauge,
};

const typeIconMap: Record<DeploymentFeatureTypeKey, LucideIcon> = {
  monolith: Package,
  microservices: Boxes,
  databaseSingle: Database,
  databaseCluster: Server,
};

const capabilityIconMap: Record<DeploymentFeatureCapabilityKey, LucideIcon> = {
  oneClick: Rocket,
  gitAutomation: FolderGit2,
  releaseControl: RotateCcw,
  secretConfig: ShieldCheck,
  kubernetes: Server,
  edgeData: Globe2,
};

const flowStageIconMap: Record<DeploymentFeatureFlowStageKey, LucideIcon> = {
  push: GitBranch,
  build: Rocket,
  gitops: Boxes,
  sync: RotateCcw,
  verify: CheckCircle2,
};

const DEPLOYMENT_PAGE_IMAGE_SRC = "/feature/deployment-detail.png";
const KUBERNETES_BADGE_SRC = "/deploy_icon/kubernetes.svg";
const PROMETHEUS_BADGE_SRC = "/deploy_icon/prometheus.svg";
const GRAFANA_BADGE_SRC = "/deploy_icon/grafana.svg";
const GRAFANA_BADGE_DESKTOP_WIDTH = 22;
const GRAFANA_BADGE_DESKTOP_HEIGHT = 24;
const GRAFANA_BADGE_MOBILE_WIDTH = 20;
const GRAFANA_BADGE_MOBILE_HEIGHT = 22;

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
  variant: "preview" | "types" | "logs";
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
          : variant === "types"
            ? {
                transform: "scale(0.94)",
                transformOrigin: "top left",
              }
          : undefined
      }
    />
  );
}

function DeploymentDockIcon({ children }: { children: ReactNode }) {
  return <div className="deployment-preview-floating-dock-icon">{children}</div>;
}

export function DeploymentFeaturePageContent() {
  const { deploymentFeature } = useDeploymentFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const previewRef = useRef<HTMLElement>(null);
  const typesRef = useRef<HTMLElement>(null);
  const capabilitiesRef = useRef<HTMLElement>(null);
  const flowRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const logsRef = useRef<HTMLElement>(null);
  const logStreamRef = useRef<HTMLPreElement>(null);
  const previewInView = useInView(previewRef, 0.12);
  const typesInView = useInView(typesRef, 0.12);
  const capabilitiesInView = useInView(capabilitiesRef, 0.12);
  const flowInView = useInView(flowRef, 0.12);
  const stepsInView = useInView(stepsRef, 0.12);
  const logsInView = useInView(logsRef, 0.12);
  const [visibleLogCount, setVisibleLogCount] = useState(0);
  const isLightTheme = theme === "light";
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth < 1120;
  const isStackedLayout = viewportWidth < 980;
  const isCompactDesktop = viewportWidth < 1320;
  const sectionGapSm = isPhone ? 56 : isMobile ? 68 : isTablet ? 84 : 96;
  const sectionGapMd = isPhone ? 64 : isMobile ? 78 : isTablet ? 98 : 116;
  const sectionGapLg = isPhone ? 72 : isMobile ? 90 : isTablet ? 112 : 132;
  const softGlassShadow = (lightOpacity: number, darkOpacity: number) =>
    createGlassShadow(isLightTheme ? lightOpacity : darkOpacity);

  useEffect(() => {
    if (!logsInView) {
      const resetTimeoutId = window.setTimeout(() => {
        setVisibleLogCount(0);
      }, 0);

      return () => window.clearTimeout(resetTimeoutId);
    }

    const totalLines = deploymentFeatureLogLines.length;
    const delay =
      visibleLogCount === 0 ? 220 : visibleLogCount >= totalLines ? 1600 : 240;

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
  }, [logsInView, visibleLogCount]);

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
                boxShadow: softGlassShadow(0.04, 0.08),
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
                    alt="Kubernetes logo"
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
                  left: isTablet ? -18 : isCompactDesktop ? -36 : -74,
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
                boxShadow: softGlassShadow(0.05, 0.12),
              }}
            >
              <div
                className="deployment-preview-window-bar"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  minHeight: isPhone ? 42 : 48,
                  paddingBottom: isPhone ? 12 : 14,
                  marginBottom: isPhone ? 12 : 16,
                  borderBottom: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flex: "0 0 auto",
                  }}
                >
                  {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
                    <span
                      key={color}
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: color,
                        boxShadow: `0 0 12px ${color}40`,
                      }}
                    />
                  ))}
                </div>

                <div
                  style={{
                    minWidth: 0,
                    flex: "1 1 auto",
                    textAlign: "center",
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <LocalizedText text={deploymentFeature.preview.panelTitle} />
                </div>

                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 30,
                    padding: "0 12px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.92)} 100%)`
                      : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.14)} 0%, rgb(12 12 12 / 0.68) 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    flex: "0 0 auto",
                  }}
                >
                  <span
                    className="deployment-status-dot"
                    aria-hidden="true"
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: "#4ade80",
                      boxShadow: "0 0 0 5px rgb(74 222 128 / 0.18)",
                    }}
                  />
                  <LocalizedText text={deploymentFeature.preview.topStatus} />
                </div>
              </div>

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
                  preload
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
                <DeploymentDockIcon>
                  <GitLabLogo />
                </DeploymentDockIcon>
                <DeploymentDockIcon>
                  <GitHubLogo />
                </DeploymentDockIcon>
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
                <DeploymentDockIcon>
                  <Image
                    src={PROMETHEUS_BADGE_SRC}
                    alt="Prometheus logo"
                    width={24}
                    height={24}
                  />
                </DeploymentDockIcon>
                <DeploymentDockIcon>
                  <Image
                    src={GRAFANA_BADGE_SRC}
                    alt="Grafana logo"
                    width={GRAFANA_BADGE_DESKTOP_WIDTH}
                    height={GRAFANA_BADGE_DESKTOP_HEIGHT}
                  />
                </DeploymentDockIcon>
              </div>
            ) : null}

            {isMobile ? (
              <div style={{ marginTop: 16, display: "grid", gap: 14 }}>
                <div
                  className="deployment-preview-mobile-tools"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <div className="deployment-preview-floating-dock deployment-preview-mobile-dock">
                    <DeploymentDockIcon>
                      <GitLabLogo />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <GitHubLogo />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <Image
                        src={KUBERNETES_BADGE_SRC}
                        alt="Kubernetes logo"
                        width={24}
                        height={24}
                        className="deployment-preview-kubernetes-mark"
                      />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <Image
                        src={PROMETHEUS_BADGE_SRC}
                        alt="Prometheus logo"
                        width={22}
                        height={22}
                      />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <Image
                        src={GRAFANA_BADGE_SRC}
                        alt="Grafana logo"
                        width={GRAFANA_BADGE_MOBILE_WIDTH}
                        height={GRAFANA_BADGE_MOBILE_HEIGHT}
                      />
                    </DeploymentDockIcon>
                  </div>
                </div>

                <div
                  style={{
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
            margin: `${sectionGapSm}px auto 0`,
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 720, margin: "0 auto", textAlign: "center" }}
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
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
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
              <LocalizedText text={deploymentFeature.steps.eyebrow} />
            </div>
            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.steps.titleLineOne} />
            </h2>
            <h3
              style={{
                margin: "4px 0 0",
                ...typography.title,
                fontSize: isPhone ? 28 : isTablet ? 34 : 40,
                lineHeight: isPhone ? 1.08 : 1.04,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <span
                className="deployment-title-accent"
                style={{
                  background: brandGradients.horizontal,
                }}
              >
                <LocalizedText text={deploymentFeature.steps.titleLineTwo} />
              </span>
            </h3>
            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 520,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.72,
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
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(4, minmax(0, 1fr))",
              gap: isPhone ? 18 : isMobile ? 16 : 18,
              alignItems: "stretch",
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
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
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
                      boxShadow: `0 6px 14px ${withBrandOpacity("primary", 0.08)}`,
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
                      flex: 1,
                      minHeight: isPhone ? 176 : 212,
                      padding: isPhone ? "24px 18px 18px" : "28px 18px 20px",
                      borderRadius: isPhone ? 22 : 24,
                      border: createGlassBorder(isLightTheme ? 0.14 : 0.18),
                      background: createGlassSurface({
                        strongOpacity: isLightTheme ? 0.96 : 0.28,
                        surfaceOpacity: isLightTheme ? 0.9 : 0.18,
                        accentOpacity: 0.08,
                      }),
                      boxShadow: softGlassShadow(0.05, 0.1),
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

                    <div
                      style={{
                        display: "grid",
                        gap: 0,
                        flex: 1,
                      }}
                    >
                      <h4
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 18,
                          minHeight: isPhone ? undefined : 52,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h4>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                          lineHeight: 1.68,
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
          ref={typesRef}
          className={
            typesInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-types"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-types"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "72ms",
            maxWidth: 1180,
            margin: `${sectionGapLg}px auto 0`,
          }}
          data-guide-side="left"
        >
          <div
            className="deployment-section-head"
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
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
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
              <LocalizedText text={deploymentFeature.types.eyebrow} />
            </div>

            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.types.title} />
            </h2>

            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 700,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.74,
              }}
            >
              <LocalizedText text={deploymentFeature.types.description} />
            </p>
          </div>

          <div
            className="deployment-types-layout"
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "1fr"
                : isStackedLayout
                  ? "1fr"
                  : isTablet
                  ? "minmax(264px, 314px) minmax(0, 1fr)"
                  : "minmax(300px, 348px) minmax(0, 1fr)",
              gap: isPhone ? 22 : isTablet ? 24 : 40,
              alignItems: "start",
              marginTop: isPhone ? 26 : 34,
            }}
          >
            <div
              className="deployment-types-aside"
              style={{
                position: isStackedLayout ? "relative" : "sticky",
                top: isStackedLayout ? undefined : 116,
                alignSelf: "start",
                display: "block",
              }}
            >
              <div
                className="deployment-types-aside-panel"
                style={{
                  position: "relative",
                  padding: isPhone ? "20px 16px 18px" : "24px 22px 20px",
                  borderRadius: isPhone ? 24 : 30,
                  border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                  background: createGlassSurface({
                    strongOpacity: isLightTheme ? 0.96 : 0.26,
                    surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                    accentOpacity: 0.1,
                  }),
                  boxShadow: softGlassShadow(0.05, 0.1),
                  display: "grid",
                  justifyItems: isMobile ? "center" : "start",
                  gap: 18,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    justifyContent: isMobile ? "center" : "flex-start",
                  }}
                >
                  <DeploymentMascot
                    autoMessageKey="types"
                    autoShowMessage={typesInView}
                    className="deployment-mini-mascot deployment-types-mascot"
                    greetingText={deploymentFeature.mascot.types}
                    variant="types"
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 10,
                    width: "100%",
                  }}
                >
                  {deploymentFeatureTypeMeta.map((item, index) => (
                    <div
                      key={item.key}
                      className="deployment-types-index-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "42px minmax(0, 1fr)",
                        alignItems: "center",
                        gap: 12,
                        minHeight: 56,
                        padding: "10px 12px",
                        borderRadius: 18,
                        border: `1px solid ${item.accent}26`,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                          : `linear-gradient(180deg, rgb(12 12 12 / .54) 0%, ${item.accent}14 100%)`,
                        color: themeColors.text,
                        width: "100%",
                      }}
                    >
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          background: `${item.accent}18`,
                          border: `1px solid ${item.accent}26`,
                          color: item.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.black,
                        }}
                      >
                        0{index + 1}
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gap: 2,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            whiteSpace: "normal",
                            lineHeight: 1.4,
                          }}
                        >
                          <LocalizedText
                            text={deploymentFeature.types.items[item.key].title}
                          />
                        </span>
                        <span
                          style={{
                            color: item.accent,
                            ...typography.caption,
                            fontSize: 11,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            fontWeight: fontWeights.black,
                          }}
                        >
                          <LocalizedText text={deploymentFeature.types.detailLabel} />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div
              className="deployment-types-stack"
              style={{
                display: "grid",
                gap: isPhone ? 16 : 18,
              }}
            >
              {deploymentFeatureTypeMeta.map((item, index) => {
                const Icon = typeIconMap[item.key];
                const copy = deploymentFeature.types.items[item.key];

                return (
                  <article
                    key={item.key}
                    className="deployment-type-card"
                    style={{
                      position: "relative",
                      padding: isPhone
                        ? "22px 18px"
                        : isTablet
                          ? "26px 24px"
                          : "28px 28px",
                      borderRadius: isPhone ? 24 : 30,
                      border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                      background: createGlassSurface({
                        strongOpacity: isLightTheme ? 0.97 : 0.28,
                        surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                        accentOpacity: 0.08,
                      }),
                      boxShadow: softGlassShadow(0.05, 0.1),
                      minHeight: isPhone ? undefined : 404,
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gap: isPhone ? 18 : 20,
                      }}
                    >
                      <div
                        className="deployment-type-card-head"
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 16,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 14,
                            minWidth: 0,
                            flex: "1 1 420px",
                          }}
                        >
                          <div
                            style={{
                              width: isPhone ? 56 : 62,
                              height: isPhone ? 56 : 62,
                              borderRadius: 18,
                              display: "grid",
                              placeItems: "center",
                              background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                              border: `1px solid ${item.accent}36`,
                              color: item.accent,
                              boxShadow: `0 8px 16px ${item.accent}12`,
                              flex: "0 0 auto",
                            }}
                          >
                            <Icon size={30} />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 8,
                                minHeight: 30,
                                padding: "0 12px",
                                borderRadius: "var(--radius-pill)",
                                border: `1px solid ${item.accent}26`,
                                background: `${item.accent}12`,
                                color: item.accent,
                                ...typography.caption,
                                fontWeight: fontWeights.black,
                                marginBottom: 10,
                              }}
                            >
                              0{index + 1}
                            </div>

                            <h3
                              style={{
                                margin: 0,
                                color: themeColors.text,
                                ...typography.title,
                                fontSize: isPhone ? 24 : 30,
                                lineHeight: 1.08,
                                fontWeight: fontWeights.black,
                                textWrap: "balance",
                              }}
                            >
                              <LocalizedText text={copy.title} />
                            </h3>
                          </div>
                        </div>

                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            minHeight: 34,
                            padding: "0 14px",
                            borderRadius: "var(--radius-pill)",
                            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                            background: isLightTheme
                              ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                              : `linear-gradient(180deg, rgb(12 12 12 / .58) 0%, ${item.accent}12 100%)`,
                            color: themeColors.text,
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
                              background: item.accent,
                            }}
                          />
                          <LocalizedText text={deploymentFeature.types.detailLabel} />
                        </span>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          color: themeColors.textMuted,
                          ...typography.body,
                          lineHeight: 1.76,
                          maxWidth: 780,
                        }}
                      >
                        <LocalizedText text={copy.description} />
                      </p>

                      <div
                        className="deployment-type-details-grid"
                        style={{
                          display: "grid",
                          gridTemplateColumns: isPhone ? "1fr" : "repeat(2, minmax(0, 1fr))",
                          gap: 12,
                        }}
                      >
                        {(
                          [
                            ["runtime", copy.details.runtime],
                            ["release", copy.details.release],
                            ["bestFor", copy.details.bestFor],
                            ["operations", copy.details.operations],
                          ] as const
                        ).map(([detailKey, detailValue]) => (
                          <div
                            key={`${item.key}-${detailKey}`}
                            className="deployment-type-detail-card"
                            style={{
                              display: "grid",
                              gap: 8,
                              alignContent: "start",
                              minHeight: isPhone ? 124 : 138,
                              padding: "16px 16px",
                              borderRadius: 20,
                              border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                              background: isLightTheme
                                ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.97)} 0%, ${item.accent}10 100%)`
                                : `linear-gradient(180deg, rgb(12 12 12 / .56) 0%, ${item.accent}12 100%)`,
                            }}
                          >
                            <span
                              style={{
                                color: item.accent,
                                ...typography.caption,
                                fontWeight: fontWeights.black,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                              }}
                            >
                              <LocalizedText
                                text={deploymentFeature.types.labels[detailKey]}
                              />
                            </span>
                            <p
                              style={{
                                margin: 0,
                                color: themeColors.text,
                                ...typography.bodySm,
                                lineHeight: 1.66,
                              }}
                            >
                              <LocalizedText text={detailValue} />
                            </p>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            minHeight: 30,
                            width: "fit-content",
                            padding: "0 12px",
                            borderRadius: "var(--radius-pill)",
                            border: `1px solid ${item.accent}24`,
                            background: `${item.accent}10`,
                            color: themeColors.text,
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
                              background: item.accent,
                            }}
                          />
                          <LocalizedText text={deploymentFeature.types.highlightLabel} />
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gap: 10,
                          }}
                        >
                          {copy.highlights.map((highlight) => (
                            <div
                              key={`${item.key}-${highlight}`}
                              className="deployment-type-highlight"
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 10,
                                minHeight: 48,
                                padding: "13px 14px",
                                borderRadius: 18,
                                border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                                background: isLightTheme
                                  ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                                  : `linear-gradient(180deg, rgb(12 12 12 / .54) 0%, ${item.accent}14 100%)`,
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  width: 10,
                                  height: 10,
                                  marginTop: 4,
                                  borderRadius: "50%",
                                  background: item.accent,
                                  boxShadow: `0 0 0 6px ${item.accent}14`,
                                  flex: "0 0 auto",
                                }}
                              />
                              <span
                                style={{
                                  color: themeColors.text,
                                  ...typography.bodySm,
                                  lineHeight: 1.6,
                                  fontWeight: fontWeights.medium,
                                }}
                              >
                                <LocalizedText text={highlight} />
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          ref={capabilitiesRef}
          className={
            capabilitiesInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-capabilities"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-capabilities"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "78ms",
            maxWidth: 1160,
            margin: `${sectionGapMd}px auto 0`,
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}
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
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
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
              <LocalizedText text={deploymentFeature.capabilities.eyebrow} />
            </div>

            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.capabilities.title} />
            </h2>

            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 680,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.74,
              }}
            >
              <LocalizedText text={deploymentFeature.capabilities.description} />
            </p>
          </div>

          <div
            className="deployment-capabilities-grid"
            style={{
              marginTop: isPhone ? 24 : 32,
              display: "grid",
              gridTemplateColumns: isPhone
                ? "1fr"
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(3, minmax(0, 1fr))",
              gap: isPhone ? 16 : 18,
            }}
          >
            {deploymentFeatureCapabilityMeta.map((item) => {
              const Icon = capabilityIconMap[item.key];
              const copy = deploymentFeature.capabilities.items[item.key];

              return (
                <article
                  key={item.key}
                  className="deployment-capability-card"
                  style={{
                    position: "relative",
                    padding: isPhone ? "18px 16px" : "20px 18px",
                    borderRadius: isPhone ? 24 : 28,
                    border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                    background: createGlassSurface({
                      strongOpacity: isLightTheme ? 0.96 : 0.24,
                      surfaceOpacity: isLightTheme ? 0.9 : 0.16,
                      accentOpacity: 0.08,
                    }),
                    boxShadow: softGlassShadow(0.05, 0.1),
                    overflow: "hidden",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `radial-gradient(circle at 14% 0%, ${item.accent}20 0%, transparent 28%), radial-gradient(circle at 100% 100%, ${item.accent}14 0%, transparent 24%)`,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: 14,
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
                        border: `1px solid ${item.accent}38`,
                        color: item.accent,
                        boxShadow: `0 8px 16px ${item.accent}12`,
                      }}
                    >
                      <Icon size={24} />
                    </div>

                    <div>
                      <h3
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 20,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h3>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                          lineHeight: 1.7,
                        }}
                      >
                        <LocalizedText text={copy.description} />
                      </p>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gap: 10,
                      }}
                    >
                      {copy.points.map((point) => (
                        <div
                          key={`${item.key}-${point}`}
                          className="deployment-capability-point"
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 10,
                            minHeight: 42,
                            padding: "12px 14px",
                            borderRadius: 18,
                            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                            background: isLightTheme
                              ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                              : `linear-gradient(180deg, rgb(12 12 12 / .52) 0%, ${item.accent}14 100%)`,
                          }}
                        >
                          <CheckCircle2
                            size={16}
                            color={item.accent}
                            style={{ flex: "0 0 auto", marginTop: 2 }}
                          />
                          <span
                            style={{
                              color: themeColors.text,
                              ...typography.bodySm,
                              lineHeight: 1.58,
                              fontWeight: fontWeights.medium,
                            }}
                          >
                            <LocalizedText text={point} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          ref={flowRef}
          className={
            flowInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-flow"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-flow"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "80ms",
            maxWidth: 1160,
            margin: `${sectionGapMd}px auto 0`,
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 780, margin: "0 auto", textAlign: "center" }}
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
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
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
              <LocalizedText text={deploymentFeature.flow.eyebrow} />
            </div>

            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.flow.title} />
            </h2>

            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 700,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.74,
              }}
            >
              <LocalizedText text={deploymentFeature.flow.description} />
            </p>
          </div>

          <div
            className="deployment-flow-stage-rail"
            style={{
              marginTop: isPhone ? 24 : 32,
              display: "grid",
              gridTemplateColumns: isPhone
                ? "1fr"
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(5, minmax(0, 1fr))",
              gap: isPhone ? 14 : 16,
            }}
          >
            {deploymentFeatureFlowStageMeta.map((item, index) => {
              const Icon = flowStageIconMap[item.key];
              const copy = deploymentFeature.flow.stages[item.key];

              return (
                <div
                  key={item.key}
                  className="deployment-flow-stage-card"
                  style={{
                    position: "relative",
                    padding: isPhone ? "18px 16px" : "18px 16px 20px",
                    borderRadius: isPhone ? 22 : 24,
                    border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                    background: createGlassSurface({
                      strongOpacity: isLightTheme ? 0.96 : 0.24,
                      surfaceOpacity: isLightTheme ? 0.9 : 0.16,
                      accentOpacity: 0.08,
                    }),
                    boxShadow: softGlassShadow(0.05, 0.09),
                    overflow: "hidden",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `radial-gradient(circle at 14% 0%, ${item.accent}18 0%, transparent 28%)`,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 16,
                          display: "grid",
                          placeItems: "center",
                          background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                          border: `1px solid ${item.accent}36`,
                          color: item.accent,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <span
                        style={{
                          color: item.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.black,
                        }}
                      >
                        {item.stepNumber}
                      </span>
                    </div>

                    <div>
                      <h3
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 18,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h3>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                          lineHeight: 1.68,
                        }}
                      >
                        <LocalizedText text={copy.description} />
                      </p>
                    </div>
                  </div>

                  {!isPhone && index < deploymentFeatureFlowStageMeta.length - 1 ? (
                    <div
                      className="deployment-flow-stage-arrow"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        top: 28,
                        right: -12,
                        zIndex: 2,
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        display: isTablet && index % 2 === 1 ? "none" : "grid",
                        placeItems: "center",
                        background: createGlassSurface({
                          strongOpacity: isLightTheme ? 0.92 : 0.2,
                          surfaceOpacity: isLightTheme ? 0.94 : 0.14,
                          accentOpacity: 0.06,
                        }),
                        border: `1px solid ${withBrandOpacity("primary", 0.12)}`,
                        color: brandColors.primary,
                        boxShadow: softGlassShadow(0.03, 0.08),
                      }}
                    >
                      <ArrowRight size={14} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div
            className="deployment-flow-detail-grid"
            style={{
              marginTop: isPhone ? 18 : 24,
              display: "grid",
              gridTemplateColumns: isMobile
                ? "1fr"
                : isStackedLayout
                  ? "1fr"
                : "minmax(0, 1.04fr) minmax(0, 0.96fr)",
              gap: isPhone ? 16 : 18,
              alignItems: "stretch",
            }}
          >
            <article
              className="deployment-flow-summary-card"
              style={{
                position: "relative",
                padding: isPhone ? "20px 18px" : "22px 22px",
                borderRadius: isPhone ? 24 : 28,
                border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.96 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.05, 0.1),
                overflow: "hidden",
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `radial-gradient(circle at 8% 0%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 28%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.14)} 0%, transparent 26%)`,
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gap: 16,
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 36,
                    padding: "0 14px",
                    width: "fit-content",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                      : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.16)} 0%, rgb(12 12 12 / 0.68) 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <GitBranch size={14} color={brandColors.primary} />
                  <LocalizedText text={deploymentFeature.flow.gitopsCardTitle} />
                </div>

                <p
                  style={{
                    margin: 0,
                    color: themeColors.textMuted,
                    ...typography.body,
                    lineHeight: 1.76,
                  }}
                >
                  <LocalizedText
                    text={deploymentFeature.flow.gitopsCardDescription}
                  />
                </p>

                <div
                  style={{
                    display: "grid",
                    gap: 10,
                  }}
                >
                  {deploymentFeature.flow.gitopsHighlights.map((highlight) => (
                    <div
                      key={highlight}
                      className="deployment-flow-highlight"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        minHeight: 44,
                        padding: "12px 14px",
                        borderRadius: 18,
                        border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withBrandOpacity("primary", 0.08)} 100%)`
                          : `linear-gradient(180deg, rgb(12 12 12 / .52) 0%, ${withBrandOpacity("primary", 0.14)} 100%)`,
                      }}
                    >
                      <CheckCircle2
                        size={16}
                        color={brandColors.primary}
                        style={{ flex: "0 0 auto" }}
                      />
                      <span
                        style={{
                          color: themeColors.text,
                          ...typography.bodySm,
                          fontWeight: fontWeights.medium,
                        }}
                      >
                        <LocalizedText text={highlight} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article
              className="deployment-flow-environment-card"
              style={{
                position: "relative",
                padding: isPhone ? "20px 18px" : "22px 22px",
                borderRadius: isPhone ? 24 : 28,
                border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.96 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.05, 0.1),
                overflow: "hidden",
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `radial-gradient(circle at 100% 0%, ${withBrandOpacity("secondary", 0.16)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 28%)`,
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gap: 16,
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: 0,
                      color: themeColors.text,
                      ...typography.title,
                      fontSize: isPhone ? 24 : 28,
                      lineHeight: 1.08,
                      fontWeight: fontWeights.black,
                    }}
                  >
                    <LocalizedText text={deploymentFeature.flow.environmentTitle} />
                  </h3>
                  <p
                    style={{
                      margin: "12px 0 0",
                      color: themeColors.textMuted,
                      ...typography.bodySm,
                      lineHeight: 1.72,
                    }}
                  >
                    <LocalizedText
                      text={deploymentFeature.flow.environmentDescription}
                    />
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 12,
                  }}
                >
                  {deploymentFeatureEnvironmentMeta.map((item) => {
                    const copy = deploymentFeature.flow.environments[item.key];

                    return (
                      <div
                        key={item.key}
                        className="deployment-environment-row"
                        style={{
                          display: "grid",
                          gridTemplateColumns: isPhone
                            ? "1fr"
                            : "minmax(86px, 100px) minmax(0, 1fr)",
                          gap: 12,
                          padding: "14px 14px",
                          borderRadius: 18,
                          border: `1px solid ${item.accent}22`,
                          background: isLightTheme
                            ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                            : `linear-gradient(180deg, rgb(12 12 12 / .54) 0%, ${item.accent}12 100%)`,
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 10,
                            width: "fit-content",
                            minHeight: 34,
                            padding: "0 12px",
                            borderRadius: "var(--radius-pill)",
                            background: `${item.accent}18`,
                            border: `1px solid ${item.accent}2c`,
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.black,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: item.accent,
                            }}
                          />
                          <LocalizedText text={copy.title} />
                        </div>
                        <p
                          style={{
                            margin: 0,
                            color: themeColors.textMuted,
                            ...typography.bodySm,
                            lineHeight: 1.66,
                          }}
                        >
                          <LocalizedText text={copy.description} />
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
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
            margin: `${sectionGapMd}px auto 0`,
          }}
          data-guide-side="left"
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 720, margin: "0 auto", textAlign: "center" }}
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
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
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
              <LocalizedText text={deploymentFeature.logs.eyebrow} />
            </div>
            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.logs.title} />
            </h2>
            <p
              style={{
                margin: "12px auto 0",
                maxWidth: 520,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.72,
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
              paddingLeft: isMobile ? 0 : isStackedLayout ? 88 : 122,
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
                boxShadow: softGlassShadow(0.05, 0.12),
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
                  ref={logStreamRef}
                  style={{
                    margin: "16px 0 0",
                    padding: isPhone ? "14px 14px 16px" : "16px 16px 18px",
                    borderRadius: "var(--radius-xl)",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.86 : 0.3)} 0%, ${withThemeOpacity("surface", isLightTheme ? 0.94 : 0.2)} 100%)`,
                    height: isPhone ? 236 : 288,
                    overflowY: "auto",
                    overflowX: "auto",
                    color: themeColors.textMuted,
                    fontFamily: "var(--font-geist-mono), monospace",
                    fontSize: isPhone ? 12 : 13,
                    lineHeight: 1.7,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  <code>
                    {deploymentFeatureLogLines
                      .slice(0, visibleLogCount)
                      .map((line, index, visibleLines) => (
                      <span
                        key={`${line}-${index}`}
                        className={
                          index === visibleLines.length - 1
                            ? "deployment-log-line deployment-log-line-latest"
                            : "deployment-log-line"
                        }
                      >
                        {line}
                        {index === visibleLines.length - 1 ? (
                          <span
                            className="deployment-log-cursor"
                            aria-hidden="true"
                          >
                            ▍
                          </span>
                        ) : null}
                        {index < visibleLines.length - 1 ? "\n" : ""}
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
