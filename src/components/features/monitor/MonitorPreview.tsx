"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  featureHeroTypography,
  getFeatureHeroDescriptionTypography,
  getFeatureHeroTitleFontSize,
  getFeatureHeroTitleLetterSpacing,
  getFeatureHeroTitleLineHeight,
  getFeatureHeroTitleMinHeight,
} from "@/styles/typography";
import {
  MonitorSignalCard,
  MonitorPreviewBoard,
  MonitorAlertPanel,
  MonitorUptimePanel,
  MonitorPreviewDock,
} from "./MonitorShared";
import type {
  MonitorFeaturePageCopy,
  MonitorFeaturePreviewSignalCard,
} from "@/types/monitorFeature";

export interface MonitorPreviewProps {
  monitorFeature: MonitorFeaturePageCopy;
  heroInView: boolean;
  viewportWidth: number;
  isDarkTheme: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isCompactPreview: boolean;
  heroSectionMaxWidth: string;
  sectionSpacing: number;
  monitorPreviewSignalCards: readonly MonitorFeaturePreviewSignalCard[];
  heroRef: React.RefObject<HTMLDivElement | null>;
}

export function MonitorPreview({
  monitorFeature,
  heroInView,
  viewportWidth,
  isDarkTheme,
  isPhone,
  isCompactPreview,
  heroSectionMaxWidth,
  sectionSpacing,
  monitorPreviewSignalCards,
  heroRef,
}: MonitorPreviewProps) {
  return (
    <section
      className="relative"
      style={{
        paddingTop: isPhone ? 116 : 140,
        paddingBottom: sectionSpacing,
      }}
    >
      <div
        ref={heroRef}
        className={`${heroInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"} relative mx-auto z-1`}
        style={{
          ["--monitor-reveal-delay" as string]: "40ms",
          width: heroSectionMaxWidth,
        }}
      >
        <div
          className="monitor-stage-rise max-w-190 mx-auto text-center"
          style={{
            ["--monitor-item-delay" as string]: "90ms",
          }}
        >
          <h1
            className="monitor-hero-title m-0 text-content weight-black"
            style={{
              fontFamily: featureHeroTypography.title.fontFamily,
              fontWeight: featureHeroTypography.title.fontWeight,
              fontSize: getFeatureHeroTitleFontSize(viewportWidth),
              minHeight: getFeatureHeroTitleMinHeight(viewportWidth),
              lineHeight: getFeatureHeroTitleLineHeight(viewportWidth),
              letterSpacing: getFeatureHeroTitleLetterSpacing(viewportWidth),
            }}
          >
            <span className="feature-hero-title-line">
              <LocalizedText text={monitorFeature.hero.titleLineOne} />
            </span>
            <span className="feature-hero-title-line">
              <LocalizedText text={monitorFeature.hero.titleLineTwo} />
            </span>
            <span
              className="feature-hero-title-line monitor-hero-title-accent bg-brand-gradient"
              style={{
                marginInline: "auto",
              }}
            >
              <LocalizedText text={monitorFeature.hero.titleAccent} />
            </span>
          </h1>

          <p
            className="max-w-170 text-muted type-body-lg"
            style={{
              margin: "18px auto 0",
              ...getFeatureHeroDescriptionTypography(viewportWidth),
            }}
          >
            <LocalizedText text={monitorFeature.hero.description} />
          </p>
        </div>

        <div
          className="monitor-preview-stage monitor-stage-rise"
          style={{
            ["--monitor-item-delay" as string]: "140ms",
            marginTop: isPhone ? 34 : isCompactPreview ? 40 : 46,
          }}
        >
          {!isCompactPreview
            ? monitorPreviewSignalCards.map(
                (card: MonitorFeaturePreviewSignalCard, index: number) => (
                  <MonitorSignalCard
                    key={card.key}
                    accent={card.accent}
                    badge={card.badge}
                    className="monitor-stage-fade"
                    isDarkTheme={isDarkTheme}
                    position={card.position}
                    revealDelay={`${180 + index * 55}ms`}
                    sparkline={card.points}
                    subtitle={card.subtitle}
                    title={card.title}
                  />
                ),
              )
            : null}

          <div className="monitor-preview-center mx-auto">
            <MonitorPreviewBoard
              className="monitor-stage-fade"
              description={monitorFeature.preview.description}
              isDarkTheme={isDarkTheme}
              primaryMetricLabel={monitorFeature.preview.primaryMetric.label}
              primaryMetricValue={monitorFeature.preview.primaryMetric.value}
              revealDelay="180ms"
              responseChartLabel={monitorFeature.preview.responseChartLabel}
              secondaryMetricLabel={
                monitorFeature.preview.secondaryMetric.label
              }
              secondaryMetricValue={
                monitorFeature.preview.secondaryMetric.value
              }
              tertiaryMetricLabel={monitorFeature.preview.tertiaryMetric.label}
              tertiaryMetricValue={monitorFeature.preview.tertiaryMetric.value}
            />
          </div>

          {!isCompactPreview ? (
            <MonitorAlertPanel
              className="monitor-stage-fade"
              isDarkTheme={isDarkTheme}
              revealDelay="250ms"
            />
          ) : null}
          {!isCompactPreview ? (
            <MonitorUptimePanel
              className="monitor-stage-fade"
              isDarkTheme={isDarkTheme}
              revealDelay="310ms"
            />
          ) : null}

          <MonitorPreviewDock
            className="monitor-stage-fade"
            isDarkTheme={isDarkTheme}
            revealDelay="360ms"
          />

          {isCompactPreview ? (
            <>
              <div className="monitor-preview-mini-card-grid">
                {monitorPreviewSignalCards.map(
                  (card: MonitorFeaturePreviewSignalCard, index: number) => (
                    <MonitorSignalCard
                      key={card.key}
                      accent={card.accent}
                      badge={card.badge}
                      className="monitor-stage-fade"
                      isDarkTheme={isDarkTheme}
                      position={card.position}
                      revealDelay={`${200 + index * 50}ms`}
                      sparkline={card.points}
                      subtitle={card.subtitle}
                      title={card.title}
                    />
                  ),
                )}
              </div>
              <MonitorAlertPanel
                className="monitor-stage-fade"
                isDarkTheme={isDarkTheme}
                revealDelay="300ms"
              />
              <MonitorUptimePanel
                className="monitor-stage-fade"
                isDarkTheme={isDarkTheme}
                revealDelay="350ms"
              />
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
