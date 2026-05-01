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
  borderRadius,
  getFeatureCardRadius,
  getFeatureIconRadius,
  getFeaturePanelRadius,
} from "@/styles/border";
import { brandColors, withBrandOpacity } from "@/styles/colors";
import {
  featureHeroTypography,
  getFeatureHeroDescriptionTypography,
  getFeatureHeroTitleFontSize,
  getFeatureHeroTitleLetterSpacing,
  getFeatureHeroTitleLineHeight,
  getFeatureHeroTitleMinHeight,
  getResponsiveCardTitleTypography,
  getSectionSubtitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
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
const ARTIFACT_HERO_IMAGE_SRC = "/artifact-feature/productivity.svg";
const HARBOR_LOGO_SRC = "/how_it_work/gohabor.png";
const TRIVY_LOGO_SRC = "/how_it_work/trivy.png";
const SONARQUBE_LOGO_SRC = "/how_it_work/sonarqube.png";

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

const integrationPanelIconMap: Record<
  ArtifactFeatureIntegrationsPanelKey,
  LucideIcon
> = {
  registry: Archive,
  metadata: Tags,
};

function WindowDots() {
  return (
    <div className="inline-flex gap-1.5 items-center" aria-hidden="true">
      {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
        <span
          className="w-2 h-2 rounded-full inline-block"
          key={color}
          style={{
            background: color,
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
  viewportWidth,
}: {
  title: string;
  generatedAt: string;
  isPhone: boolean;
  viewportWidth: number;
}) {
  return (
    <div
      className="artifact-scan-report-stage artifact-stage-rise"
      style={{ ["--artifact-item-delay" as string]: "210ms" }}
    >
      <div
        className="artifact-scan-window rounded-6.5 flex flex-col overflow-hidden"
        style={{
          borderRadius: getFeaturePanelRadius(viewportWidth),
        }}
      >
        <div
          className="artifact-scan-window-head flex items-center justify-between gap-3"
          style={{
            padding: isPhone ? "14px 16px" : "16px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div className="flex items-center gap-3">
            <WindowDots />
            <span
              className="artifact-scan-window-title type-body weight-semibold"
              style={{
                fontSize: isPhone ? 11.5 : 12.5,
              }}
            >
              <LocalizedText text={title} />
            </span>
          </div>
          <span
            className="artifact-scan-window-time type-caption uppercase"
            style={{
              fontSize: 10.5,
              letterSpacing: "0.06em",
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
                className="type-display weight-bold"
                style={{
                  color: item.accent,
                  fontSize: isPhone ? 20 : 24,
                  lineHeight: 1,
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
              <div className="artifact-scan-report-package">
                {row.packageName}
              </div>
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

      <div
        className="artifact-scan-dock artifact-stage-fade"
        style={{ ["--artifact-item-delay" as string]: "300ms" }}
      >
        <span className="artifact-scan-dock-icon artifact-scan-dock-icon-harbor">
          <Image
            src={HARBOR_LOGO_SRC}
            alt="Harbor"
            width={40}
            height={40}
            className="artifact-scan-dock-image artifact-scan-dock-image-harbor"
          />
        </span>
        <span className="artifact-scan-dock-icon artifact-scan-dock-icon-trivy">
          <Image
            src={TRIVY_LOGO_SRC}
            alt="Trivy"
            width={40}
            height={40}
            className="artifact-scan-dock-image artifact-scan-dock-image-trivy"
          />
        </span>
        <span className="artifact-scan-dock-icon artifact-scan-dock-icon-sonarqube">
          <Image
            src={SONARQUBE_LOGO_SRC}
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
  viewportWidth,
  maxWidth = 760,
  descriptionMaxWidth = 700,
  delay = "90ms",
}: {
  title: ReactNode;
  description: string;
  viewportWidth: number;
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
          ...getSectionTitleTypography(viewportWidth),
        }}
      >
        {title}
      </h2>
      <p
        className="artifact-section-header-description"
        style={{
          ...getSectionSubtitleTypography(viewportWidth),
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
  const actionCards = artifactFeatureDeployCardMeta.filter(
    (item) => item.key !== "external",
  );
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
  const gridColor = isDarkTheme
    ? "rgba(255,255,255,0.05)"
    : "rgba(255,106,34,0.05)";

  return (
    <main
      className="artifact-feature-shell min-h-screen text-content relative overflow-hidden"
      style={{
        background: pageBackground,
      }}
    >
      <ArtifactFeaturePageStyles />
      <CursorGlow />
      <Particles />

      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
          backgroundSize: isPhone ? "46px 46px" : "58px 58px",
          opacity: isDarkTheme ? 0.62 : 0.54,
        }}
      />

      <div
        className="absolute top-20 rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          right: "-10%",
          width: isPhone ? 220 : 380,
          height: isPhone ? 220 : 380,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.16)} 0%, transparent 72%)`,
          filter: "blur(18px)",
        }}
      />

      <section
        className="relative"
        style={{
          paddingTop: isPhone ? 110 : 136,
          paddingBottom: sectionSpacing,
        }}
      >
        <div
          ref={heroRef}
          className={`${heroInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative z-1`}
          style={{
            ["--artifact-reveal-delay" as string]: "40ms",
            width: sectionMaxWidth,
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
                className="m-0 text-content weight-black"
                style={{
                  fontFamily: featureHeroTypography.title.fontFamily,
                  fontWeight: featureHeroTypography.title.fontWeight,
                  fontSize: getFeatureHeroTitleFontSize(viewportWidth),
                  minHeight: getFeatureHeroTitleMinHeight(viewportWidth),
                  lineHeight: getFeatureHeroTitleLineHeight(viewportWidth),
                  letterSpacing:
                    getFeatureHeroTitleLetterSpacing(viewportWidth),
                  textWrap: "balance",
                }}
              >
                <span className="feature-hero-title-line">
                  <LocalizedText text={artifactFeature.hero.titleLineOne} />
                </span>
                <span className="feature-hero-title-line">
                  <LocalizedText text={artifactFeature.hero.titleLineTwo} />
                </span>
                <span className="feature-hero-title-line artifact-hero-accent bg-brand-gradient">
                  <LocalizedText text={artifactFeature.hero.titleAccent} />
                </span>
              </h1>

              <p
                className="text-muted type-body-lg"
                style={{
                  margin: isHeroStacked ? "18px auto 0" : "18px 0 0",
                  maxWidth: isHeroStacked ? 620 : 560,
                  ...getFeatureHeroDescriptionTypography(viewportWidth),
                }}
              >
                <LocalizedText text={artifactFeature.hero.description} />
              </p>

              <div
                className="artifact-hero-actions artifact-stage-fade flex flex-wrap gap-3 mt-6"
                style={{
                  ["--artifact-item-delay" as string]: "170ms",
                  justifyContent: isHeroStacked ? "center" : "flex-start",
                }}
              >
                <button
                  type="button"
                  className="artifact-hero-button artifact-hero-button-primary min-h-11 rounded-full bg-brand-gradient type-body weight-bold inline-flex items-center gap-2 cursor-pointer"
                  style={{
                    padding: "0 18px",
                    borderRadius: borderRadius.pill,
                    border: "none",
                    color: "#ffffff",
                    fontSize: 14,
                    boxShadow: "0 12px 24px rgba(255,106,34,0.16)",
                  }}
                >
                  <LocalizedText text={artifactFeature.hero.primaryCta} />
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="artifact-hero-button artifact-hero-button-secondary min-h-11 rounded-full text-content type-body weight-semibold cursor-pointer"
                  style={{
                    padding: "0 18px",
                    borderRadius: borderRadius.pill,
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isDarkTheme
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(255,252,248,0.9)",
                    fontSize: 14,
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
              <span className="artifact-hero-logo-ring" aria-hidden="true">
                <span className="artifact-hero-logo-node artifact-hero-logo-node-harbor">
                  <Image
                    src={HARBOR_LOGO_SRC}
                    alt=""
                    width={44}
                    height={44}
                    className="artifact-hero-logo-image artifact-hero-logo-image-harbor"
                  />
                </span>
                <span className="artifact-hero-logo-node artifact-hero-logo-node-trivy">
                  <Image
                    src={TRIVY_LOGO_SRC}
                    alt=""
                    width={44}
                    height={42}
                    className="artifact-hero-logo-image artifact-hero-logo-image-trivy"
                  />
                </span>
                <span className="artifact-hero-logo-node artifact-hero-logo-node-sonarqube">
                  <Image
                    src={SONARQUBE_LOGO_SRC}
                    alt=""
                    width={44}
                    height={44}
                    className="artifact-hero-logo-image artifact-hero-logo-image-sonarqube"
                    unoptimized
                  />
                </span>
              </span>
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
        className={`${registryInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative`}
        style={{
          ["--artifact-reveal-delay" as string]: "66ms",
          width: sectionMaxWidth,
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.registry.title} />}
          description={artifactFeature.registry.description}
          viewportWidth={viewportWidth}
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
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  padding: isPhone ? "22px 20px" : "24px 22px",
                }}
              >
                <div
                  className="w-12.5 h-12.5 inline-flex items-center justify-center mb-4.5"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                    border: `1px solid ${item.accent}34`,
                    background: `${item.accent}14`,
                    color: item.accent,
                  }}
                >
                  <Icon size={22} strokeWidth={2.05} />
                </div>
                <h3
                  className="m-0 text-content type-card-title"
                  style={{
                    ...getResponsiveCardTitleTypography(viewportWidth, {
                      fontSize: {
                        desktop: 21,
                      },
                      lineHeight: {
                        default: 1.14,
                      },
                      letterSpacing: "-0.04em",
                    }),
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  className="text-muted type-card-description"
                  style={{
                    margin: "12px 0 0",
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
        className={`${scansInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative`}
        style={{
          ["--artifact-reveal-delay" as string]: "74ms",
          width: sectionMaxWidth,
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <ArtifactSectionHeader
          title={
            <>
              <span className="block">
                <LocalizedText text={artifactFeature.scans.titleLineOne} />
              </span>
              <span className="block">
                <LocalizedText text={artifactFeature.scans.titleLineTwo} />
              </span>
            </>
          }
          description={artifactFeature.scans.subtitle}
          viewportWidth={viewportWidth}
          maxWidth={660}
          descriptionMaxWidth={620}
        />

        <div className="artifact-scan-shell">
          <div
            className="artifact-scan-copy artifact-stage-rise flex flex-col justify-center"
            style={{
              ["--artifact-item-delay" as string]: "150ms",
            }}
          >
            <p
              className="m-0 text-muted type-body-lg"
              style={{
                maxWidth: isPhone ? "100%" : 520,
                fontSize: isPhone ? 15.5 : 16,
                lineHeight: 1.64,
              }}
            >
              <LocalizedText text={artifactFeature.scans.description} />
            </p>
            <div className="artifact-scan-points grid gap-2.5 mt-6">
              {artifactFeature.scans.points.map((point) => (
                <div className="flex items-start gap-3" key={point}>
                  <span
                    className="text-primary type-display weight-bold mt-1.25"
                    style={{
                      fontSize: 16,
                      lineHeight: 1,
                      flexShrink: 0,
                    }}
                  >
                    ✓
                  </span>
                  <p
                    className="m-0 text-muted type-body-lg"
                    style={{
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
            viewportWidth={viewportWidth}
          />
        </div>
      </section>

      <section
        ref={versioningRef}
        className={`${versioningInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative`}
        style={{
          ["--artifact-reveal-delay" as string]: "78ms",
          width: sectionMaxWidth,
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.versioning.title} />}
          description={artifactFeature.versioning.description}
          viewportWidth={viewportWidth}
          maxWidth={760}
          descriptionMaxWidth={700}
        />

        <div className="artifact-version-shell">
          <article
            className="artifact-version-browser artifact-stage-rise"
            style={{
              ["--artifact-item-delay" as string]: "140ms",
              borderRadius: getFeaturePanelRadius(viewportWidth),
            }}
          >
            <div className="artifact-version-browser-head">
              <div className="flex items-center gap-3">
                <WindowDots />
                <span className="artifact-version-browser-title">
                  <LocalizedText
                    text={artifactFeature.versioning.browserTitle}
                  />
                </span>
              </div>
              <span className="artifact-version-browser-subtitle">
                <LocalizedText
                  text={artifactFeature.versioning.browserSubtitle}
                />
              </span>
            </div>
            <div className="artifact-version-browser-table">
              {artifactFeature.versioning.rows.map((row) => (
                <div
                  key={`${row.tag}-${row.digest}`}
                  className="artifact-version-row"
                >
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
              borderRadius: getFeatureCardRadius(viewportWidth),
            }}
          >
            <div
              className="artifact-version-side-icon"
              style={{
                borderRadius: getFeatureIconRadius(viewportWidth),
              }}
            >
              <Archive size={22} strokeWidth={2.05} />
            </div>
            <h3 className="artifact-version-side-title">
              <LocalizedText text={artifactFeature.versioning.bodyTitle} />
            </h3>
            <p className="artifact-version-side-description">
              <LocalizedText
                text={artifactFeature.versioning.bodyDescription}
              />
            </p>
            <div className="artifact-version-points">
              {artifactFeature.versioning.points.map((point) => (
                <div key={point} className="artifact-version-point">
                  <CheckCircle2
                    size={16}
                    strokeWidth={2.2}
                    color={brandColors.primary}
                  />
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
        className={`${deploymentInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative`}
        style={{
          ["--artifact-reveal-delay" as string]: "80ms",
          width: sectionMaxWidth,
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.deployment.title} />}
          description={artifactFeature.deployment.description}
          viewportWidth={viewportWidth}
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
                    : (artifactFeature.versioning.rows[1] ??
                      artifactFeature.versioning.rows[0]);

                return (
                  <article
                    key={item.key}
                    className="artifact-deploy-card artifact-control-action-card artifact-stage-rise"
                    style={{
                      ["--artifact-item-delay" as string]: `${200 + index * 50}ms`,
                      ["--artifact-card-accent" as string]: item.accent,
                      borderRadius: getFeatureCardRadius(viewportWidth),
                    }}
                    data-artifact-deploy-card={item.key}
                  >
                    <div
                      className="artifact-deploy-icon"
                      style={{
                        borderRadius: getFeatureIconRadius(viewportWidth),
                      }}
                    >
                      <Icon size={22} strokeWidth={2.05} />
                    </div>
                    <h3 className="artifact-deploy-title">
                      <LocalizedText text={copy.title} />
                    </h3>
                    <p className="artifact-deploy-description">
                      <LocalizedText text={copy.description} />
                    </p>
                    <div className="artifact-control-card-secondary">
                      <span className="artifact-control-card-detail">
                        {referenceRow.digest}
                      </span>
                      <span className="artifact-control-card-detail">
                        {item.key === "deploy"
                          ? artifactFeature.versioning.browserSubtitle
                          : referenceRow.time}
                      </span>
                    </div>
                    <div className="artifact-control-card-meta">
                      <span className="artifact-control-card-meta-label">
                        {item.key === "deploy"
                          ? "Selected tag"
                          : "Safe restore point"}
                      </span>
                      <strong className="artifact-control-card-meta-value">
                        {referenceRow.tag}
                      </strong>
                    </div>
                  </article>
                );
              })}
            </div>

            <article
              className="artifact-control-version-panel artifact-stage-rise"
              style={{
                ["--artifact-item-delay" as string]: "230ms",
                borderRadius: getFeaturePanelRadius(viewportWidth),
              }}
            >
              <div className="artifact-control-panel-head">
                <div className="flex items-center gap-3">
                  <WindowDots />
                  <span className="artifact-control-panel-title">
                    <LocalizedText
                      text={artifactFeature.versioning.browserTitle}
                    />
                  </span>
                </div>
                <span className="artifact-control-panel-subtitle">
                  <LocalizedText
                    text={artifactFeature.versioning.browserSubtitle}
                  />
                </span>
              </div>

              <div className="artifact-control-panel-chips">
                <span className="artifact-control-chip">Private registry</span>
                <span className="artifact-control-chip">
                  {artifactFeature.versioning.rows.length} versions retained
                </span>
                <span className="artifact-control-chip">
                  Deploy-ready history
                </span>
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
                    <div
                      key={`${row.tag}-${row.digest}`}
                      className="artifact-control-version-row"
                    >
                      <div className="artifact-control-version-main">
                        <div className="artifact-control-version-tag">
                          {row.tag}
                        </div>
                        <div className="artifact-control-version-digest">
                          {row.digest}
                        </div>
                      </div>
                      <div className="artifact-control-version-time">
                        {row.time}
                      </div>
                      <div className="artifact-control-version-size">
                        {row.size}
                      </div>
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
                borderRadius: getFeaturePanelRadius(viewportWidth),
              }}
            >
              <div className="artifact-control-registry-head">
                <div
                  className="artifact-control-registry-icon"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                  }}
                >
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
                  <span>
                    {artifactFeature.integrations.credentials.registryUrlLabel}
                  </span>
                  <strong>
                    {artifactFeature.integrations.credentials.registryUrlValue}
                  </strong>
                </div>
                <div className="artifact-control-credential-row">
                  <span>
                    {artifactFeature.integrations.credentials.usernameLabel}
                  </span>
                  <strong>
                    {artifactFeature.integrations.credentials.usernameValue}
                  </strong>
                </div>
                <div className="artifact-control-credential-row">
                  <span>
                    {artifactFeature.integrations.credentials.tokenLabel}
                  </span>
                  <strong>
                    {artifactFeature.integrations.credentials.tokenValue}
                  </strong>
                </div>
              </div>

              <div className="artifact-control-target-list">
                {artifactFeatureRegistryTargets.map((target) => (
                  <div
                    key={target.label}
                    className="artifact-control-target-row"
                  >
                    <div className="artifact-control-target-main">
                      <div className="artifact-control-target-name">
                        {target.label}
                      </div>
                      <div className="artifact-control-target-location">
                        {target.location}
                      </div>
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
                src={HARBOR_LOGO_SRC}
                alt="Harbor"
                width={34}
                height={34}
                className="artifact-control-dock-image artifact-control-dock-image-harbor"
              />
            </span>
            <span className="artifact-control-dock-tile">
              <Image
                src={TRIVY_LOGO_SRC}
                alt="Trivy"
                width={34}
                height={34}
                className="artifact-control-dock-image artifact-control-dock-image-trivy"
              />
            </span>
            <span
              className="artifact-control-dock-tile artifact-control-dock-icon-tile"
              title="Helm"
            >
              <Boxes size={20} strokeWidth={2.05} />
            </span>
            <span
              className="artifact-control-dock-tile artifact-control-dock-icon-tile"
              title="Registry sync"
            >
              <RefreshCw size={18} strokeWidth={2.1} />
            </span>
          </div>
        </div>
      </section>

      <section
        ref={integrationsRef}
        className={`${integrationsInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative`}
        style={{
          ["--artifact-reveal-delay" as string]: "84ms",
          width: sectionMaxWidth,
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.integrations.title} />}
          description={artifactFeature.integrations.description}
          viewportWidth={viewportWidth}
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
                  borderRadius: getFeatureCardRadius(viewportWidth),
                }}
                data-artifact-integrations-panel={item.key}
              >
                <div
                  className="artifact-integrations-panel-icon"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                  }}
                >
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
                      <CheckCircle2
                        size={16}
                        strokeWidth={2.2}
                        color={item.accent}
                      />
                      <p>
                        <LocalizedText text={point} />
                      </p>
                    </div>
                  ))}
                </div>

                {item.key === "registry" ? (
                  <div className="artifact-integrations-credentials">
                    <div className="artifact-credential-row">
                      <span>
                        {
                          artifactFeature.integrations.credentials
                            .registryUrlLabel
                        }
                      </span>
                      <strong>
                        {
                          artifactFeature.integrations.credentials
                            .registryUrlValue
                        }
                      </strong>
                    </div>
                    <div className="artifact-credential-row">
                      <span>
                        {artifactFeature.integrations.credentials.usernameLabel}
                      </span>
                      <strong>
                        {artifactFeature.integrations.credentials.usernameValue}
                      </strong>
                    </div>
                    <div className="artifact-credential-row">
                      <span>
                        {artifactFeature.integrations.credentials.tokenLabel}
                      </span>
                      <strong>
                        {artifactFeature.integrations.credentials.tokenValue}
                      </strong>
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
        className={`${rbacInView ? "artifact-feature-reveal is-visible" : "artifact-feature-reveal"} mx-auto relative`}
        style={{
          ["--artifact-reveal-delay" as string]: "82ms",
          width: sectionMaxWidth,
          paddingTop: sectionSeparation,
          paddingBottom: isPhone ? 108 : 136,
        }}
      >
        <ArtifactSectionHeader
          title={<LocalizedText text={artifactFeature.rbac.title} />}
          description={artifactFeature.rbac.description}
          viewportWidth={viewportWidth}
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
                className="artifact-rbac-panel artifact-stage-rise rounded-7"
                style={{
                  ["--artifact-item-delay" as string]: `${140 + index * 60}ms`,
                  ["--artifact-card-accent" as string]: accent,
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  padding: isPhone ? "22px 20px" : "26px 24px",
                }}
                data-artifact-rbac-panel={key}
              >
                <div
                  className="w-13 h-13 rounded-4.5 inline-flex items-center justify-center mb-4.5"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                    border: `1px solid ${accent}34`,
                    background: `${accent}14`,
                    color: accent,
                  }}
                >
                  <Icon size={22} strokeWidth={2.05} />
                </div>
                <h3
                  className="m-0 text-content type-card-title"
                  style={{
                    ...getResponsiveCardTitleTypography(viewportWidth, {
                      fontSize: {
                        desktop: 22,
                      },
                      lineHeight: {
                        default: 1.14,
                      },
                      letterSpacing: "-0.04em",
                    }),
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  className="text-muted type-card-description"
                  style={{
                    margin: "12px 0 0",
                    lineHeight: 1.64,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>
                <div className="grid gap-2.5 mt-4.5">
                  {copy.points.map((point) => (
                    <div className="flex items-start gap-2.5" key={point}>
                      <CheckCircle2
                        className="mt-0.75"
                        size={16}
                        strokeWidth={2.2}
                        color={accent}
                        style={{
                          flexShrink: 0,
                        }}
                      />
                      <p
                        className="m-0 text-muted type-body"
                        style={{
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
          className="artifact-rbac-table artifact-stage-rise rounded-7"
          style={{
            ["--artifact-item-delay" as string]: "240ms",
            borderRadius: getFeaturePanelRadius(viewportWidth),
            padding: isPhone ? "20px 16px" : "22px 20px",
          }}
        >
          <div className="mb-3.5">
            <h3
              className="m-0 text-content type-card-title"
              style={{
                ...getResponsiveCardTitleTypography(viewportWidth, {
                  fontSize: {
                    desktop: 21,
                  },
                  lineHeight: {
                    default: 1.14,
                  },
                  letterSpacing: "-0.04em",
                }),
              }}
            >
              <LocalizedText text={artifactFeature.rbac.matrix.title} />
            </h3>
            <p
              className="text-muted type-card-description"
              style={{
                margin: "10px 0 0",
                lineHeight: 1.6,
              }}
            >
              <LocalizedText text={artifactFeature.rbac.matrix.description} />
            </p>
          </div>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th
                    className="text-muted type-caption weight-bold uppercase"
                    style={{
                      fontSize: 11.5,
                      letterSpacing: "0.08em",
                    }}
                  >
                    <LocalizedText
                      text={artifactFeature.rbac.matrix.actionHeader}
                    />
                  </th>
                  {(["user", "admin"] as const).map((role) => (
                    <th
                      className="text-muted type-caption weight-bold uppercase"
                      key={role}
                      style={{
                        fontSize: 11.5,
                        letterSpacing: "0.08em",
                      }}
                    >
                      <LocalizedText
                        text={artifactFeature.rbac.matrix.roleHeaders[role]}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {artifactFeature.rbac.matrix.rows.map((row) => (
                  <tr key={row.action}>
                    <td
                      className="text-content type-body weight-medium"
                      style={{
                        minWidth: isPhone ? 150 : 220,
                        fontSize: 14.5,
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
                          className="type-body weight-semibold"
                          key={`${row.action}-${role}`}
                          style={{
                            color: accent,
                            fontSize: 14,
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

    </main>
  );
}
