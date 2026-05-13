"use client";

import { LocalizedText } from "@/components/LocalizedText";
import Image from "next/image";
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
  getFeaturePanelRadius,
} from "@/styles/border";
import {
  getResponsiveTitleTypography,
} from "@/styles/typography";
import {
  DeploymentMascot,
} from "./DeploymentShared";
import type {
  DeploymentFeaturePageCopy,
  DeploymentFeatureTypeMeta,
  IconMap,
  InsetCardSurface,
  SectionRef,
  SectionTypography,
  SoftGlassShadow,
} from "@/components/features/FeatureComponentTypes";

export interface DeploymentTypesProps {
  deploymentFeature: DeploymentFeaturePageCopy;
  deploymentFeatureTypeMeta: readonly DeploymentFeatureTypeMeta[];
  typesInView: boolean;
  viewportWidth: number;
  isLightTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isStackedLayout: boolean;
  sectionGapLg: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  softGlassShadow: SoftGlassShadow;
  nestedRowRadius: string | number;
  getInsetCardSurface: InsetCardSurface;
  typeIconMap: IconMap<DeploymentFeatureTypeMeta["key"]>;
  typesRef: SectionRef;
}

export function DeploymentTypes({
  deploymentFeature,
  deploymentFeatureTypeMeta,
  typesInView,
  viewportWidth,
  isLightTheme,
  isPhone,
  isMobile,
  isTablet,
  isStackedLayout,
  sectionGapLg,
  sectionTitleTypography,
  sectionSubtitleTypography,
  softGlassShadow,
  nestedRowRadius,
  getInsetCardSurface,
  typeIconMap,
  typesRef,
}: DeploymentTypesProps) {
  return (
    <section
      ref={typesRef}
      className={`${
        typesInView
          ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-types"
          : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-types"
      } max-w-295`}
      style={{
        ["--deployment-reveal-delay" as string]: "72ms",
        margin: `${sectionGapLg}px auto 0`,
      }}
      data-guide-side="left"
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
          <LocalizedText text={deploymentFeature.types.eyebrow} />
        </div>

        <h2
          className="text-content type-title weight-black"
          style={{
            ...sectionTitleTypography,
            margin: "18px 0 0",
          }}
        >
          <LocalizedText text={deploymentFeature.types.title} />
        </h2>

        <p
          className="max-w-175 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "14px auto 0",
          }}
        >
          <LocalizedText text={deploymentFeature.types.description} />
        </p>
      </div>

      <div
        className="deployment-types-layout grid items-start"
        style={{
          gridTemplateColumns: isMobile
            ? "1fr"
            : isStackedLayout
              ? "1fr"
              : isTablet
                ? "minmax(264px, 314px) minmax(0, 1fr)"
                : "minmax(300px, 348px) minmax(0, 1fr)",
          gap: isPhone ? 22 : isTablet ? 24 : 40,
          marginTop: isPhone ? 26 : 34,
        }}
      >
        <div
          className="deployment-types-aside self-start block"
          style={{
            position: isStackedLayout ? "relative" : "sticky",
            top: isStackedLayout ? undefined : 116,
          }}
        >
          <div
            className="deployment-types-aside-panel relative grid gap-4.5"
            style={{
              padding: isPhone ? "20px 16px 18px" : "24px 22px 20px",
              borderRadius: getFeaturePanelRadius(viewportWidth),
              border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
              background: createGlassSurface({
                strongOpacity: isLightTheme ? 0.96 : 0.26,
                surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                accentOpacity: 0.1,
              }),
              boxShadow: softGlassShadow(0.05, 0.1),
              justifyItems: isMobile ? "center" : "start",
            }}
          >
            <div
              className="flex w-full"
              style={{
                justifyContent: isMobile ? "center" : "flex-start",
              }}
            >
              <DeploymentMascot
                autoMessageKey="types"
                autoShowMessage={typesInView}
                className="deployment-mini-mascot deployment-types-mascot"
                greetingText={deploymentFeature.mascot.types}
                variant="types"
              />
            </div>

            <div className="grid gap-2.5 w-full">
              {deploymentFeatureTypeMeta.map((item, index) => (
                <div
                  key={item.key}
                  className="deployment-types-index-row grid items-center gap-3 min-h-14 rounded-4.5 text-content w-full"
                  style={{
                    gridTemplateColumns: "42px minmax(0, 1fr)",
                    padding: "10px 12px",
                    borderRadius: nestedRowRadius,
                    border: `1px solid ${item.accent}26`,
                    background: getInsetCardSurface(item.accent, 0.05, 0.08, 0.38),
                  }}
                >
                  <div
                    className="w-10.5 h-10.5 rounded-full grid type-caption weight-black"
                    style={{
                      placeItems: "center",
                      background: `${item.accent}18`,
                      border: `1px solid ${item.accent}26`,
                      color: item.accent,
                    }}
                  >
                    0{index + 1}
                  </div>
                  <div className="grid gap-0.5 min-w-0">
                    <span
                      className="text-content type-caption weight-bold"
                      style={{
                        whiteSpace: "normal",
                        lineHeight: 1.4,
                      }}
                    >
                      <LocalizedText
                        text={deploymentFeature.types.items[item.key].title}
                      />
                    </span>
                    <span
                      className="type-caption uppercase weight-black"
                      style={{
                        color: item.accent,
                        fontSize: 11,
                        letterSpacing: "0.08em",
                      }}
                    >
                      <LocalizedText
                        text={deploymentFeature.types.detailLabel}
                      />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="deployment-types-stack grid"
          style={{
            gap: isPhone ? 16 : 18,
          }}
        >
          {deploymentFeatureTypeMeta.map((item, index) => {
            const Icon = typeIconMap[item.key];
            const copy = deploymentFeature.types.items[item.key];

            return (
              <article
                key={item.key}
                className="deployment-type-card relative"
                style={{
                  display: "grid",
                  gap: isPhone ? 18 : 20,
                  padding: isPhone
                    ? "22px 18px"
                    : isTablet
                      ? "26px 24px"
                      : "28px 28px",
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                  background: createGlassSurface({
                    strongOpacity: isLightTheme ? 0.97 : 0.28,
                    surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                    accentOpacity: 0.08,
                  }),
                  boxShadow: softGlassShadow(0.05, 0.1),
                  minHeight: isPhone ? undefined : 404,
                }}
              >
                <div className="deployment-type-card-head flex flex-wrap items-start justify-between gap-4">
                  <div
                    className="flex items-start gap-3.5 min-w-0"
                    style={{
                      flex: "1 1 420px",
                    }}
                  >
                    <div
                      className="rounded-4.5 grid"
                      style={{
                        width: isPhone ? 56 : 62,
                        height: isPhone ? 56 : 62,
                        borderRadius: getFeatureIconRadius(viewportWidth),
                        placeItems: "center",
                        background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                        border: `1px solid ${item.accent}36`,
                        color: item.accent,
                        boxShadow: `0 8px 16px ${item.accent}12`,
                        flex: "0 0 auto",
                      }}
                    >
                      <Icon size={30} />
                    </div>

                    <div className="min-w-0">
                      <div
                        className="inline-flex items-center gap-2 min-h-7.5 type-caption weight-black mb-2.5"
                        style={{
                          padding: "0 12px",
                          borderRadius: borderRadius.pill,
                          border: `1px solid ${item.accent}26`,
                          background: `${item.accent}12`,
                          color: item.accent,
                        }}
                      >
                        0{index + 1}
                      </div>

                      <h3
                        className="m-0 text-content type-title weight-black"
                        style={{
                          ...getResponsiveTitleTypography(viewportWidth, {
                            fontSize: {
                              phone: 24,
                              desktop: 30,
                            },
                            lineHeight: {
                              default: 1.08,
                            },
                            letterSpacing: "-0.03em",
                          }),
                          textWrap: "balance",
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h3>
                    </div>
                  </div>

                  <span
                    className="inline-flex items-center gap-2 min-h-8.5 text-content type-caption weight-bold"
                    style={{
                      padding: "0 14px",
                      borderRadius: borderRadius.pill,
                      border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                      background: isLightTheme
                        ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                        : `linear-gradient(180deg, rgb(12 12 12 / .58) 0%, ${item.accent}12 100%)`,
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      aria-hidden="true"
                      style={{
                        background: item.accent,
                      }}
                    />
                    <LocalizedText
                      text={deploymentFeature.types.detailLabel}
                    />
                  </span>
                </div>

                <p
                  className="m-0 text-muted type-card-description max-w-195"
                  style={{
                    lineHeight: 1.76,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>

                {item.supportedTechs && item.supportedTechs.length > 0 ? (
                  <div className="mt-auto pt-6 border-t border-(--dashboard-border-soft)">
                    <span
                      className="type-caption uppercase font-bold mb-3 block"
                      style={{
                        color: withThemeOpacity("text", 0.42),
                        fontSize: 10,
                        letterSpacing: "0.06em",
                      }}
                    >
                      Supported Technologies
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {item.supportedTechs.map((tech) => (
                        <div
                          key={tech.name}
                          className="flex h-8.5 w-8.5 items-center justify-center transition-transform hover:scale-110"
                          style={{
                            borderRadius: borderRadius.md,
                            background: isLightTheme
                              ? "rgba(0, 0, 0, 0.03)"
                              : "rgba(255, 255, 255, 0.05)",
                            border: `1px solid ${withThemeOpacity("text", 0.06)}`,
                            padding: 6,
                          }}
                          title={tech.name}
                        >
                          {tech.logoSrc ? (
                            <Image
                              src={tech.logoSrc}
                              alt={tech.name}
                              width={18}
                              height={18}
                              style={{ objectFit: "contain" }}
                            />
                          ) : (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                color: item.accent,
                              }}
                            >
                              {tech.name.charAt(0)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
