"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  createGlassSurface,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import {
  borderRadius,
  getFeaturePanelRadius,
} from "@/styles/border";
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
  visibleLogCount: number;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isStackedLayout: boolean;
  sectionGapMd: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  softGlassShadow: SoftGlassShadow;
  nestedPanelRadius: string | number;
  nestedPanelBorder: string;
  logStreamRef: SectionRef<HTMLPreElement>;
  logsRef: SectionRef;
}

export function DeploymentLogs({
  deploymentFeature,
  deploymentFeatureLogLines,
  logsInView,
  visibleLogCount,
  viewportWidth,
  isLightTheme,
  isPhone,
  isMobile,
  isStackedLayout,
  sectionGapMd,
  sectionTitleTypography,
  sectionSubtitleTypography,
  softGlassShadow,
  nestedPanelRadius,
  nestedPanelBorder,
  logStreamRef,
  logsRef,
}: DeploymentLogsProps) {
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

        <div
          className="deployment-log-window relative z-1 overflow-hidden"
          style={{
            borderRadius: getFeaturePanelRadius(viewportWidth),
            border: "1px solid rgb(255 255 255 / .08)",
            background:
              "linear-gradient(180deg, rgb(20 20 28 / .98) 0%, rgb(10 10 14 / .99) 100%)",
            boxShadow: isLightTheme
              ? `0 18px 34px ${withThemeOpacity("shadow", 0.1)}`
              : `0 20px 40px ${withThemeOpacity("shadow", 0.14)}`,
          }}
        >
          <div
            className="relative z-1"
            style={{
              padding: isPhone ? "14px 14px 16px" : "16px 18px 18px",
            }}
          >
            <div
              className="flex items-center justify-between gap-3 pb-3"
              style={{
                borderBottom: "1px solid rgb(255 255 255 / .055)",
              }}
            >
              <div className="flex items-center gap-2">
                {["#ff5f57", "#ffbd2f", "#28c840"].map((color) => (
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    key={color}
                    style={{
                      background: color,
                    }}
                  />
                ))}
              </div>
              <div
                className="type-caption weight-bold"
                style={{
                  color: "rgba(255,255,255,0.62)",
                }}
              >
                <LocalizedText text={deploymentFeature.logs.windowTitle} />
              </div>
            </div>

            <pre
              className="overflow-y-auto overflow-x-auto"
              ref={logStreamRef}
              style={{
                margin: "14px 0 0",
                padding: isPhone ? "14px 14px 16px" : "16px 16px 18px",
                borderRadius: nestedPanelRadius,
                border: nestedPanelBorder,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.2 : 0.08,
                  surfaceOpacity: isLightTheme ? 0.08 : 0.04,
                  accentOpacity: 0.03,
                }),
                height: isPhone ? 236 : 288,
                color: "rgba(255,255,255,0.72)",
                fontFamily: "var(--font-geist-mono), monospace",
                fontSize: isPhone ? 12 : 13,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
              }}
            >
              <code>
                {deploymentFeatureLogLines
                  .slice(0, visibleLogCount)
                  .map((line: string, index: number, visibleLines: string[]) => (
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
  );
}
