"use client";

import { useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { featureCardLayout } from "@/data/home/homeVisualData";
import { useInView } from "../../hooks/useInView";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { renderHomeIcon } from "./homeIcons";
import { createGlassBorder, createGlassShadow, createGlassSurface, mixWithTransparent, themeColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { getSectionTitleTypography } from "@/styles/typography";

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

function Features() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const [hovered, setHovered] = useState<number | null>(null);
  const { features, messages } = useHomeI18n();
  const viewportWidth = useViewportWidth();

  return (
    <section
      id="features"
      ref={sectionRef}
      className="features-section a8s-section-lazy"
      style={{ scrollMarginTop: 96 }}
    >
      <div className="text-center mb-13">
        <p className="text-primary type-eyebrow mb-2"
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? "translate3d(0, 0, 0)" : "translate3d(0, 14px, 0)",
            transition: "opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <LocalizedText text={messages.featuresSection.eyebrow} />
        </p>
        <h2 className="text-content type-title m-0"
          style={{
            ...getSectionTitleTypography(viewportWidth),
            opacity: inView ? 1 : 0,
            transform: inView ? "translate3d(0, 0, 0)" : "translate3d(0, 18px, 0)",
            transition: "opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.08s, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.08s",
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
                className="feature-card cursor-default"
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
                      ? "translate3d(0, -6px, 0)"
                      : "translate3d(0, 0, 0)"
                    : "translate3d(0, 24px, 0)",
                  transition: `opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1) ${index * 0.06}s, transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease`,
                  boxShadow:
                    hovered === index
                      ? `0 14px 30px ${withThemeOpacity("shadow", 0.14)}`
                      : createGlassShadow(0.08),
                }}
              >
                <div className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 80% 100%, ${withBrandOpacity("primary", hovered === index ? 0.24 : 0.14)} 0%, transparent 38%)`,
                  }}
                />
                <div className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 18% 16%, ${withThemeOpacity("text", 0.05)} 0%, transparent 34%)`,
                  }}
                />

                <div className="relative z-1 flex flex-col gap-4 h-full"
                >
                  <div className="flex items-start gap-4.5"
                  >
                    <div className="w-12 h-12 flex items-center justify-center"
                      style={{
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

                    <div className="min-w-0">
                      <h3 className="text-content type-card-title"
                        style={{
                          margin: "2px 0 10px",
                        }}
                      >
                        <LocalizedText text={title} />
                      </h3>
                      <p className="text-muted type-card-description m-0 max-w-105"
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

export { Features };
