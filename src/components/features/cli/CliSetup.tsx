"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  withThemeOpacity,
} from "@/styles/colors";
import {
  getFeatureCardRadius,
  getFeatureIconRadius,
} from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
} from "@/styles/typography";
import type {
  CliFeaturePageCopy,
  CliFeatureSetupItem,
  CliSectionHeadingComponent,
  IconMap,
  SectionRef,
  ThemeColors,
} from "@/components/features/FeatureComponentTypes";

export interface CliSetupProps {
  cliFeature: CliFeaturePageCopy;
  setupItems: CliFeatureSetupItem[];
  setupInView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  isTablet: boolean;
  useStackedSetup: boolean;
  panelSurface: string;
  softPanelSurface: string;
  createGlassShadow: (opacity: number) => string;
  CliSectionHeading: CliSectionHeadingComponent;
  setupIconMap: IconMap<CliFeatureSetupItem["key"]>;
  setupRef: SectionRef;
  sectionGap: number;
  themeColors: ThemeColors;
}

export function CliSetup({
  cliFeature,
  setupItems,
  setupInView,
  viewportWidth,
  isPhone,
  isTablet,
  useStackedSetup,
  panelSurface,
  softPanelSurface,
  createGlassShadow,
  CliSectionHeading,
  setupIconMap,
  setupRef,
  sectionGap,
  themeColors,
}: CliSetupProps) {
  return (
    <section
      ref={setupRef}
      style={{
        marginTop: sectionGap,
      }}
    >
      <div
        className={
          setupInView
            ? "cli-feature-reveal is-visible"
            : "cli-feature-reveal"
        }
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
        <CliSectionHeading
          titleLineOne={cliFeature.setup.titleLineOne}
          titleLineTwo={cliFeature.setup.titleLineTwo}
          description={cliFeature.setup.description}
          viewportWidth={viewportWidth}
          themeText={themeColors.text}
          themeTextMuted={themeColors.textMuted}
        />
      </div>

      <div
        className="grid items-stretch"
        style={{
          marginTop: isPhone ? 28 : 38,
          gridTemplateColumns: useStackedSetup
            ? "1fr"
            : "minmax(0, 280px) minmax(0, 1fr)",
          gap: isPhone ? 16 : isTablet ? 18 : 26,
        }}
      >
        <div
          className={`${setupInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} rounded-7 grid gap-4.5 h-full`}
          style={{
            ["--cli-feature-delay" as string]: "120ms",
            borderRadius: getFeatureCardRadius(viewportWidth),
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            background: panelSurface,
            boxShadow: createGlassShadow(0.1),
            padding: isPhone ? "18px" : "20px",
            gridTemplateRows: "auto auto 1fr",
          }}
        >
          <div
            className="text-primary type-caption weight-bold uppercase"
            style={{
              letterSpacing: "0.12em",
            }}
          >
            <LocalizedText text={cliFeature.setup.flowLabel} />
          </div>

          <p
            className="m-0 text-muted type-body"
            style={{
              fontSize: isPhone ? 14.5 : 15.5,
              lineHeight: 1.68,
            }}
          >
            <LocalizedText text={cliFeature.setup.flowDescription} />
          </p>

          <div className="relative grid gap-3.5 pl-5">
            <span
              className="absolute left-1.5 top-1 bottom-1 w-0.5 rounded-full"
              aria-hidden="true"
              style={{
                background: withThemeOpacity("text", 0.12),
              }}
            />
            {setupItems.map((item) => (
              <div
                className="relative text-muted type-body-sm"
                key={`rail-${item.key}`}
                style={{
                  fontSize: 13,
                  lineHeight: 1.55,
                }}
              >
                <span
                  className="absolute top-2 w-2.5 h-2.5 rounded-full"
                  aria-hidden="true"
                  style={{
                    left: -18,
                    background: item.accent,
                    boxShadow: `0 0 0 6px ${item.accent}14`,
                  }}
                />
                <div className="text-content type-body-strong weight-bold">
                  <LocalizedText text={item.title} />
                </div>
                <div>
                  <LocalizedText text={item.eyebrow} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="grid h-full"
          style={{
            gap: isPhone ? 14 : 16,
          }}
        >
          {setupItems.map((item, index) => {
            const Icon = setupIconMap[item.key];

            return (
              <article
                key={item.key}
                className={`${setupInView ? "cli-feature-reveal is-visible " : "cli-feature-reveal "}cli-feature-step-card`}
                style={{
                  ["--cli-feature-delay" as string]: `${160 + index * 70}ms`,
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: softPanelSurface,
                  boxShadow: createGlassShadow(0.08),
                  padding: isPhone ? "16px" : "18px 20px",
                  display: "grid",
                  gridTemplateColumns: isPhone
                    ? "1fr"
                    : "auto minmax(0, 1fr) auto",
                  gap: isPhone ? 12 : 16,
                  alignItems: "center",
                }}
              >
                <span
                  className="w-12.5 h-12.5 rounded-4 grid"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                    placeItems: "center",
                    background: `${item.accent}16`,
                    border: `1px solid ${item.accent}30`,
                    color: item.accent,
                  }}
                >
                  <Icon size={20} strokeWidth={2.1} />
                </span>

                <div className="min-w-0">
                  <div
                    className="type-caption weight-bold uppercase"
                    style={{
                      color: item.accent,
                      letterSpacing: "0.08em",
                    }}
                  >
                    <LocalizedText text={item.eyebrow} />
                  </div>
                  <h3
                    className="text-content type-card-title weight-black"
                    style={{
                      margin: "6px 0 0",
                      ...getResponsiveCardTitleTypography(viewportWidth, {
                        fontSize: {
                          phone: 22,
                          desktop: 24,
                        },
                        lineHeight: {
                          default: 1.1,
                        },
                        letterSpacing: "-0.03em",
                      }),
                    }}
                  >
                    <LocalizedText text={item.title} />
                  </h3>
                  <p
                    className="text-muted type-card-description"
                    style={{
                      margin: "8px 0 0",
                      lineHeight: 1.62,
                    }}
                  >
                    <LocalizedText text={item.description} />
                  </p>
                </div>

                <div
                  lang="en"
                  className="cli-feature-terminal-line rounded-4 type-body-sm"
                  style={{
                    borderRadius: "var(--radius-md)",
                    padding: "10px 12px",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: withThemeOpacity("surface", 0.5),
                    color: item.accent,
                    fontSize: 12.5,
                    lineHeight: 1.5,
                    minWidth: isPhone ? 0 : 210,
                  }}
                >
                  <LocalizedText text={item.command} />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
