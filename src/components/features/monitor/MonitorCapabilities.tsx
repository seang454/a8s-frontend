"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
} from "@/styles/colors";
import {
  getFeatureCardRadius,
  getFeatureIconRadius,
} from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
} from "@/styles/typography";
import type {
  IconMap,
  MonitorFeatureCapabilityMeta,
  MonitorFeaturePageCopy,
  SectionRef,
  SectionTypography,
} from "@/components/features/FeatureComponentTypes";

export interface MonitorCapabilitiesProps {
  monitorFeature: MonitorFeaturePageCopy;
  capabilitiesInView: boolean;
  viewportWidth: number;
  isDarkTheme: boolean;
  isPhone: boolean;
  heroSectionMaxWidth: string;
  sectionSeparation: number;
  sectionSpacing: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  monitorFeatureCapabilityMeta: readonly MonitorFeatureCapabilityMeta[];
  capabilityIconMap: IconMap<MonitorFeatureCapabilityMeta["key"]>;
  capabilitiesRef: SectionRef<HTMLDivElement>;
}

export function MonitorCapabilities({
  monitorFeature,
  capabilitiesInView,
  viewportWidth,
  isDarkTheme,
  isPhone,
  heroSectionMaxWidth,
  sectionSeparation,
  sectionSpacing,
  sectionTitleTypography,
  sectionSubtitleTypography,
  monitorFeatureCapabilityMeta,
  capabilityIconMap,
  capabilitiesRef,
}: MonitorCapabilitiesProps) {
  return (
    <section
      ref={capabilitiesRef}
      className={`${capabilitiesInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"} relative mx-auto`}
      style={{
        ["--monitor-reveal-delay" as string]: "82ms",
        width: heroSectionMaxWidth,
        paddingTop: sectionSeparation,
        paddingBottom: sectionSpacing,
      }}
    >
      <div
        className="monitor-stage-rise max-w-195 text-center"
        style={{
          ["--monitor-item-delay" as string]: "86ms",
          margin: "0 auto 38px",
        }}
      >
        <p className="m-0 text-primary type-eyebrow mb-3">
          <LocalizedText text={monitorFeature.capabilities.eyebrow} />
        </p>
        <h2
          className="m-0 text-content type-title"
          style={{
            ...sectionTitleTypography,
            textWrap: "balance",
          }}
        >
          <LocalizedText text={monitorFeature.capabilities.title} />
        </h2>
        <p
          className="max-w-180 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "16px auto 0",
          }}
        >
          <LocalizedText text={monitorFeature.capabilities.description} />
        </p>
      </div>

      <div className="monitor-capability-grid">
        {monitorFeatureCapabilityMeta.map((item, index) => {
          const Icon = capabilityIconMap[item.key];
          const copy = monitorFeature.capabilities.items[item.key];

          return (
            <article
              key={item.key}
              className="monitor-capability-card monitor-stage-fade"
              data-capability={item.key}
              style={{
                ["--monitor-item-delay" as string]: `${150 + index * 48}ms`,
                borderRadius: getFeatureCardRadius(viewportWidth),
                border: createGlassBorder(0.1),
                background: createGlassSurface({
                  angle: 156,
                  strongOpacity: isDarkTheme ? 0.8 : 0.94,
                  surfaceOpacity: isDarkTheme ? 0.66 : 0.88,
                  accentOpacity: 0.06,
                }),
                boxShadow: createGlassShadow(0.07),
                padding: isPhone ? "20px 18px" : "24px 22px",
              }}
            >
              <div
                className="w-13.5 h-13.5 inline-flex items-center justify-center mb-4.5"
                style={{
                  borderRadius: getFeatureIconRadius(viewportWidth),
                  border: `1px solid ${item.accent}34`,
                  background: `${item.accent}16`,
                  color: item.accent,
                }}
              >
                <Icon size={24} strokeWidth={2.05} />
              </div>
              <h3
                className="m-0 text-content type-card-title"
                style={{
                  ...getResponsiveCardTitleTypography(viewportWidth, {
                    fontSize: {
                      desktop: 22,
                    },
                    lineHeight: {
                      default: 1.12,
                    },
                    letterSpacing: "-0.04em",
                  }),
                }}
              >
                <LocalizedText text={copy.title} />
              </h3>
              <p
                className="text-muted type-card-description"
                style={{
                  margin: "12px 0 0",
                  lineHeight: 1.66,
                }}
              >
                <LocalizedText text={copy.description} />
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
