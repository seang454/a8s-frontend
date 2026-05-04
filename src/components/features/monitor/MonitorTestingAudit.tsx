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
  getResponsiveTitleTypography,
} from "@/styles/typography";
import type { LucideIcon } from "lucide-react";
import type {
  MonitorFeaturePageCopy,
  MonitorFeatureTestingAuditKey,
  MonitorFeatureTestingAuditMeta,
} from "@/types/monitorFeature";

export interface MonitorTestingAuditProps {
  monitorFeature: MonitorFeaturePageCopy;
  testingAuditInView: boolean;
  viewportWidth: number;
  isDarkTheme: boolean;
  isPhone: boolean;
  heroSectionMaxWidth: string;
  sectionSeparation: number;
  sectionTitleTypography: React.CSSProperties;
  sectionSubtitleTypography: React.CSSProperties;
  monitorFeatureTestingAuditMeta: readonly MonitorFeatureTestingAuditMeta[];
  testingAuditIconMap: Record<MonitorFeatureTestingAuditKey, LucideIcon>;
  testingAuditRef: React.RefObject<HTMLDivElement | null>;
}

export function MonitorTestingAudit({
  monitorFeature,
  testingAuditInView,
  viewportWidth,
  isDarkTheme,
  isPhone,
  heroSectionMaxWidth,
  sectionSeparation,
  sectionTitleTypography,
  sectionSubtitleTypography,
  monitorFeatureTestingAuditMeta,
  testingAuditIconMap,
  testingAuditRef,
}: MonitorTestingAuditProps) {
  return (
    <section
      ref={testingAuditRef}
      className={`${testingAuditInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"} relative mx-auto`}
      style={{
        ["--monitor-reveal-delay" as string]: "96ms",
        width: heroSectionMaxWidth,
        paddingTop: sectionSeparation,
        paddingBottom: isPhone ? 104 : 132,
      }}
    >
      <div
        className="monitor-stage-rise max-w-190 text-center"
        style={{
          ["--monitor-item-delay" as string]: "96ms",
          margin: "0 auto 38px",
        }}
      >
        <p className="m-0 text-primary type-eyebrow mb-3">
          <LocalizedText text={monitorFeature.testingAudit.eyebrow} />
        </p>
        <h2
          className="m-0 text-content type-title"
          style={{
            ...sectionTitleTypography,
            textWrap: "balance",
          }}
        >
          <LocalizedText text={monitorFeature.testingAudit.title} />
        </h2>
        <p
          className="max-w-180 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "16px auto 0",
          }}
        >
          <LocalizedText text={monitorFeature.testingAudit.description} />
        </p>
      </div>

      <div className="monitor-testing-audit-grid">
        {monitorFeatureTestingAuditMeta.map((item, index) => {
          const Icon = testingAuditIconMap[item.key];
          const copy = monitorFeature.testingAudit.items[item.key];

          return (
            <article
              key={item.key}
              className="monitor-testing-card monitor-stage-fade"
              data-testing-card={item.key}
              style={{
                ["--monitor-item-delay" as string]: `${150 + index * 70}ms`,
                borderRadius: getFeatureCardRadius(viewportWidth),
                border: createGlassBorder(
                  item.key === "testing" ? 0.14 : 0.1,
                ),
                background:
                  item.key === "testing"
                    ? createGlassSurface({
                        angle: 150,
                        strongOpacity: isDarkTheme ? 0.86 : 0.97,
                        surfaceOpacity: isDarkTheme ? 0.72 : 0.92,
                        accentOpacity: 0.12,
                      })
                    : createGlassSurface({
                        angle: 148,
                        strongOpacity: isDarkTheme ? 0.8 : 0.95,
                        surfaceOpacity: isDarkTheme ? 0.68 : 0.9,
                        accentOpacity: 0.07,
                      }),
                boxShadow: createGlassShadow(
                  item.key === "testing" ? 0.1 : 0.08,
                ),
                padding: isPhone ? "22px 20px" : "28px 26px",
              }}
            >
              <div
                className="w-15 h-15 inline-flex items-center justify-center mb-4.5"
                style={{
                  borderRadius: getFeatureIconRadius(viewportWidth),
                  border: `1px solid ${item.accent}34`,
                  background: `${item.accent}16`,
                  color: item.accent,
                }}
              >
                <Icon size={26} strokeWidth={2.05} />
              </div>
              <h3
                className="m-0 text-content type-title"
                style={{
                  ...getResponsiveTitleTypography(viewportWidth, {
                    fontSize: {
                      phone: 24,
                      desktop: 28,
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
                className="text-muted type-card-description max-w-135"
                style={{
                  margin: "14px 0 0",
                  lineHeight: 1.68,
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
