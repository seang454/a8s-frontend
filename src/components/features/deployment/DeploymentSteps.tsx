"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  createGlassBorder,
  createGlassSurface,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import {
  borderRadius,
  getFeatureCardRadius,
  getFeatureIconRadius,
} from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
} from "@/styles/typography";
import type {
  DeploymentFeaturePageCopy,
  DeploymentFeatureStepMeta,
  IconMap,
  SectionRef,
  SectionTypography,
  SoftGlassShadow,
} from "@/components/features/FeatureComponentTypes";

export interface DeploymentStepsProps {
  deploymentFeature: DeploymentFeaturePageCopy;
  deploymentFeatureStepMeta: readonly DeploymentFeatureStepMeta[];
  stepsInView: boolean;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  sectionGapSm: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  softGlassShadow: SoftGlassShadow;
  stepIconMap: IconMap<DeploymentFeatureStepMeta["key"]>;
  stepsRef: SectionRef;
}

export function DeploymentSteps({
  deploymentFeature,
  deploymentFeatureStepMeta,
  stepsInView,
  viewportWidth,
  isLightTheme,
  isPhone,
  isMobile,
  isTablet,
  sectionGapSm,
  sectionTitleTypography,
  sectionSubtitleTypography,
  softGlassShadow,
  stepIconMap,
  stepsRef,
}: DeploymentStepsProps) {
  return (
    <section
      ref={stepsRef}
      className={`${
        stepsInView
          ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-steps"
          : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-steps"
      } max-w-285`}
      style={{
        ["--deployment-reveal-delay" as string]: "70ms",
        margin: `${sectionGapSm}px auto 0`,
      }}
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
          <LocalizedText text={deploymentFeature.steps.eyebrow} />
        </div>
        <h2
          className="text-content type-title weight-black"
          style={{
            ...sectionTitleTypography,
            margin: "18px 0 0",
          }}
        >
          <LocalizedText text={deploymentFeature.steps.titleLineOne} />
        </h2>
        <h3
          className="type-title weight-black"
          style={{
            ...sectionTitleTypography,
            margin: "4px 0 0",
          }}
        >
          <span className="deployment-title-accent bg-brand-gradient">
            <LocalizedText text={deploymentFeature.steps.titleLineTwo} />
          </span>
        </h3>
        <p
          className="max-w-130 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "14px auto 0",
          }}
        >
          <LocalizedText text={deploymentFeature.steps.description} />
        </p>
      </div>

      <div
        className="deployment-step-rail grid items-stretch"
        style={{
          marginTop: isPhone ? 26 : 34,
          gridTemplateColumns: isPhone
            ? "1fr"
            : isTablet
              ? "repeat(2, minmax(0, 1fr))"
              : "repeat(4, minmax(0, 1fr))",
          gap: isPhone ? 18 : isMobile ? 16 : 18,
        }}
      >
        {deploymentFeatureStepMeta.map((item) => {
          const Icon = stepIconMap[item.key];
          const copy = deploymentFeature.steps.items[item.key];

          return (
            <div
              className="relative flex flex-col h-full"
              key={item.key}
              style={{
                paddingTop: isPhone ? 18 : 28,
              }}
            >
              <div
                className="absolute top-0 z-2 w-10.5 h-10.5 rounded-full grid type-caption weight-black"
                style={{
                  left: isPhone ? 22 : "50%",
                  transform: isPhone ? "none" : "translateX(-50%)",
                  placeItems: "center",
                  border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                  background: `linear-gradient(180deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withBrandOpacity("primary", 0.1)} 100%)`,
                  boxShadow: `0 6px 14px ${withBrandOpacity("primary", 0.08)}`,
                  color: item.accent,
                }}
              >
                {item.stepNumber}
              </div>

              <div
                className="deployment-step-card relative z-1 flex flex-col gap-3"
                style={{
                  flex: 1,
                  minHeight: isPhone ? 176 : 212,
                  padding: isPhone ? "24px 18px 18px" : "28px 18px 20px",
                  borderRadius: getFeatureCardRadius(viewportWidth),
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
                  className="w-13.5 h-13.5 grid"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                    placeItems: "center",
                    background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                    border: `1px solid ${item.accent}36`,
                    color: item.accent,
                  }}
                >
                  <Icon size={24} />
                </div>

                <div
                  className="grid gap-0"
                  style={{
                    flex: 1,
                  }}
                >
                  <h4
                    className="m-0 text-content type-card-title"
                    style={{
                      ...getResponsiveCardTitleTypography(viewportWidth, {
                        fontSize: {
                          desktop: 18,
                        },
                        lineHeight: {
                          default: 1.25,
                        },
                      }),
                      minHeight: isPhone ? undefined : 52,
                    }}
                  >
                    <LocalizedText text={copy.title} />
                  </h4>
                  <p
                    className="text-muted type-card-description"
                    style={{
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
  );
}
