"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { CheckCircle2 } from "lucide-react";
import {
  withThemeOpacity,
} from "@/styles/colors";
import {
  getFeatureCardRadius,
  borderRadius,
} from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
} from "@/styles/typography";
import type {
  CliFeaturePageCopy,
  CliFeatureStepItem,
  CliSectionHeadingComponent,
  SectionRef,
  ThemeColors,
} from "@/components/features/FeatureComponentTypes";

export interface CliStepsProps {
  cliFeature: CliFeaturePageCopy;
  stepItems: CliFeatureStepItem[];
  stepsInView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  isTablet: boolean;
  isMobile: boolean;
  softPanelSurface: string;
  createGlassShadow: (opacity: number) => string;
  CliSectionHeading: CliSectionHeadingComponent;
  stepsRef: SectionRef;
  sectionGap: number;
  themeColors: ThemeColors;
}

export function CliSteps({
  cliFeature,
  stepItems,
  stepsInView,
  viewportWidth,
  isPhone,
  isTablet,
  isMobile,
  softPanelSurface,
  createGlassShadow,
  CliSectionHeading,
  stepsRef,
  sectionGap,
  themeColors,
}: CliStepsProps) {
  return (
    <section
      ref={stepsRef}
      style={{
        marginTop: sectionGap,
      }}
    >
      <div
        className={
          stepsInView
            ? "cli-feature-reveal is-visible"
            : "cli-feature-reveal"
        }
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
        <CliSectionHeading
          titleLineOne={cliFeature.steps.titleLineOne}
          titleLineTwo={cliFeature.steps.titleLineTwo}
          description={cliFeature.steps.description}
          viewportWidth={viewportWidth}
          themeText={themeColors.text}
          themeTextMuted={themeColors.textMuted}
        />
      </div>

      <div
        className="cli-feature-step-grid grid"
        style={{
          marginTop: isPhone ? 30 : 40,
          gridTemplateColumns: isMobile
            ? "1fr"
            : "repeat(2, minmax(0, 1fr))",
          gap: isPhone ? 16 : isTablet ? 18 : 22,
        }}
      >
        {stepItems.map((item, index) => (
          <article
            key={item.key}
            className={`${stepsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
            style={{
              ["--cli-feature-delay" as string]: `${120 + index * 70}ms`,
              borderRadius: getFeatureCardRadius(viewportWidth),
              border: `1px solid ${withThemeOpacity("text", 0.08)}`,
              background: softPanelSurface,
              boxShadow: createGlassShadow(0.08),
              padding: isPhone ? "18px" : "20px 20px 18px",
              display: "grid",
              gap: 16,
              minHeight: isMobile ? 0 : 260,
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className="w-10.5 h-10.5 rounded-full grid type-body-strong weight-black"
                style={{
                  placeItems: "center",
                  background: `${item.accent}18`,
                  border: `1px solid ${item.accent}30`,
                  color: item.accent,
                }}
              >
                {item.number}
              </div>

              <CheckCircle2
                className="opacity-80"
                size={18}
                strokeWidth={2.2}
                style={{
                  color: item.accent,
                }}
              />
            </div>

            <div className="grid gap-2.5">
              <h3
                className="m-0 text-content type-card-title weight-black"
                style={{
                  ...getResponsiveCardTitleTypography(viewportWidth, {
                    fontSize: {
                      phone: 24,
                      desktop: 28,
                    },
                    lineHeight: {
                      default: 1.08,
                    },
                    letterSpacing: "-0.04em",
                  }),
                }}
              >
                <LocalizedText text={item.title} />
              </h3>

              <p
                className="m-0 text-muted type-card-description max-w-115"
                style={{
                  lineHeight: 1.66,
                }}
              >
                <LocalizedText text={item.description} />
              </p>
            </div>

            <div
              className="mt-auto rounded-5 grid gap-1.5"
              lang="en"
              style={{
                borderRadius: isPhone ? borderRadius.lg : borderRadius.xl,
                padding: "14px 14px 12px",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: withThemeOpacity("surface", 0.56),
              }}
            >
              {item.commandLines.map((line: string, lineIndex: number) => (
                <div
                  key={`${item.key}-${lineIndex}`}
                  className="cli-feature-terminal-line type-body-sm"
                  style={{
                    color: line.startsWith("$")
                      ? item.accent
                      : themeColors.textSoft,
                    fontSize: 16.5,
                    lineHeight: 1.62,
                  }}
                >
                  <LocalizedText text={line} />
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
