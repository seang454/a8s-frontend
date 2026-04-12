"use client";

import { useRef } from "react";
import { Sparkles } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { useInView } from "@/hooks/useInView";
import {
  brandGradients,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";

export function AboutStats() {
  const { about } = useAboutI18n();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 480;
  const isTablet = viewportWidth < 960;
  const isMobile = viewportWidth < 640;
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, 0.18);

  return (
    <section
      ref={sectionRef}
      style={{
        marginTop: isPhone ? 56 : isMobile ? 68 : isTablet ? 88 : 108,
        paddingTop: isMobile ? 8 : 12,
        paddingBottom: isPhone ? 64 : isMobile ? 76 : isTablet ? 104 : 128,
      }}
    >
      <div className="w-full grid"
        style={{
          gap: isPhone ? 44 : isMobile ? 52 : isTablet ? 60 : 72,
        }}
      >
        <div
          className={`${inView ? "about-page-reveal is-visible" : "about-page-reveal"} mx-auto text-center`}
          style={{
            maxWidth: isPhone ? "100%" : 760,
            ["--about-reveal-delay" as string]: "40ms",
          }}
        >
          <h2 className="m-0 type-title weight-black"
            style={{
              background: brandGradients.diagonal,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              fontSize: isPhone ? 30 : isMobile ? 34 : isTablet ? 44 : 52,
              lineHeight: isPhone ? 1.26 : isMobile ? 1.22 : isTablet ? 1.16 : 1.12,
              letterSpacing: "-0.05em",
              paddingTop: "0.06em",
              paddingBottom: "0.14em",
              minHeight: isPhone ? "1.46em" : isMobile ? "1.4em" : "1.34em",
            }}
          >
            <LocalizedText text={about.stats.heading} />
          </h2>
          <p className="type-body"
            style={{
              margin: isPhone ? "12px auto 0" : isMobile ? "14px auto 0" : "18px auto 0",
              maxWidth: isPhone ? "100%" : 720,
              color: withThemeOpacity("text", 0.58),
              fontSize: isPhone ? 14 : isMobile ? 15 : isTablet ? 16 : 17,
              lineHeight: 1.65,
            }}
          >
            <LocalizedText text={about.stats.description} />
          </p>
        </div>

        <div className="grid"
          style={{
            gridTemplateColumns: isPhone
              ? "1fr"
              : isMobile || isTablet
                ? "repeat(2, minmax(0, 1fr))"
              : "repeat(4, minmax(0, 1fr))",
            gap: isPhone ? 10 : isMobile ? 12 : isTablet ? 16 : 18,
          }}
        >
          {about.impactStats.map((stat, index) => (
            <div
              key={stat.label}
              className={`${inView
                  ? "about-page-reveal about-stat-card is-visible"
                  : "about-page-reveal about-stat-card"} text-center flex flex-col justify-between`}
              style={{
                minHeight: isPhone ? 120 : isMobile ? 132 : isTablet ? 154 : 176,
                padding: isPhone
                  ? "16px 12px"
                  : isMobile
                    ? "18px 12px"
                    : isTablet
                      ? "20px 16px"
                      : "24px 20px",
                borderRadius: "var(--radius-lg)",
                border: createGlassBorder(0.14),
                background: createGlassSurface({
                  angle: 156,
                  strongOpacity: 0.95,
                  surfaceOpacity: 0.88,
                  accentOpacity: 0.08,
                }),
                boxShadow: createGlassShadow(0.1),
                ["--about-reveal-delay" as string]: `${120 + index * 90}ms`,
              }}
            >
              <div className="flex justify-end"
              >
                <div
                  className="about-stat-card-top w-full"
                >
                  <span
                    className="about-stat-card-index"
                    style={typography.caption}
                    lang="en"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </div>
              <div className="about-stat-card-orbit" aria-hidden="true" />
              <div className="about-stat-card-sheen" aria-hidden="true" />
              <div className="about-stat-card-value-wrap">
                <div className="about-stat-card-stripe" aria-hidden="true" />
                <div
                  className="about-stat-card-value type-title"
                  style={{
                    marginTop: isPhone ? 12 : isMobile ? 14 : 18,
                    marginBottom: isPhone ? 8 : isMobile ? 10 : 12,
                    fontSize: isPhone ? 34 : isMobile ? 36 : isTablet ? 48 : 56,
                    lineHeight: 1,
                    letterSpacing: "-0.05em",
                  }}
                >
                  <LocalizedText text={stat.value} />
                </div>
              </div>
              <div
                className="about-stat-card-label type-body-strong"
                style={{
                  color: withThemeOpacity("text", 0.58),
                  fontSize: isPhone ? 14 : isMobile ? 13 : isTablet ? 15 : 17,
                }}
              >
                <span className="about-stat-card-badge" aria-hidden="true">
                  <Sparkles size={isMobile ? 10 : 11} strokeWidth={2.2} />
                </span>
                <LocalizedText text={stat.label} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
