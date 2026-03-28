"use client";

import { useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useInView } from "../../hooks/useInView";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { renderHomeIcon } from "./homeIcons";
import {
  brandColors,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";

const featureCardLayout = [
  { gridColumn: "1 / span 6", gridRow: "1", minHeight: 170 },
  { gridColumn: "7 / span 6", gridRow: "1", minHeight: 170 },
  { gridColumn: "1 / span 3", gridRow: "2", minHeight: 146 },
  { gridColumn: "4 / span 3", gridRow: "2", minHeight: 146 },
  { gridColumn: "7 / span 6", gridRow: "2", minHeight: 146 },
  { gridColumn: "1 / span 6", gridRow: "3", minHeight: 146 },
  { gridColumn: "7 / span 6", gridRow: "3", minHeight: 146 },
] as const;

function FeatureWaveBackground() {
  return (
    <svg
      className="features-wave"
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g
        className="features-wave-main"
        fill="none"
        strokeLinecap="round"
        stroke={withBrandOpacity("primary", 0.34)}
      >
        <path d="M-120 110 C 180 390, 520 430, 820 180 S 1310 0, 1720 250" strokeWidth="5" />
        <path d="M-120 185 C 210 455, 555 500, 860 255 S 1320 70, 1720 335" strokeWidth="4.5" />
        <path d="M-120 260 C 250 520, 590 565, 910 330 S 1350 155, 1720 430" strokeWidth="4" />
        <path d="M-120 340 C 270 590, 625 635, 950 415 S 1380 255, 1720 535" strokeWidth="4" />
      </g>
      <g
        className="features-wave-accent"
        fill="none"
        strokeLinecap="round"
        stroke={withBrandOpacity("primary", 0.12)}
      >
        <path d="M-120 95 C 170 360, 500 405, 800 165 S 1290 -10, 1720 220" strokeWidth="14" />
        <path d="M-120 310 C 250 555, 600 605, 930 390 S 1370 225, 1720 510" strokeWidth="12" />
      </g>
    </svg>
  );
}

export function Features() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const [hovered, setHovered] = useState<number | null>(null);
  const { features, messages } = useHomeI18n();

  return (
    <section
      id="features"
      ref={sectionRef}
      className="features-section"
      style={{ scrollMarginTop: 96 }}
    >
      <div style={{ textAlign: "center", marginBottom: 52 }}>
        <p
          style={{
            color: brandColors.primary,
            ...typography.eyebrow,
            marginBottom: 8,
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(16px)",
            transition: "opacity 0.6s, transform 0.6s",
          }}
        >
          <LocalizedText text={messages.featuresSection.eyebrow} />
        </p>
        <h2
          style={{
            color: themeColors.text,
            ...typography.title,
            margin: 0,
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s",
          }}
        >
          <LocalizedText text={messages.featuresSection.title} />
        </h2>
      </div>

      <div className="features-stage">
        <FeatureWaveBackground />

        <div className="features-grid">
          {features.map(({ id, iconKey, title, desc, color }, index) => {
            const layout = featureCardLayout[index];

            return (
              <div
                key={title}
                id={id}
                className="feature-card"
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  gridColumn: layout.gridColumn,
                  gridRow: layout.gridRow,
                  minHeight: layout.minHeight,
                  scrollMarginTop: 126,
                  background: createGlassSurface({
                    angle: 156,
                    strongOpacity: 0.95,
                    surfaceOpacity: 0.87,
                    accentOpacity: hovered === index ? 0.1 : 0.07,
                  }),
                  border: `1px solid ${hovered === index ? mixWithTransparent(color, 0.42) : themeColors.borderStrong}`,
                  opacity: inView ? 1 : 0,
                  transform: inView
                    ? hovered === index
                      ? "translateY(-8px)"
                      : "translateY(0)"
                    : "translateY(34px)",
                  transition: `opacity 0.55s ease ${index * 0.08}s, transform 0.35s ease, border-color 0.25s, box-shadow 0.3s`,
                  boxShadow:
                    hovered === index
                      ? `0 14px 30px ${withThemeOpacity("shadow", 0.14)}`
                      : createGlassShadow(0.08),
                  cursor: "default",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: `radial-gradient(circle at 80% 100%, ${withBrandOpacity("primary", hovered === index ? 0.24 : 0.14)} 0%, transparent 38%)`,
                    pointerEvents: "none",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: `radial-gradient(circle at 18% 16%, ${withThemeOpacity("text", 0.05)} 0%, transparent 34%)`,
                    pointerEvents: "none",
                  }}
                />

                <div
                  style={{
                    position: "relative",
                    zIndex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    height: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 18,
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        flexShrink: 0,
                        borderRadius: "var(--radius-md)",
                        background: createGlassSurface({
                          angle: 145,
                          strongOpacity: 0.82,
                          surfaceOpacity: 0.66,
                          accentOpacity: 0.12,
                        }),
                        border: hovered === index
                          ? `1px solid ${mixWithTransparent(color, 0.95)}`
                          : createGlassBorder(0.12),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "transform 0.3s, box-shadow 0.3s",
                        transform:
                          hovered === index
                            ? "translateY(-2px) scale(1.06)"
                            : "translateY(0) scale(1)",
                        boxShadow:
                          hovered === index
                            ? `0 0 14px ${mixWithTransparent(color, 0.14)}`
                            : "none",
                      }}
                    >
                      {renderHomeIcon(iconKey, { size: 22, color })}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          color: themeColors.text,
                          ...typography.cardTitle,
                          margin: "2px 0 10px",
                        }}
                      >
                        <LocalizedText text={title} />
                      </h3>
                      <p
                        style={{
                          color: themeColors.textMuted,
                          ...typography.caption,
                          margin: 0,
                          maxWidth: 420,
                        }}
                      >
                        <LocalizedText text={desc} />
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
