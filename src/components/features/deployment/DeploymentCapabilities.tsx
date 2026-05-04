"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { CheckCircle2 } from "lucide-react";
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
  DeploymentFeatureCapabilityMeta,
  DeploymentFeaturePageCopy,
  IconMap,
  InsetCardSurface,
  SectionRef,
  SectionTypography,
  SoftGlassShadow,
} from "@/components/features/FeatureComponentTypes";

export interface DeploymentCapabilitiesProps {
  deploymentFeature: DeploymentFeaturePageCopy;
  deploymentFeatureCapabilityMeta: readonly DeploymentFeatureCapabilityMeta[];
  capabilitiesInView: boolean;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isTablet: boolean;
  sectionGapMd: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  softGlassShadow: SoftGlassShadow;
  nestedRowRadius: string | number;
  nestedPanelBorder: string;
  getInsetCardSurface: InsetCardSurface;
  capabilityIconMap: IconMap<DeploymentFeatureCapabilityMeta["key"]>;
  capabilitiesRef: SectionRef;
}

export function DeploymentCapabilities({
  deploymentFeature,
  deploymentFeatureCapabilityMeta,
  capabilitiesInView,
  viewportWidth,
  isLightTheme,
  isPhone,
  isTablet,
  sectionGapMd,
  sectionTitleTypography,
  sectionSubtitleTypography,
  softGlassShadow,
  nestedRowRadius,
  nestedPanelBorder,
  getInsetCardSurface,
  capabilityIconMap,
  capabilitiesRef,
}: DeploymentCapabilitiesProps) {
  return (
    <section
      ref={capabilitiesRef}
      className={`${
        capabilitiesInView
          ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-capabilities"
          : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-capabilities"
      } max-w-290`}
      style={{
        ["--deployment-reveal-delay" as string]: "78ms",
        margin: `${sectionGapMd}px auto 0`,
      }}
    >
      <div className="deployment-section-head max-w-190 mx-auto text-center">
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
          <LocalizedText text={deploymentFeature.capabilities.eyebrow} />
        </div>

        <h2
          className="text-content type-title weight-black"
          style={{
            ...sectionTitleTypography,
            margin: "18px 0 0",
          }}
        >
          <LocalizedText text={deploymentFeature.capabilities.title} />
        </h2>

        <p
          className="max-w-170 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "14px auto 0",
          }}
        >
          <LocalizedText
            text={deploymentFeature.capabilities.description}
          />
        </p>
      </div>

      <div
        className="deployment-capabilities-grid grid"
        style={{
          marginTop: isPhone ? 24 : 32,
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
              className="deployment-capability-card relative overflow-hidden"
              style={{
                height: "100%",
                padding: isPhone ? "18px 16px" : "20px 18px",
                borderRadius: getFeatureCardRadius(viewportWidth),
                border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.96 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.9 : 0.16,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.05, 0.1),
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle at 14% 0%, ${item.accent}20 0%, transparent 28%), radial-gradient(circle at 100% 100%, ${item.accent}14 0%, transparent 24%)`,
                }}
              />
              <div
                className="relative z-1 grid gap-3.5"
                style={{
                  height: "100%",
                  gridTemplateRows: "auto minmax(0, 1fr) auto",
                }}
              >
                <div
                  className="w-13.5 h-13.5 grid"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                    placeItems: "center",
                    background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                    border: `1px solid ${item.accent}38`,
                    color: item.accent,
                    boxShadow: `0 8px 16px ${item.accent}12`,
                  }}
                >
                  <Icon size={24} />
                </div>

                <div
                  style={{
                    alignContent: "start",
                  }}
                >
                  <h3
                    className="m-0 text-content type-card-title"
                    style={{
                      ...getResponsiveCardTitleTypography(viewportWidth, {
                        fontSize: {
                          desktop: 20,
                        },
                        lineHeight: {
                          default: 1.2,
                        },
                        letterSpacing: "-0.03em",
                      }),
                    }}
                  >
                    <LocalizedText text={copy.title} />
                  </h3>
                  <p
                    className="text-muted type-card-description"
                    style={{
                      margin: "10px 0 0",
                      lineHeight: 1.7,
                    }}
                  >
                    <LocalizedText text={copy.description} />
                  </p>
                </div>

                <div
                  className="grid gap-2.5"
                  style={{
                    alignContent: "end",
                  }}
                >
                  {copy.points.map((point: string) => (
                    <div
                      key={`${item.key}-${point}`}
                      className="deployment-capability-point flex items-start gap-2.5 min-h-10.5 rounded-4.5"
                      style={{
                        padding: "12px 14px",
                        borderRadius: nestedRowRadius,
                        border: nestedPanelBorder,
                        background: getInsetCardSurface(item.accent, 0.05, 0.08, 0.42),
                      }}
                    >
                      <CheckCircle2
                        className="mt-0.5"
                        size={16}
                        color={item.accent}
                        style={{
                          flex: "0 0 auto",
                        }}
                      />
                      <span
                        className="text-content type-body-sm weight-medium"
                        style={{
                          lineHeight: 1.58,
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
  );
}
