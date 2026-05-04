"use client";

import dynamic from "next/dynamic";
import {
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
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
  borderRadius,
} from "@/styles/border";
import {
  createGlassShadow,
  createGlassSurface,
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import {
  getSectionSubtitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
import type {
  DeploymentFeatureCapabilityKey,
  DeploymentFeatureFlowStageKey,
  DeploymentFeatureStepKey,
  DeploymentFeatureTypeKey,
} from "@/types/deploymentFeature";

// Dynamic Section Imports
const DeploymentPreview = dynamic(() => import("./deployment/DeploymentPreview").then(mod => mod.DeploymentPreview), { ssr: true });
const DeploymentSteps = dynamic(() => import("./deployment/DeploymentSteps").then(mod => mod.DeploymentSteps), { ssr: true });
const DeploymentTypes = dynamic(() => import("./deployment/DeploymentTypes").then(mod => mod.DeploymentTypes), { ssr: true });
const DeploymentCapabilities = dynamic(() => import("./deployment/DeploymentCapabilities").then(mod => mod.DeploymentCapabilities), { ssr: true });
const DeploymentFlow = dynamic(() => import("./deployment/DeploymentFlow").then(mod => mod.DeploymentFlow), { ssr: true });
const DeploymentLogs = dynamic(() => import("./deployment/DeploymentLogs").then(mod => mod.DeploymentLogs), { ssr: true });

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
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
  
  const previewShellInset = isMobile ? 0 : isCompactDesktop ? 18 : 0;
  const previewKubernetesTop = isTablet ? -8 : isCompactDesktop ? -12 : -18;
  const previewKubernetesRight = isTablet ? 4 : isCompactDesktop ? 2 : -18;
  const previewLeftDockLeft = isTablet ? 6 : isCompactDesktop ? 2 : -16;
  const previewRightDockRight = isTablet ? 8 : isCompactDesktop ? 6 : -18;
  const previewBottomDockBottom = isTablet ? -18 : isCompactDesktop ? -26 : -36;
  
  const sectionGapSm = isPhone ? 56 : isMobile ? 68 : isTablet ? 84 : 96;
  const sectionGapMd = isPhone ? 64 : isMobile ? 78 : isTablet ? 98 : 116;
  const sectionGapLg = isPhone ? 72 : isMobile ? 90 : isTablet ? 112 : 132;
  
  const sectionTitleTypography = getSectionTitleTypography(viewportWidth);
  const sectionSubtitleTypography = getSectionSubtitleTypography(viewportWidth);
  
  const softGlassShadow = (lightOpacity: number, darkOpacity: number) =>
    createGlassShadow(isLightTheme ? lightOpacity : darkOpacity);
  
  const nestedPanelRadius = isPhone ? borderRadius.lg : borderRadius.xl;
  const nestedRowRadius = isPhone ? borderRadius.md : borderRadius.lg;
  const nestedPanelBorder = `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`;

  const getInsetCardSurface = (
    accent: string,
    lightAccentOpacity = 0.08,
    darkAccentOpacity = 0.1,
    darkSurfaceOpacity = 0.44,
  ) =>
    isLightTheme
      ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.975)} 0%, ${mixWithTransparent(accent, lightAccentOpacity)} 100%)`
      : `linear-gradient(180deg, rgb(12 12 12 / ${darkSurfaceOpacity}) 0%, ${mixWithTransparent(accent, darkAccentOpacity)} 100%)`;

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
        if (current === 0) return 1;
        if (current >= totalLines) return 1;
        return current + 1;
      });
    }, delay);

    return () => window.clearTimeout(timeoutId);
  }, [logsInView, visibleLogCount]);

  useEffect(() => {
    const node = logStreamRef.current;
    if (!node) return;
    node.scrollTo({
      top: node.scrollHeight,
      behavior: visibleLogCount <= 1 ? "auto" : "smooth",
    });
  }, [visibleLogCount]);

  const pageBackground = isLightTheme
    ? `linear-gradient(180deg, #fffdfa 0%, ${withBrandOpacity("primary", 0.06)} 18%, #fff9f4 44%, ${themeColors.background} 100%)`
    : `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.06)} 18%, ${themeColors.background} 46%, ${withBrandOpacity("secondary", 0.035)} 100%)`;

  return (
    <main
      className="deployment-page-shell min-h-screen relative overflow-x-clip text-content"
      style={{
        background: pageBackground,
      }}
    >
      <CursorGlow />
      <Particles />

      <div
        className="deployment-page-grid absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", isLightTheme ? 0.07 : 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", isLightTheme ? 0.07 : 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "34px 34px"
            : isMobile
              ? "42px 42px"
              : isTablet
                ? "54px 54px"
                : "72px 72px",
          opacity: isLightTheme ? 0.42 : 0.18,
        }}
      />
      
      <div
        className="relative z-1 w-full"
        style={{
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
        <div className="max-w-340 mx-auto">
          <DeploymentPreview 
            deploymentFeature={deploymentFeature}
            previewInView={previewInView}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isMobile={isMobile}
            isTablet={isTablet}
            isCompactDesktop={isCompactDesktop}
            previewShellInset={previewShellInset}
            previewKubernetesTop={previewKubernetesTop}
            previewKubernetesRight={previewKubernetesRight}
            previewLeftDockLeft={previewLeftDockLeft}
            previewRightDockRight={previewRightDockRight}
            previewBottomDockBottom={previewBottomDockBottom}
            softGlassShadow={softGlassShadow}
            previewRef={previewRef}
          />

          <DeploymentSteps 
            deploymentFeature={deploymentFeature}
            deploymentFeatureStepMeta={deploymentFeatureStepMeta}
            stepsInView={stepsInView}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isMobile={isMobile}
            isTablet={isTablet}
            sectionGapSm={sectionGapSm}
            sectionTitleTypography={sectionTitleTypography}
            sectionSubtitleTypography={sectionSubtitleTypography}
            softGlassShadow={softGlassShadow}
            stepIconMap={stepIconMap}
            stepsRef={stepsRef}
          />

          <DeploymentTypes 
            deploymentFeature={deploymentFeature}
            deploymentFeatureTypeMeta={deploymentFeatureTypeMeta}
            typesInView={typesInView}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isMobile={isMobile}
            isTablet={isTablet}
            isStackedLayout={isStackedLayout}
            sectionGapLg={sectionGapLg}
            sectionTitleTypography={sectionTitleTypography}
            sectionSubtitleTypography={sectionSubtitleTypography}
            softGlassShadow={softGlassShadow}
            nestedRowRadius={nestedRowRadius}
            getInsetCardSurface={getInsetCardSurface}
            typeIconMap={typeIconMap}
            typesRef={typesRef}
          />

          <DeploymentCapabilities 
            deploymentFeature={deploymentFeature}
            deploymentFeatureCapabilityMeta={deploymentFeatureCapabilityMeta}
            capabilitiesInView={capabilitiesInView}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isTablet={isTablet}
            sectionGapMd={sectionGapMd}
            sectionTitleTypography={sectionTitleTypography}
            sectionSubtitleTypography={sectionSubtitleTypography}
            softGlassShadow={softGlassShadow}
            nestedRowRadius={nestedRowRadius}
            nestedPanelBorder={nestedPanelBorder}
            getInsetCardSurface={getInsetCardSurface}
            capabilityIconMap={capabilityIconMap}
            capabilitiesRef={capabilitiesRef}
          />

          <DeploymentFlow 
            deploymentFeature={deploymentFeature}
            deploymentFeatureFlowStageMeta={deploymentFeatureFlowStageMeta}
            flowInView={flowInView}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isMobile={isMobile}
            isTablet={isTablet}
            isStackedLayout={isStackedLayout}
            sectionGapMd={sectionGapMd}
            sectionTitleTypography={sectionTitleTypography}
            sectionSubtitleTypography={sectionSubtitleTypography}
            softGlassShadow={softGlassShadow}
            nestedRowRadius={nestedRowRadius}
            nestedPanelBorder={nestedPanelBorder}
            getInsetCardSurface={getInsetCardSurface}
            flowStageIconMap={flowStageIconMap}
            deploymentFeatureEnvironmentMeta={deploymentFeatureEnvironmentMeta}
            flowRef={flowRef}
          />

          <DeploymentLogs 
            deploymentFeature={deploymentFeature}
            deploymentFeatureLogLines={deploymentFeatureLogLines}
            logsInView={logsInView}
            visibleLogCount={visibleLogCount}
            viewportWidth={viewportWidth}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isMobile={isMobile}
            isStackedLayout={isStackedLayout}
            sectionGapMd={sectionGapMd}
            sectionTitleTypography={sectionTitleTypography}
            sectionSubtitleTypography={sectionSubtitleTypography}
            softGlassShadow={softGlassShadow}
            nestedPanelRadius={nestedPanelRadius}
            nestedPanelBorder={nestedPanelBorder}
            logStreamRef={logStreamRef}
            logsRef={logsRef}
          />
        </div>
      </div>
    </main>
  );
}
