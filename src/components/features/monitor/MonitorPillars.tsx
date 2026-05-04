"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  getFeatureIconRadius,
} from "@/styles/border";
import {
  getResponsiveTitleTypography,
} from "@/styles/typography";
import {
  MonitorMascot,
} from "./MonitorShared";
import type {
  IconMap,
  MonitorFeaturePageCopy,
  MonitorFeaturePillarMeta,
  SectionRef,
  SectionTypography,
} from "@/components/features/FeatureComponentTypes";

export interface MonitorPillarsProps {
  monitorFeature: MonitorFeaturePageCopy;
  pillarsInView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  heroSectionMaxWidth: string;
  sectionSeparation: number;
  sectionSpacing: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  monitorFeaturePillarMeta: readonly MonitorFeaturePillarMeta[];
  pillarIconMap: IconMap<MonitorFeaturePillarMeta["key"]>;
  pillarsRef: SectionRef<HTMLDivElement>;
}

export function MonitorPillars({
  monitorFeature,
  pillarsInView,
  viewportWidth,
  isPhone,
  heroSectionMaxWidth,
  sectionSeparation,
  sectionSpacing,
  sectionTitleTypography,
  sectionSubtitleTypography,
  monitorFeaturePillarMeta,
  pillarIconMap,
  pillarsRef,
}: MonitorPillarsProps) {
  return (
    <section
      ref={pillarsRef}
      className={`${pillarsInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"} relative mx-auto`}
      style={{
        ["--monitor-reveal-delay" as string]: "70ms",
        width: heroSectionMaxWidth,
        paddingTop: sectionSeparation,
        paddingBottom: sectionSpacing,
      }}
    >
      <div
        className="monitor-stage-rise max-w-190 text-center"
        style={{
          ["--monitor-item-delay" as string]: "80ms",
          margin: "0 auto 38px",
        }}
      >
        <h2
          className="m-0 text-primary type-title"
          style={{
            ...sectionTitleTypography,
            textWrap: "balance",
          }}
        >
          <LocalizedText text={monitorFeature.pillars.title} />
        </h2>
        <p
          className="max-w-160 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "14px auto 0",
          }}
        >
          <LocalizedText text={monitorFeature.pillars.description} />
        </p>
      </div>

      <div className="monitor-pillar-layout">
        <div className="monitor-pillar-grid">
          <div className="monitor-pillar-core" aria-hidden="true">
            <div
              className="monitor-stage-fade absolute inset-0 flex items-center justify-center"
              style={{
                ["--monitor-item-delay" as string]: "160ms",
              }}
            >
              <span className="monitor-pillar-core-glow" />
              <span className="monitor-pillar-core-ring" />
              <span className="monitor-pillar-core-ring monitor-pillar-core-ring-secondary" />
              <MonitorMascot 
                autoMessageKey="pillars"
                autoShowMessage={pillarsInView}
                className="monitor-pillar-guide"
                greetingText={monitorFeature.mascot.preview}
              />
            </div>
          </div>
          {monitorFeaturePillarMeta.map((item, index) => {
            const Icon = pillarIconMap[item.key];
            const copy = monitorFeature.pillars.items[item.key];

            return (
              <article
                key={item.key}
                className="monitor-pillar-card monitor-stage-fade"
                data-pillar-position={item.key}
                style={{
                  ["--monitor-item-delay" as string]: `${210 + index * 55}ms`,
                  padding: isPhone ? "8px 10px" : "10px 18px",
                  minHeight: isPhone ? 184 : 250,
                }}
              >
                <div
                  className="w-14 h-14 inline-flex items-center justify-center"
                  style={{
                    borderRadius: getFeatureIconRadius(viewportWidth),
                    border: `1px solid ${item.accent}26`,
                    background: `${item.accent}10`,
                    color: item.accent,
                    margin: "0 auto 16px",
                  }}
                >
                  <Icon size={24} strokeWidth={2.1} />
                </div>
                <h3
                  className="m-0 text-content type-title text-center"
                  style={{
                    ...getResponsiveTitleTypography(viewportWidth, {
                      fontSize: {
                        phone: 20,
                        desktop: 22,
                      },
                      lineHeight: {
                        default: 1.08,
                      },
                      letterSpacing: "-0.045em",
                    }),
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  className="text-muted type-card-description text-center"
                  style={{
                    margin: "12px 0 0",
                    lineHeight: 1.68,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
