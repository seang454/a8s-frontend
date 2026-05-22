"use client";

import Image from "next/image";
import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  createGlassSurface,
  withBrandOpacity,
} from "@/styles/colors";
import {
  borderRadius,
  getFeatureCardRadius,
  getFeaturePanelRadius,
} from "@/styles/border";
import {
  featureHeroTypography,
  getFeatureHeroBadgeTypography,
  getFeatureHeroDescriptionTypography,
  getFeatureHeroTitleFontSize,
  getFeatureHeroTitleLineHeight,
} from "@/styles/typography";
import { getPublicAssetUrl } from "@/lib/assets";
import {
  GitHubLogo,
  GitLabLogo,
  KubernetesLogo,
  PrometheusLogo,
  GrafanaLogo,
  DeploymentMascot,
  DeploymentDockIcon,
} from "./DeploymentShared";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";
import type {
  DeploymentFeaturePageCopy,
  SectionRef,
  SoftGlassShadow,
} from "@/components/features/FeatureComponentTypes";

const DEPLOYMENT_PAGE_IMAGE_LIGHT = "/feature/deployment-detail-light.png";
const DEPLOYMENT_PAGE_IMAGE_DARK = "/feature/deployment-detail-dark.png";

export interface DeploymentPreviewProps {
  deploymentFeature: DeploymentFeaturePageCopy;
  previewInView: boolean;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isCompactDesktop: boolean;
  previewShellInset: number;
  previewKubernetesTop: number;
  previewKubernetesRight: number;
  previewLeftDockLeft: number;
  previewRightDockRight: number;
  previewBottomDockBottom: number;
  softGlassShadow: SoftGlassShadow;
  previewRef: SectionRef;
}

function HeroTitle({
  deploymentFeature,
  viewportWidth,
  isLightTheme,
  isPhone,
  softGlassShadow,
}: {
  deploymentFeature: DeploymentFeaturePageCopy;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  softGlassShadow: SoftGlassShadow;
}) {
  return (
    <div className="deployment-section-head deployment-feature-hero-head max-w-190 mx-auto text-center">
      <div
        className="inline-flex items-center gap-2 min-h-8.5 text-primary type-caption weight-bold"
        style={{
          padding: "0 14px",
          borderRadius: borderRadius.pill,
          border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
          background: createGlassSurface({
            strongOpacity: isLightTheme ? 0.9 : 0.24,
            surfaceOpacity: isLightTheme ? 0.94 : 0.14,
            accentOpacity: 0.08,
          }),
          boxShadow: softGlassShadow(0.04, 0.08),
          ...getFeatureHeroBadgeTypography(viewportWidth),
        }}
      >
        <span
          className="w-2 h-2 rounded-full"
          aria-hidden="true"
          style={{
            background: brandColors.primary,
            boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
          }}
        />
        <LocalizedText text={deploymentFeature.preview.topTag} />
      </div>

      <h1
        className="text-content type-display"
        style={{
          fontFamily: featureHeroTypography.title.fontFamily,
          fontWeight: featureHeroTypography.title.fontWeight,
          margin: isPhone ? "18px 0 0" : "22px 0 0",
          fontSize: getFeatureHeroTitleFontSize(viewportWidth),
          lineHeight: getFeatureHeroTitleLineHeight(viewportWidth),
          letterSpacing: isPhone ? "-1.8px" : "-2.8px",
        }}
      >
        <span className="feature-hero-title-line">
          <LocalizedText text={deploymentFeature.hero.titleLineOne} />
        </span>
        <span className="feature-hero-title-line">
          <LocalizedText text={deploymentFeature.hero.titleLineTwo} />
        </span>
        <span
          className="feature-hero-title-line deployment-title-accent bg-brand-gradient"
          style={{
            marginInline: "auto",
          }}
        >
          <LocalizedText text={deploymentFeature.hero.titleAccent} />
        </span>
      </h1>

      <p
        className="max-w-155 text-muted type-body"
        style={{
          margin: isPhone ? "16px auto 0" : "18px auto 0",
          ...getFeatureHeroDescriptionTypography(viewportWidth),
        }}
      >
        <LocalizedText text={deploymentFeature.hero.description} />
      </p>
    </div>
  );
}

function PreviewBoard({
  deploymentFeature,
  isPhone,
  isMobile,
  isTablet,
  isCompactDesktop,
  viewportWidth,
  previewInView,
  previewShellInset,
  previewKubernetesTop,
  previewKubernetesRight,
  previewLeftDockLeft,
  previewRightDockRight,
  previewBottomDockBottom,
  currentImage,
}: {
  deploymentFeature: DeploymentFeaturePageCopy;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isCompactDesktop: boolean;
  viewportWidth: number;
  previewInView: boolean;
  previewShellInset: number;
  previewKubernetesTop: number;
  previewKubernetesRight: number;
  previewLeftDockLeft: number;
  previewRightDockRight: number;
  previewBottomDockBottom: number;
  currentImage: string;
}) {
  return (
    <div
      className="deployment-preview-shell relative"
      style={{
        marginTop: isMobile ? 34 : 42,
        padding: isPhone
          ? "0"
          : isCompactDesktop
            ? `6px ${previewShellInset}px 0`
            : "6px 0 0",
        width: "100%",
        height: "100%",
      }}
    >
      {!isMobile ? (
        <div
          className="deployment-preview-floating-dock deployment-preview-floating-badge-wrap deployment-preview-floating-badge-top-right absolute z-4"
          aria-hidden="true"
          style={{
            top: previewKubernetesTop,
            right: previewKubernetesRight,
            left: "auto",
            insetInlineStart: "auto",
            insetInlineEnd: previewKubernetesRight,
          }}
        >
          <div className="deployment-preview-floating-badge">
            <span className="deployment-preview-kubernetes-mark">
              <KubernetesLogo size={isTablet ? 30 : 34} />
            </span>
          </div>
        </div>
      ) : null}

      <div
        className="deployment-preview-board deployment-preview-image-only relative w-full h-full"
        style={{
          borderRadius: getFeaturePanelRadius(viewportWidth),
          padding: 0,
        }}
      >
        <div
          className="deployment-preview-image-frame relative aspect-1440/967 overflow-hidden"
          style={{
            minHeight: isPhone ? 228 : undefined,
            borderRadius: getFeatureCardRadius(viewportWidth),
          }}
        >
          <Image
            src={getPublicAssetUrl(currentImage)}
            alt={deploymentFeature.preview.panelTitle}
            fill
            priority
            sizes="(max-width: 640px) calc(100vw - 28px), (max-width: 768px) calc(100vw - 40px), (max-width: 1120px) calc(100vw - 72px), 1080px"
            className="deployment-preview-screenshot object-cover"
            style={{
              objectPosition: "50% 50%",
              transform: isPhone
                ? "scale(1.08)"
                : isMobile
                  ? "scale(1.05)"
                  : "scale(1.01)",
            }}
          />

          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgb(10 10 10 / .04) 0%, rgb(10 10 10 / .07) 54%, rgb(10 10 10 / .2) 100%)",
            }}
          />

        </div>
      </div>

      {!isMobile ? (
        <div className="deployment-preview-mascot-overlay absolute z-5">
          <DeploymentMascot
            autoMessageKey="preview"
            autoShowMessage={previewInView}
            className="deployment-mini-mascot deployment-preview-mascot"
            greetingText={deploymentFeature.mascot.preview}
            variant="preview"
          />
        </div>
      ) : null}

      {!isMobile ? (
        <div
          className="deployment-preview-floating-dock deployment-preview-floating-dock-left absolute z-4"
          aria-hidden="true"
          style={{
            left: previewLeftDockLeft,
            bottom: previewBottomDockBottom,
            right: "auto",
            insetInlineStart: previewLeftDockLeft,
            insetInlineEnd: "auto",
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
          className="deployment-preview-floating-dock deployment-preview-floating-dock-right absolute z-4"
          aria-hidden="true"
          style={{
            right: previewRightDockRight,
            bottom: previewBottomDockBottom,
            left: "auto",
            insetInlineStart: "auto",
            insetInlineEnd: previewRightDockRight,
          }}
        >
          <DeploymentDockIcon>
            <PrometheusLogo size={24} />
          </DeploymentDockIcon>
          <DeploymentDockIcon>
            <GrafanaLogo width={22} height={24} />
          </DeploymentDockIcon>
        </div>
      ) : null}

      {isMobile ? (
        <div className="mt-4 grid gap-3.5">
          <div className="deployment-preview-mobile-tools flex flex-wrap items-center justify-center gap-2.5">
            <div className="deployment-preview-floating-dock deployment-preview-mobile-dock">
              <DeploymentDockIcon>
                <GitLabLogo />
              </DeploymentDockIcon>
              <DeploymentDockIcon>
                <GitHubLogo />
              </DeploymentDockIcon>
              <DeploymentDockIcon>
                <span className="deployment-preview-kubernetes-mark">
                  <KubernetesLogo size={24} />
                </span>
              </DeploymentDockIcon>
              <DeploymentDockIcon>
                <PrometheusLogo size={22} />
              </DeploymentDockIcon>
              <DeploymentDockIcon>
                <GrafanaLogo width={20} height={22} />
              </DeploymentDockIcon>
            </div>
          </div>

          <div className="flex justify-center">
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
  );
}

export function DeploymentPreview({
  deploymentFeature,
  previewInView,
  viewportWidth,
  isLightTheme,
  isPhone,
  isMobile,
  isTablet,
  isCompactDesktop,
  previewShellInset,
  previewKubernetesTop,
  previewKubernetesRight,
  previewLeftDockLeft,
  previewRightDockRight,
  previewBottomDockBottom,
  softGlassShadow,
  previewRef,
}: DeploymentPreviewProps) {
  const currentImage = isLightTheme ? DEPLOYMENT_PAGE_IMAGE_DARK : DEPLOYMENT_PAGE_IMAGE_LIGHT;

  const sharedBoardProps = {
    deploymentFeature,
    isPhone,
    isMobile,
    isTablet,
    isCompactDesktop,
    isLightTheme,
    viewportWidth,
    previewInView,
    softGlassShadow,
    previewShellInset,
    previewKubernetesTop,
    previewKubernetesRight,
    previewLeftDockLeft,
    previewRightDockRight,
    previewBottomDockBottom,
    currentImage,
  };

  // Mobile: original stacked layout (no scroll animation, saves performance)
  if (isMobile) {
    return (
      <section
        ref={previewRef}
        className={`${
          previewInView
            ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-preview"
            : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-preview"
        } max-w-290 mx-auto relative`}
        style={{
          ["--deployment-reveal-delay" as string]: "70ms",
        }}
        data-guide-side="left"
      >
        <HeroTitle
          deploymentFeature={deploymentFeature}
          viewportWidth={viewportWidth}
          isLightTheme={isLightTheme}
          isPhone={isPhone}
          softGlassShadow={softGlassShadow}
        />
        <div style={{ marginTop: isPhone ? 26 : 34 }}>
          <PreviewBoard {...sharedBoardProps} />
        </div>
      </section>
    );
  }

  // Desktop: ContainerScroll animation wraps title + preview board
  return (
    <section
      ref={previewRef}
      className={`${
        previewInView
          ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-preview"
          : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-preview"
      } max-w-290 mx-auto relative`}
      style={{
        ["--deployment-reveal-delay" as string]: "70ms",
      }}
      data-guide-side="left"
    >
      <ContainerScroll
        titleComponent={
          <HeroTitle
            deploymentFeature={deploymentFeature}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            softGlassShadow={softGlassShadow}
          />
        }
      >
        <PreviewBoard {...sharedBoardProps} />
      </ContainerScroll>
    </section>
  );
}
