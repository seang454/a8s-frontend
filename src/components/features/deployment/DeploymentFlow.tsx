"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { CheckCircle2, GitBranch } from "lucide-react";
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
  DeploymentFeatureEnvironmentMeta,
  DeploymentFeatureFlowStageMeta,
  DeploymentFeaturePageCopy,
  IconMap,
  InsetCardSurface,
  SectionRef,
  SectionTypography,
  SoftGlassShadow,
} from "@/components/features/FeatureComponentTypes";

export interface DeploymentFlowProps {
  deploymentFeature: DeploymentFeaturePageCopy;
  deploymentFeatureFlowStageMeta: readonly DeploymentFeatureFlowStageMeta[];
  flowInView: boolean;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isStackedLayout: boolean;
  sectionGapMd: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  softGlassShadow: SoftGlassShadow;
  nestedRowRadius: string | number;
  nestedPanelBorder: string;
  getInsetCardSurface: InsetCardSurface;
  flowStageIconMap: IconMap<DeploymentFeatureFlowStageMeta["key"]>;
  deploymentFeatureEnvironmentMeta: readonly DeploymentFeatureEnvironmentMeta[];
  flowRef: SectionRef;
}

export function DeploymentFlow({
  deploymentFeature,
  deploymentFeatureFlowStageMeta,
  flowInView,
  viewportWidth,
  isLightTheme,
  isPhone,
  isMobile,
  isTablet,
  isStackedLayout,
  sectionGapMd,
  sectionTitleTypography,
  sectionSubtitleTypography,
  softGlassShadow,
  nestedRowRadius,
  nestedPanelBorder,
  getInsetCardSurface,
  flowStageIconMap,
  deploymentFeatureEnvironmentMeta,
  flowRef,
}: DeploymentFlowProps) {
  return (
    <section
      ref={flowRef}
      className={`${
        flowInView
          ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-flow"
          : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-flow"
      } max-w-290`}
      style={{
        ["--deployment-reveal-delay" as string]: "80ms",
        margin: `${sectionGapMd}px auto 0`,
      }}
    >
      <div className="deployment-section-head max-w-195 mx-auto text-center">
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
          <LocalizedText text={deploymentFeature.flow.eyebrow} />
        </div>

        <h2
          className="text-content type-title weight-black"
          style={{
            ...sectionTitleTypography,
            margin: "18px 0 0",
          }}
        >
          <span className="block">
            <LocalizedText text={deploymentFeature.flow.title} />
          </span>
        </h2>

        <p
          className="max-w-175 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "14px auto 0",
          }}
        >
          <LocalizedText text={deploymentFeature.flow.description} />
        </p>
      </div>

      <div
        className="deployment-flow-stage-rail grid"
        style={{
          marginTop: isPhone ? 24 : 32,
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
          const showWireConnector =
            !isPhone &&
            !isTablet &&
            index < deploymentFeatureFlowStageMeta.length - 1;

          return (
            <div
              key={item.key}
              className="deployment-flow-stage-item relative"
              style={{
                height: "100%",
              }}
            >
              <div
                className="deployment-flow-stage-card relative overflow-hidden"
                style={{
                  height: "100%",
                  minHeight: isPhone ? undefined : isTablet ? 188 : 204,
                  display: "grid",
                  padding: isPhone ? "18px 16px" : "18px 16px 20px",
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                  background: createGlassSurface({
                    strongOpacity: isLightTheme ? 0.96 : 0.24,
                    surfaceOpacity: isLightTheme ? 0.9 : 0.16,
                    accentOpacity: 0.08,
                  }),
                  boxShadow: softGlassShadow(0.05, 0.09),
                }}
              >
                <div
                  className="absolute inset-0 pointer-events-none"
                  aria-hidden="true"
                  style={{
                    background: `radial-gradient(circle at 14% 0%, ${item.accent}18 0%, transparent 28%)`,
                  }}
                />
                <div className="relative z-1 grid gap-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="w-12 h-12 grid"
                      style={{
                        borderRadius: getFeatureIconRadius(viewportWidth),
                        placeItems: "center",
                        background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                        border: `1px solid ${item.accent}36`,
                        color: item.accent,
                      }}
                    >
                      <Icon size={22} />
                    </div>
                    <span
                      className="type-caption weight-black"
                      style={{
                        color: item.accent,
                      }}
                    >
                      {item.stepNumber}
                    </span>
                  </div>

                  <div>
                    <h3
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
                      }}
                    >
                      <LocalizedText text={copy.title} />
                    </h3>
                    <p
                      className="text-muted type-card-description"
                      style={{
                        margin: "10px 0 0",
                        lineHeight: 1.68,
                      }}
                    >
                      <LocalizedText text={copy.description} />
                    </p>
                  </div>
                </div>
              </div>

              {showWireConnector ? (
                <div
                  className="deployment-flow-stage-connector absolute"
                  aria-hidden="true"
                  style={{
                    color: item.accent,
                  }}
                >
                  <svg
                    viewBox="0 0 56 24"
                    fill="none"
                    preserveAspectRatio="none"
                  >
                    <circle cx="6" cy="12" fill="currentColor" opacity="0.34" r="2.4" />
                    <path
                      d="M6 12C15 12 15 6 24 6H32C41 6 41 12 50 12"
                      opacity="0.72"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="1.9"
                    />
                    <circle cx="50" cy="12" fill="currentColor" opacity="0.62" r="2.2" />
                  </svg>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div
        className="deployment-flow-detail-grid grid items-stretch"
        style={{
          marginTop: isPhone ? 18 : 24,
          gridTemplateColumns: isMobile
            ? "1fr"
            : isStackedLayout
              ? "1fr"
              : "minmax(0, 1.04fr) minmax(0, 0.96fr)",
          gap: isPhone ? 16 : 18,
        }}
      >
        <article
          className="deployment-flow-summary-card relative overflow-hidden"
          style={{
            padding: isPhone ? "20px 18px" : "22px 22px",
            borderRadius: getFeatureCardRadius(viewportWidth),
            border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
            background: createGlassSurface({
              strongOpacity: isLightTheme ? 0.96 : 0.24,
              surfaceOpacity: isLightTheme ? 0.92 : 0.16,
              accentOpacity: 0.08,
            }),
            boxShadow: softGlassShadow(0.05, 0.1),
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle at 8% 0%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 28%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.14)} 0%, transparent 26%)`,
            }}
          />
          <div className="relative z-1 grid gap-4">
            <div
              className="inline-flex items-center gap-2 min-h-9 text-content type-caption weight-bold"
              style={{
                padding: "0 14px",
                width: "fit-content",
                borderRadius: borderRadius.pill,
                border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                background: isLightTheme
                  ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                  : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.16)} 0%, rgb(12 12 12 / 0.68) 100%)`,
              }}
            >
              <GitBranch size={14} color={brandColors.primary} />
              <LocalizedText
                text={deploymentFeature.flow.gitopsCardTitle}
              />
            </div>

            <p
              className="m-0 text-muted type-body"
              style={{
                lineHeight: 1.76,
              }}
            >
              <LocalizedText
                text={deploymentFeature.flow.gitopsCardDescription}
              />
            </p>

            <div className="grid gap-2.5">
              {deploymentFeature.flow.gitopsHighlights.map((highlight: string) => (
                <div
                  key={highlight}
                  className="deployment-flow-highlight flex items-center gap-2.5 min-h-11 rounded-4.5"
                  style={{
                    padding: "12px 14px",
                    borderRadius: nestedRowRadius,
                    border: nestedPanelBorder,
                    background: getInsetCardSurface(brandColors.primary, 0.05, 0.08, 0.42),
                  }}
                >
                  <CheckCircle2
                    size={16}
                    color={brandColors.primary}
                    style={{ flex: "0 0 auto" }}
                  />
                  <span className="text-content type-body-sm weight-medium">
                    <LocalizedText text={highlight} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article
          className="deployment-flow-environment-card relative overflow-hidden"
          style={{
            padding: isPhone ? "20px 18px" : "22px 22px",
            borderRadius: getFeatureCardRadius(viewportWidth),
            border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
            background: createGlassSurface({
              strongOpacity: isLightTheme ? 0.96 : 0.24,
              surfaceOpacity: isLightTheme ? 0.92 : 0.16,
              accentOpacity: 0.08,
            }),
            boxShadow: softGlassShadow(0.05, 0.1),
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.18)} 0%, transparent 32%)`,
            }}
          />
          <div className="relative z-1 grid gap-4">
            <div className="flex items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-2 min-h-9 text-content type-caption weight-bold"
                style={{
                  padding: "0 14px",
                  borderRadius: borderRadius.pill,
                  border: `1px solid ${withBrandOpacity("secondary", 0.18)}`,
                  background: isLightTheme
                    ? `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                    : `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.18)} 0%, rgb(12 12 12 / 0.68) 100%)`,
                }}
              >
                <LocalizedText
                  text={deploymentFeature.flow.environmentTitle}
                />
              </div>
            </div>

            <div className="grid gap-2.5">
              {deploymentFeatureEnvironmentMeta.map((item) => {
                const copy = deploymentFeature.flow.environments[item.key];
                return (
                  <div
                    key={item.key}
                    className="deployment-flow-env-row flex items-center justify-between gap-4 min-h-12 rounded-4.5"
                    style={{
                      padding: "10px 14px",
                      borderRadius: nestedRowRadius,
                      border: nestedPanelBorder,
                      background: getInsetCardSurface(item.accent, 0.06, 0.09, 0.44),
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: item.accent }}
                      />
                      <span className="text-content type-body-sm weight-bold">
                        <LocalizedText text={copy.title} />
                      </span>
                    </div>
                    <span
                      className="type-caption weight-black uppercase"
                      style={{ color: item.accent, fontSize: 11, letterSpacing: "0.06em" }}
                    >
                      {item.key.toUpperCase()}
                    </span>
                  </div>
                );
              })}
            </div>

            <p
              className="m-0 text-muted type-body-sm"
              style={{
                lineHeight: 1.7,
              }}
            >
              <LocalizedText
                text={deploymentFeature.flow.environmentDescription}
              />
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
