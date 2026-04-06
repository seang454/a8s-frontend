"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import {
  Archive,
  ArrowRight,
  BellRing,
  Boxes,
  CheckCircle2,
  Globe,
  LockKeyhole,
  RotateCcw,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Tags,
  Package,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode, useRef } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { Footer, Navbar } from "@/components/layout";
import {
  artifactFeatureBenefitMeta,
  artifactFeatureDeployCardMeta,
  artifactFeatureIntegrationsPanelMeta,
  artifactFeatureRegistryTargets,
  artifactFeatureScanReportRows,
  artifactFeatureScanSeverityMeta,
} from "@/data/artifactFeatureData";
import { useArtifactFeatureI18n } from "@/hooks/useArtifactFeatureI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type {
  ArtifactFeatureBenefitKey,
  ArtifactFeatureDeployCardKey,
  ArtifactFeatureIntegrationsPanelKey,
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

const ARTIFACT_HERO_IMAGE_SRC = "/artifact-feature/productivity.svg";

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

const deployCardIconMap: Record<ArtifactFeatureDeployCardKey, LucideIcon> = {
  deploy: Package,
  rollback: RotateCcw,
  external: Globe,
};

const integrationPanelIconMap: Record<ArtifactFeatureIntegrationsPanelKey, LucideIcon> = {
  registry: Archive,
  metadata: Tags,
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
  title,
  generatedAt,
  isPhone,
}: {
  title: string;
  generatedAt: string;
  isPhone: boolean;
}) {
  return (
    <div className="artifact-scan-report-stage artifact-stage-rise" style={{ ["--artifact-item-delay" as string]: "210ms" }}>
      <div
        className="artifact-scan-window"
        style={{
          borderRadius: 26,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          className="artifact-scan-window-head"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: isPhone ? "14px 16px" : "16px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <WindowDots />
            <span
              className="artifact-scan-window-title"
              style={{
                ...typography.body,
                fontSize: isPhone ? 11.5 : 12.5,
                fontWeight: fontWeights.semibold,
              }}
            >
              <LocalizedText text={title} />
            </span>
          </div>
          <span
            className="artifact-scan-window-time"
            style={{
              ...typography.caption,
              fontSize: 10.5,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            <LocalizedText text={generatedAt} />
          </span>
        </div>

        <div className="artifact-scan-summary-grid">
          {artifactFeatureScanSeverityMeta.map((item) => (
            <div key={item.label} className="artifact-scan-summary-cell">
              <div
                style={{
                  color: item.accent,
                  ...typography.display,
                  fontSize: isPhone ? 20 : 24,
                  lineHeight: 1,
                  fontWeight: fontWeights.bold,
                }}
              >
                {item.count}
              </div>
              <div className="artifact-scan-summary-label">{item.label}</div>
            </div>
          ))}
        </div>

        <div className="artifact-scan-report-list">
          {artifactFeatureScanReportRows.map((row) => (
            <div key={row.cve} className="artifact-scan-report-row">
              <div className="artifact-scan-report-cve">{row.cve}</div>
              <div className="artifact-scan-report-package">{row.packageName}</div>
              <div
                className="artifact-scan-report-severity"
                style={{
                  color: row.accent,
                  background: `${row.accent}22`,
                  border: `1px solid ${row.accent}30`,
                }}
              >
                {row.severity}
              </div>
              <div className="artifact-scan-report-score">{row.score}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="artifact-scan-dock artifact-stage-fade" style={{ ["--artifact-item-delay" as string]: "300ms" }}>
        <span className="artifact-scan-dock-icon artifact-scan-dock-icon-harbor">
          <Image
            src="/how_it_work/gohabor.png"
            alt="Harbor"
            width={40}
            height={40}
            className="artifact-scan-dock-image artifact-scan-dock-image-harbor"
          />
        </span>
        <span className="artifact-scan-dock-icon artifact-scan-dock-icon-trivy">
          <Image
            src="/how_it_work/trivy.png"
            alt="Trivy"
            width={40}
            height={40}
            className="artifact-scan-dock-image artifact-scan-dock-image-trivy"
          />
        </span>
        <span className="artifact-scan-dock-icon artifact-scan-dock-icon-sonarqube">
          <Image
            src="/how_it_work/sonarqube"
            alt="SonarQube"
            width={40}
            height={40}
            className="artifact-scan-dock-image artifact-scan-dock-image-sonarqube"
            unoptimized
          />
        </span>
      </div>
    </div>
  );
}

function ArtifactSectionHeader({
  title,
  description,
  isPhone,
  maxWidth = 760,
  descriptionMaxWidth = 700,
  delay = "90ms",
}: {
  title: ReactNode;
  description: string;
  isPhone: boolean;
  maxWidth?: number;
  descriptionMaxWidth?: number;
  delay?: string;
}) {
  return (
    <div
      className="artifact-section-header artifact-stage-rise"
      style={{
        ["--artifact-item-delay" as string]: delay,
        maxWidth,
        margin: "0 auto 38px",
      }}
    >
      <span className="artifact-section-header-mark" />
      <h2
        className="artifact-section-header-title"
        style={{
          fontSize: isPhone ? 30 : 40,
        }}
      >
        {title}
      </h2>
      <p
        className="artifact-section-header-description"
        style={{
          maxWidth: descriptionMaxWidth,
        }}
      >
        <LocalizedText text={description} />
      </p>
    </div>
  );
}

export function ArtifactFeaturePageContent() {
  const { artifactFeature } = useArtifactFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 640;
  const isMobile = viewportWidth < 960;
  const isHeroStacked = viewportWidth < 1100;
  const isDarkTheme = theme === "dark";
  const heroRef = useRef<HTMLDivElement>(null);
  const registryRef = useRef<HTMLDivElement>(null);
  const scansRef = useRef<HTMLDivElement>(null);
  const versioningRef = useRef<HTMLDivElement>(null);
  const deploymentRef = useRef<HTMLDivElement>(null);
  const integrationsRef = useRef<HTMLDivElement>(null);
  const rbacRef = useRef<HTMLDivElement>(null);
  const heroInView = useInView(heroRef, 0.18);
  const registryInView = useInView(registryRef, 0.18);
  const scansInView = useInView(scansRef, 0.18);
  const versioningInView = useInView(versioningRef, 0.18);
  const deploymentInView = useInView(deploymentRef, 0.18);
  const integrationsInView = useInView(integrationsRef, 0.18);
  const rbacInView = useInView(rbacRef, 0.18);
  const actionCards = artifactFeatureDeployCardMeta.filter((item) => item.key !== "external");
  const externalRegistryCard = artifactFeature.deployment.cards.external;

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
              className="artifact-hero-copy artifact-stage-rise"
              style={{
                ["--artifact-item-delay" as string]: "90ms",
                textAlign: isHeroStacked ? "center" : "left",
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
                  margin: isHeroStacked ? "18px auto 0" : "18px 0 0",
                  maxWidth: isHeroStacked ? 620 : 560,
                  color: themeColors.textMuted,
                  ...typography.bodyLg,
                  fontSize: isPhone ? 15 : 16,
                  lineHeight: 1.66,
                }}
              >
                <LocalizedText text={artifactFeature.hero.description} />
              </p>

              <div
                className="artifact-hero-actions artifact-stage-fade"
                style={{
                  ["--artifact-item-delay" as string]: "170ms",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: isHeroStacked ? "center" : "flex-start",
                  gap: 12,
                  marginTop: 24,
                }}
              >
                <button
                  type="button"
                  className="artifact-hero-button artifact-hero-button-primary"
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
                  className="artifact-hero-button artifact-hero-button-secondary"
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
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.registry.title} />}
          description={artifactFeature.registry.description}
          isPhone={isPhone}
          maxWidth={720}
          descriptionMaxWidth={660}
        />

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
                  ["--artifact-card-accent" as string]: item.accent,
                  borderRadius: 26,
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
        <ArtifactSectionHeader
          title={
            <>
              <span style={{ display: "block" }}>
                <LocalizedText text={artifactFeature.scans.titleLineOne} />
              </span>
              <span style={{ display: "block" }}>
                <LocalizedText text={artifactFeature.scans.titleLineTwo} />
              </span>
            </>
          }
          description={artifactFeature.scans.subtitle}
          isPhone={isPhone}
          maxWidth={660}
          descriptionMaxWidth={620}
        />

        <div className="artifact-scan-shell">
          <div
            className="artifact-scan-copy artifact-stage-rise"
            style={{
              ["--artifact-item-delay" as string]: "150ms",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <p
              style={{
                margin: 0,
                maxWidth: isPhone ? "100%" : 520,
                color: themeColors.textMuted,
                ...typography.bodyLg,
                fontSize: isPhone ? 15.5 : 16,
                lineHeight: 1.64,
              }}
            >
              <LocalizedText text={artifactFeature.scans.description} />
            </p>
            <div
              className="artifact-scan-points"
              style={{
                display: "grid",
                gap: 10,
                marginTop: 24,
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
                      color: brandColors.primary,
                      ...typography.display,
                      fontSize: 16,
                      lineHeight: 1,
                      fontWeight: fontWeights.bold,
                      marginTop: 5,
                      flexShrink: 0,
                    }}
                  >
                    ✓
                  </span>
                  <p
                    style={{
                      margin: 0,
                      color: themeColors.textMuted,
                      ...typography.bodyLg,
                      fontSize: isPhone ? 15 : 16,
                      lineHeight: 1.58,
                    }}
                  >
                    <LocalizedText text={point} />
                  </p>
                </div>
              ))}
            </div>
          </div>

          <ArtifactScanWindow
            generatedAt={artifactFeature.scans.generatedAt}
            isPhone={isPhone}
            title={artifactFeature.scans.windowTitle}
          />
        </div>
      </section>

      <section
        ref={versioningRef}
        className={versioningInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
        style={{
          ["--artifact-reveal-delay" as string]: "78ms",
          width: sectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
          position: "relative",
        }}
      >
          <ArtifactSectionHeader
            title={<LocalizedText text={artifactFeature.versioning.title} />}
            description={artifactFeature.versioning.description}
            isPhone={isPhone}
            maxWidth={760}
            descriptionMaxWidth={700}
          />

          <div className="artifact-version-shell">
            <article
              className="artifact-version-browser artifact-stage-rise"
              style={{
                ["--artifact-item-delay" as string]: "140ms",
              }}
            >
              <div className="artifact-version-browser-head">
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <WindowDots />
                  <span className="artifact-version-browser-title">
                    <LocalizedText text={artifactFeature.versioning.browserTitle} />
                  </span>
                </div>
                <span className="artifact-version-browser-subtitle">
                  <LocalizedText text={artifactFeature.versioning.browserSubtitle} />
                </span>
              </div>
              <div className="artifact-version-browser-table">
                {artifactFeature.versioning.rows.map((row) => (
                  <div key={`${row.tag}-${row.digest}`} className="artifact-version-row">
                    <div className="artifact-version-row-main">
                      <div className="artifact-version-tag">{row.tag}</div>
                      <div className="artifact-version-digest">{row.digest}</div>
                    </div>
                    <div className="artifact-version-time">{row.time}</div>
                    <div className="artifact-version-size">{row.size}</div>
                    <div className="artifact-version-status">{row.status}</div>
                  </div>
                ))}
              </div>
            </article>

            <article
              className="artifact-version-side artifact-stage-rise"
              style={{
                ["--artifact-item-delay" as string]: "200ms",
              }}
            >
              <div className="artifact-version-side-icon">
                <Archive size={22} strokeWidth={2.05} />
              </div>
              <h3 className="artifact-version-side-title">
                <LocalizedText text={artifactFeature.versioning.bodyTitle} />
              </h3>
              <p className="artifact-version-side-description">
                <LocalizedText text={artifactFeature.versioning.bodyDescription} />
              </p>
              <div className="artifact-version-points">
                {artifactFeature.versioning.points.map((point) => (
                  <div key={point} className="artifact-version-point">
                    <CheckCircle2 size={16} strokeWidth={2.2} color={brandColors.primary} />
                    <p>
                      <LocalizedText text={point} />
                    </p>
                  </div>
                ))}
              </div>
            </article>
          </div>
      </section>

        <section
          ref={deploymentRef}
          className={deploymentInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
          style={{
            ["--artifact-reveal-delay" as string]: "80ms",
            width: sectionMaxWidth,
            margin: "0 auto",
            paddingTop: sectionSeparation,
            paddingBottom: sectionSpacing,
            position: "relative",
          }}
        >
          <ArtifactSectionHeader
            title={<LocalizedText text={artifactFeature.deployment.title} />}
            description={artifactFeature.deployment.description}
            isPhone={isPhone}
            maxWidth={760}
            descriptionMaxWidth={720}
          />

          <div
            className="artifact-control-board artifact-stage-rise"
            style={{
              ["--artifact-item-delay" as string]: "130ms",
            }}
          >
            <div
              className="artifact-control-flow artifact-stage-fade"
              style={{
                ["--artifact-item-delay" as string]: "170ms",
              }}
            >
              {artifactFeature.deployment.flowSteps.map((step, index) => (
                <div key={step} className="artifact-control-step">
                  <span className="artifact-control-step-node">{index + 1}</span>
                  <span className="artifact-control-step-label">
                    <LocalizedText text={step} />
                  </span>
                </div>
              ))}
            </div>

            <div className="artifact-control-layout">
              <div className="artifact-control-stack">
                {actionCards.map((item, index) => {
                  const copy = artifactFeature.deployment.cards[item.key];
                  const Icon = deployCardIconMap[item.key];
                  const referenceRow =
                    item.key === "deploy"
                      ? artifactFeature.versioning.rows[0]
                      : artifactFeature.versioning.rows[1] ?? artifactFeature.versioning.rows[0];

                  return (
                    <article
                      key={item.key}
                      className="artifact-deploy-card artifact-control-action-card artifact-stage-rise"
                      style={{
                        ["--artifact-item-delay" as string]: `${200 + index * 50}ms`,
                        ["--artifact-card-accent" as string]: item.accent,
                      }}
                      data-artifact-deploy-card={item.key}
                    >
                      <div className="artifact-deploy-icon">
                        <Icon size={22} strokeWidth={2.05} />
                      </div>
                      <h3 className="artifact-deploy-title">
                        <LocalizedText text={copy.title} />
                      </h3>
                      <p className="artifact-deploy-description">
                        <LocalizedText text={copy.description} />
                      </p>
                      <div className="artifact-control-card-secondary">
                        <span className="artifact-control-card-detail">{referenceRow.digest}</span>
                        <span className="artifact-control-card-detail">
                          {item.key === "deploy"
                            ? artifactFeature.versioning.browserSubtitle
                            : referenceRow.time}
                        </span>
                      </div>
                      <div className="artifact-control-card-meta">
                        <span className="artifact-control-card-meta-label">
                          {item.key === "deploy" ? "Selected tag" : "Safe restore point"}
                        </span>
                        <strong className="artifact-control-card-meta-value">{referenceRow.tag}</strong>
                      </div>
                    </article>
                  );
                })}
              </div>

              <article
                className="artifact-control-version-panel artifact-stage-rise"
                style={{
                  ["--artifact-item-delay" as string]: "230ms",
                }}
              >
                <div className="artifact-control-panel-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <WindowDots />
                    <span className="artifact-control-panel-title">
                      <LocalizedText text={artifactFeature.versioning.browserTitle} />
                    </span>
                  </div>
                  <span className="artifact-control-panel-subtitle">
                    <LocalizedText text={artifactFeature.versioning.browserSubtitle} />
                  </span>
                </div>

                <div className="artifact-control-panel-chips">
                  <span className="artifact-control-chip">Private registry</span>
                  <span className="artifact-control-chip">
                    {artifactFeature.versioning.rows.length} versions retained
                  </span>
                  <span className="artifact-control-chip">Deploy-ready history</span>
                </div>

                <div className="artifact-control-version-list">
                  {artifactFeature.versioning.rows.map((row) => {
                    const normalizedStatus = row.status.toLowerCase();
                    const statusStyle =
                      normalizedStatus === "ready"
                        ? {
                            color: "#f59e0b",
                            background: "rgba(245,158,11,0.16)",
                            borderColor: "rgba(245,158,11,0.26)",
                          }
                        : normalizedStatus === "rollback"
                          ? {
                              color: "#fb7185",
                              background: "rgba(251,113,133,0.16)",
                              borderColor: "rgba(251,113,133,0.26)",
                            }
                          : {
                              color: "#93c5fd",
                              background: "rgba(147,197,253,0.14)",
                              borderColor: "rgba(147,197,253,0.22)",
                            };

                    return (
                      <div key={`${row.tag}-${row.digest}`} className="artifact-control-version-row">
                        <div className="artifact-control-version-main">
                          <div className="artifact-control-version-tag">{row.tag}</div>
                          <div className="artifact-control-version-digest">{row.digest}</div>
                        </div>
                        <div className="artifact-control-version-time">{row.time}</div>
                        <div className="artifact-control-version-size">{row.size}</div>
                        <div
                          className="artifact-control-version-status"
                          style={statusStyle}
                        >
                          {row.status}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>

              <article
                className="artifact-control-registry-panel artifact-stage-rise"
                style={{
                  ["--artifact-item-delay" as string]: "260ms",
                }}
              >
                <div className="artifact-control-registry-head">
                  <div className="artifact-control-registry-icon">
                    <Globe size={22} strokeWidth={2.05} />
                  </div>
                  <div>
                    <h3 className="artifact-control-registry-title">
                      <LocalizedText text={externalRegistryCard.title} />
                    </h3>
                    <p className="artifact-control-registry-description">
                      <LocalizedText text={externalRegistryCard.description} />
                    </p>
                  </div>
                </div>

                <div className="artifact-control-credentials">
                  <div className="artifact-control-credential-row">
                    <span>{artifactFeature.integrations.credentials.registryUrlLabel}</span>
                    <strong>{artifactFeature.integrations.credentials.registryUrlValue}</strong>
                  </div>
                  <div className="artifact-control-credential-row">
                    <span>{artifactFeature.integrations.credentials.usernameLabel}</span>
                    <strong>{artifactFeature.integrations.credentials.usernameValue}</strong>
                  </div>
                  <div className="artifact-control-credential-row">
                    <span>{artifactFeature.integrations.credentials.tokenLabel}</span>
                    <strong>{artifactFeature.integrations.credentials.tokenValue}</strong>
                  </div>
                </div>

                <div className="artifact-control-target-list">
                  {artifactFeatureRegistryTargets.map((target) => (
                    <div key={target.label} className="artifact-control-target-row">
                      <div className="artifact-control-target-main">
                        <div className="artifact-control-target-name">{target.label}</div>
                        <div className="artifact-control-target-location">{target.location}</div>
                      </div>
                      <span
                        className="artifact-control-target-status"
                        style={{
                          color: target.accent,
                          background: `${target.accent}18`,
                          borderColor: `${target.accent}26`,
                        }}
                      >
                        {target.status}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <div
              className="artifact-control-dock artifact-stage-fade"
              style={{
                ["--artifact-item-delay" as string]: "320ms",
              }}
            >
              <span className="artifact-control-dock-tile">
                <Image
                  src="/how_it_work/gohabor.png"
                  alt="Harbor"
                  width={34}
                  height={34}
                  className="artifact-control-dock-image artifact-control-dock-image-harbor"
                />
              </span>
              <span className="artifact-control-dock-tile">
                <Image
                  src="/how_it_work/trivy.png"
                  alt="Trivy"
                  width={34}
                  height={34}
                  className="artifact-control-dock-image artifact-control-dock-image-trivy"
                />
              </span>
              <span className="artifact-control-dock-tile artifact-control-dock-icon-tile" title="Helm">
                <Boxes size={20} strokeWidth={2.05} />
              </span>
              <span className="artifact-control-dock-tile artifact-control-dock-icon-tile" title="Registry sync">
                <RefreshCw size={18} strokeWidth={2.1} />
              </span>
            </div>
          </div>
        </section>

        <section
          ref={integrationsRef}
          className={integrationsInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"}
          style={{
            ["--artifact-reveal-delay" as string]: "84ms",
            width: sectionMaxWidth,
            margin: "0 auto",
            paddingTop: sectionSeparation,
            paddingBottom: sectionSpacing,
            position: "relative",
          }}
        >
          <ArtifactSectionHeader
            title={<LocalizedText text={artifactFeature.integrations.title} />}
            description={artifactFeature.integrations.description}
            isPhone={isPhone}
            maxWidth={780}
            descriptionMaxWidth={740}
          />

          <div className="artifact-integrations-grid">
            {artifactFeatureIntegrationsPanelMeta.map((item, index) => {
              const copy = artifactFeature.integrations.panels[item.key];
              const Icon = integrationPanelIconMap[item.key];

              return (
                <article
                  key={item.key}
                  className="artifact-integrations-panel artifact-stage-rise"
                  style={{
                    ["--artifact-item-delay" as string]: `${140 + index * 70}ms`,
                    ["--artifact-card-accent" as string]: item.accent,
                  }}
                  data-artifact-integrations-panel={item.key}
                >
                  <div className="artifact-integrations-panel-icon">
                    <Icon size={22} strokeWidth={2.05} />
                  </div>
                  <h3 className="artifact-integrations-panel-title">
                    <LocalizedText text={copy.title} />
                  </h3>
                  <p className="artifact-integrations-panel-description">
                    <LocalizedText text={copy.description} />
                  </p>
                  <div className="artifact-integrations-points">
                    {copy.points.map((point) => (
                      <div key={point} className="artifact-integrations-point">
                        <CheckCircle2 size={16} strokeWidth={2.2} color={item.accent} />
                        <p>
                          <LocalizedText text={point} />
                        </p>
                      </div>
                    ))}
                  </div>

                  {item.key === "registry" ? (
                    <div className="artifact-integrations-credentials">
                      <div className="artifact-credential-row">
                        <span>{artifactFeature.integrations.credentials.registryUrlLabel}</span>
                        <strong>{artifactFeature.integrations.credentials.registryUrlValue}</strong>
                      </div>
                      <div className="artifact-credential-row">
                        <span>{artifactFeature.integrations.credentials.usernameLabel}</span>
                        <strong>{artifactFeature.integrations.credentials.usernameValue}</strong>
                      </div>
                      <div className="artifact-credential-row">
                        <span>{artifactFeature.integrations.credentials.tokenLabel}</span>
                        <strong>{artifactFeature.integrations.credentials.tokenValue}</strong>
                      </div>
                    </div>
                  ) : (
                    <div className="artifact-metadata-list">
                      {artifactFeature.integrations.metadataRows.map((row) => (
                        <div key={row.label} className="artifact-metadata-row">
                          <span>{row.label}</span>
                          <strong>{row.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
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
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.rbac.title} />}
          description={artifactFeature.rbac.description}
          isPhone={isPhone}
          maxWidth={720}
          descriptionMaxWidth={660}
        />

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
                  ["--artifact-card-accent" as string]: accent,
                  borderRadius: 28,
                  padding: isPhone ? "22px 20px" : "26px 24px",
                }}
                data-artifact-rbac-panel={key}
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
                  {(["user", "admin"] as const).map((role) => (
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
                        minWidth: isPhone ? 150 : 220,
                        color: themeColors.text,
                        ...typography.body,
                        fontSize: 14.5,
                        fontWeight: fontWeights.medium,
                      }}
                    >
                      <LocalizedText text={row.action} />
                    </td>
                    {(["user", "admin"] as const).map((role) => {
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
