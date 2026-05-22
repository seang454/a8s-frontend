"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  createGlassSurface,
  withBrandOpacity,
} from "@/styles/colors";
import {
  borderRadius,
  getFeaturePanelRadius,
} from "@/styles/border";
import { Terminal } from "@/components/ui/terminal";
import {
  DeploymentMascot,
} from "./DeploymentShared";
import type {
  DeploymentFeaturePageCopy,
  SectionRef,
  SectionTypography,
  SoftGlassShadow,
} from "@/components/features/FeatureComponentTypes";

export interface DeploymentLogsProps {
  deploymentFeature: DeploymentFeaturePageCopy;
  deploymentFeatureLogLines: readonly string[] | string[];
  logsInView: boolean;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isStackedLayout: boolean;
  sectionGapMd: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  softGlassShadow: SoftGlassShadow;
  logsRef: SectionRef;
}

export function DeploymentLogs({
  deploymentFeature,
  deploymentFeatureLogLines,
  logsInView,
  viewportWidth,
  isLightTheme,
  isPhone,
  isMobile,
  isStackedLayout,
  sectionGapMd,
  sectionTitleTypography,
  sectionSubtitleTypography,
  softGlassShadow,
  logsRef,
}: DeploymentLogsProps) {
  const terminalCommands = [
    "a8s deploy my-app --branch main --env production",
    "kubectl rollout status deployment/my-app --namespace production",
    "a8s logs my-app --follow",
  ];
  const terminalOutputs = {
    0: deploymentFeatureLogLines.slice(0, 8) as string[],
    1: deploymentFeatureLogLines.slice(8, 12) as string[],
    2: deploymentFeatureLogLines.slice(12) as string[],
  };

  return (
    <section
      ref={logsRef}
      className={`${
        logsInView
          ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-logs"
          : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-logs"
      } max-w-245`}
      style={{
        ["--deployment-reveal-delay" as string]: "80ms",
        margin: `${sectionGapMd}px auto 0`,
      }}
      data-guide-side="left"
    >
      <div className="deployment-section-head max-w-180 mx-auto text-center">
        <div
          className="inline-flex items-center gap-2 min-h-8.5 text-primary type-caption weight-bold"
          style={{
            padding: "0 14px",
            borderRadius: borderRadius.pill,
            border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
            background: createGlassSurface({
              strongOpacity: isLightTheme ? 0.9 : 0.24,
              surfaceOpacity: isLightTheme ? 0.95 : 0.14,
              accentOpacity: 0.08,
            }),
            boxShadow: softGlassShadow(0.04, 0.08),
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
          <LocalizedText text={deploymentFeature.logs.eyebrow} />
        </div>
        <h2
          className="text-content type-title weight-black"
          style={{
            ...sectionTitleTypography,
            margin: "18px 0 0",
          }}
        >
          <LocalizedText text={deploymentFeature.logs.title} />
        </h2>
        <p
          className="max-w-130 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "12px auto 0",
          }}
        >
          <LocalizedText text={deploymentFeature.logs.description} />
        </p>
      </div>

      <div
        className="deployment-logs-layout relative max-w-190"
        style={{
          margin: isPhone ? "26px auto 0" : "32px auto 0",
          paddingLeft: isMobile ? 0 : isStackedLayout ? 88 : 122,
        }}
      >
        <div
          className="deployment-logs-mascot-wrap flex relative z-2"
          style={{
            justifyContent: isMobile ? "center" : "flex-start",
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

        <Terminal
          className="deployment-log-window relative z-1"
          commands={terminalCommands}
          delayBetweenCommands={900}
          initialDelay={logsInView ? 260 : 900}
          outputs={terminalOutputs}
          title={deploymentFeature.logs.windowTitle}
          typingSpeed={isPhone ? 24 : 32}
          username={deploymentFeature.logs.promptLabel}
          style={{
            borderRadius: getFeaturePanelRadius(viewportWidth),
          }}
        />
      </div>
    </section>
  );
}
