"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  withThemeOpacity,
  withBrandOpacity,
  createGlassBorder,
} from "@/styles/colors";
import {
  getFeatureCardRadius,
  getFeatureIconRadius,
  getFeaturePanelRadius,
  borderRadius,
} from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
} from "@/styles/typography";
import type {
  CliFeaturePageCopy,
  CliFeatureOperationItemCopy,
} from "@/types/cliFeature";
import type { CliSectionHeading } from "./CliShared";
import { themeColors } from "@/styles/colors";
import { fontWeights } from "@/styles/typography";


export interface CliOperationsProps {
  cliFeature: CliFeaturePageCopy;
  featuredOperation: CliFeatureOperationItemCopy & { key: string; accent: string };
  secondaryOperations: (CliFeatureOperationItemCopy & { key: string; accent: string })[];
  featuredOperationFlow: { title: string; detail: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }> }[];

  operationsInView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  isTablet: boolean;
  isLightTheme: boolean;
  useStackedOperations: boolean;
  panelSurface: string;
  softPanelSurface: string;
  createGlassShadow: (opacity: number) => string;
  CliSectionHeading: typeof CliSectionHeading;
  operationIconMap: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>>;
  operationsRef: React.RefObject<HTMLElement | null>;

  sectionGap: number;
  themeColors: typeof themeColors;
  fontWeights: typeof fontWeights;
}

export function CliOperations({
  cliFeature,
  featuredOperation,
  secondaryOperations,
  featuredOperationFlow,
  operationsInView,
  viewportWidth,
  isPhone,
  isTablet,
  isLightTheme,
  useStackedOperations,
  panelSurface,
  softPanelSurface,
  createGlassShadow,
  CliSectionHeading,
  operationIconMap,
  operationsRef,
  sectionGap,
  themeColors,
  fontWeights,
}: CliOperationsProps) {
  return (
    <section
      ref={operationsRef}
      style={{
        marginTop: sectionGap,
      }}
    >
      <div
        className={
          operationsInView
            ? "cli-feature-reveal is-visible"
            : "cli-feature-reveal"
        }
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
        <CliSectionHeading
          titleLineOne={cliFeature.operations.titleLineOne}
          titleLineTwo={cliFeature.operations.titleLineTwo}
          description={cliFeature.operations.description}
          viewportWidth={viewportWidth}
          themeText={themeColors.text}
          themeTextMuted={themeColors.textMuted}
        />
      </div>

      <div
        className="grid"
        style={{
          marginTop: isPhone ? 28 : 38,
          gridTemplateColumns: useStackedOperations
            ? "1fr"
            : "minmax(0, 1.12fr) minmax(0, 0.88fr)",
          gap: isPhone ? 16 : isTablet ? 18 : 24,
        }}
      >
        {featuredOperation ? (
          <article
            className={`${operationsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
            style={{
              ["--cli-feature-delay" as string]: "120ms",
              position: "relative",
              borderRadius: getFeaturePanelRadius(viewportWidth),
              border: createGlassBorder(isLightTheme ? 0.14 : 0.12),
              background: panelSurface,
              boxShadow: createGlassShadow(isLightTheme ? 0.1 : 0.12),
              padding: isPhone
                ? "18px"
                : isTablet
                  ? "22px"
                  : "24px 24px 22px",
              display: "grid",
              gap: isPhone ? 18 : 22,
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none z-0"
              aria-hidden="true"
              style={{
                borderRadius: "inherit",
                background: isLightTheme
                  ? `radial-gradient(circle at 84% 14%, ${withBrandOpacity("primary", 0.09)} 0%, transparent 26%),
                     radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.05)} 0%, transparent 34%)`
                  : `radial-gradient(circle at 84% 14%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 24%),
                     radial-gradient(circle at 12% 100%, ${withBrandOpacity("secondary", 0.05)} 0%, transparent 34%)`,
              }}
            />

            <div
              className="relative z-1 grid"
              style={{
                gap: isPhone ? 14 : 16,
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-10.5 h-10.5 rounded-4 grid"
                    style={{
                      borderRadius: getFeatureIconRadius(viewportWidth),
                      placeItems: "center",
                      background: `${featuredOperation.accent}14`,
                      border: `1px solid ${featuredOperation.accent}22`,
                      color: featuredOperation.accent,
                      flexShrink: 0,
                    }}
                  >
                    {(() => {
                      const Icon = operationIconMap[featuredOperation.key];
                      return <Icon size={18} strokeWidth={2.1} />;
                    })()}
                  </span>
                  <div
                    className="type-caption weight-bold uppercase"
                    style={{
                      color: featuredOperation.accent,
                      letterSpacing: "0.08em",
                    }}
                  >
                    <LocalizedText text={featuredOperation.detail} />
                  </div>
                </div>

                <span
                  className="rounded-full type-caption weight-bold"
                  style={{
                    padding: "7px 11px",
                    border: `1px solid ${featuredOperation.accent}${isLightTheme ? "24" : "20"}`,
                    background: `${featuredOperation.accent}${isLightTheme ? "10" : "0c"}`,
                    color: featuredOperation.accent,
                    whiteSpace: "nowrap",
                  }}
                >
                  <LocalizedText
                    text={cliFeature.operations.featuredBadge}
                  />
                </span>
              </div>

              <div className="min-w-0">
                <h3
                  className="m-0 text-content type-card-title weight-black max-w-180"
                  style={{
                    ...getResponsiveCardTitleTypography(viewportWidth, {
                      fontSize: {
                        phone: 30,
                        tablet: 34,
                        desktop: 42,
                      },
                      lineHeight: {
                        default: 1.02,
                      },
                      letterSpacing: isPhone ? "-0.03em" : "-0.05em",
                    }),
                    textWrap: "balance",
                  }}
                >
                  <LocalizedText text={featuredOperation.title} />
                </h3>

                <p
                  className="text-muted type-card-description max-w-190"
                  style={{
                    margin: "12px 0 0",
                    lineHeight: 1.66,
                  }}
                >
                  <LocalizedText text={featuredOperation.description} />
                </p>
              </div>
            </div>

            <div
              className="relative z-1 grid items-stretch"
              style={{
                gap: isPhone ? 14 : 18,
              }}
            >
              <div
                className="grid gap-3 content-start rounded-6"
                style={{
                  borderRadius: isPhone ? borderRadius.lg : borderRadius.xl,
                  gridTemplateColumns: isPhone
                    ? "1fr"
                    : "repeat(3, minmax(0, 1fr))",
                  padding: isPhone ? "14px" : "16px",
                  border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`,
                  background: isLightTheme
                    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.76)} 0%, ${withBrandOpacity("primary", 0.03)} 100%)`
                    : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.46)} 0%, ${withThemeOpacity("surface", 0.3)} 100%)`,
                }}
              >
                <div
                  className="text-muted type-caption weight-bold uppercase col-span-full"
                  style={{
                    letterSpacing: "0.08em",
                    padding: "2px 2px 0",
                  }}
                >
                  <LocalizedText
                    text={cliFeature.operations.featuredRailLabel}
                  />
                </div>
                {featuredOperationFlow.map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <div
                      className="grid gap-3 items-start"
                      key={item.title}
                      style={{
                        gridTemplateColumns: "auto minmax(0, 1fr)",
                        padding: isPhone ? "12px 10px" : "13px 10px",
                        borderTop: isPhone
                          ? index === 0
                            ? "none"
                            : `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`
                          : "none",
                        borderLeft:
                          !isPhone && index > 0
                            ? `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.07)}`
                            : "none",
                      }}
                    >
                      <span
                        className="w-9 h-9 rounded-3 grid"
                        style={{
                          borderRadius: borderRadius.md,
                          placeItems: "center",
                          background: `${featuredOperation.accent}${index === 1 ? "16" : "10"}`,
                          border: `1px solid ${featuredOperation.accent}${index === 1 ? "2a" : "1e"}`,
                          color: featuredOperation.accent,
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={16} strokeWidth={2.1} />
                      </span>

                      <div className="min-w-0">
                        <div
                          className="text-content type-body weight-semibold"
                          style={{
                            fontSize: isPhone ? 14.5 : 15,
                            lineHeight: 1.35,
                          }}
                        >
                          <LocalizedText text={item.title} />
                        </div>
                        <div
                          className="mt-1.25 type-caption"
                          lang="en"
                          style={{
                            color:
                              index === 1
                                ? featuredOperation.accent
                                : themeColors.textMuted,
                            fontSize: 16.5,
                            fontWeight:
                              index === 1
                                ? fontWeights.semibold
                                : fontWeights.medium,
                            letterSpacing:
                              index === 1 ? "0.01em" : undefined,
                          }}
                        >
                          {item.detail}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        ) : null}

        <div
          className="grid"
          style={{
            gap: isPhone ? 14 : 16,
          }}
        >
          {secondaryOperations.map((item, index) => {
            const Icon = operationIconMap[item.key];

            return (
              <article
                key={item.key}
                className={`${operationsInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                style={{
                  ["--cli-feature-delay" as string]: `${180 + index * 60}ms`,
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: softPanelSurface,
                  boxShadow: createGlassShadow(0.08),
                  padding: isPhone ? "16px" : "18px 20px",
                  display: "grid",
                  gap: 12,
                }}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className="w-11.5 h-11.5 rounded-4 grid"
                    style={{
                      borderRadius: getFeatureIconRadius(viewportWidth),
                      placeItems: "center",
                      background: `${item.accent}16`,
                      border: `1px solid ${item.accent}2a`,
                      color: item.accent,
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={19} strokeWidth={2.1} />
                  </span>

                  <div className="min-w-0">
                    <h3
                      className="m-0 text-content type-card-title weight-black"
                      style={{
                        ...getResponsiveCardTitleTypography(viewportWidth, {
                          fontSize: {
                            phone: 22,
                            desktop: 24,
                          },
                          lineHeight: {
                            default: 1.08,
                          },
                          letterSpacing: "-0.03em",
                        }),
                      }}
                    >
                      <LocalizedText text={item.title} />
                    </h3>
                    <div
                      className="mt-1.5 type-caption weight-bold uppercase"
                      style={{
                        color: item.accent,
                        letterSpacing: "0.06em",
                      }}
                    >
                      <LocalizedText text={item.detail} />
                    </div>
                  </div>
                </div>

                <p
                  className="m-0 text-muted type-card-description"
                  style={{
                    lineHeight: 1.66,
                  }}
                >
                  <LocalizedText text={item.description} />
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
