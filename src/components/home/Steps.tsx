"use client";

import { useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useInView } from "../../hooks/useInView";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  brandGradients,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { getSectionTitleTypography } from "@/styles/typography";

export function Steps() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const { messages, steps } = useHomeI18n();
  const viewportWidth = useViewportWidth();
  const isTablet = viewportWidth < 900;
  const isMobile = viewportWidth < 640;
  const sectionPadding = isMobile
    ? "68px 20px 120px"
    : isTablet
      ? "74px 32px 138px"
      : "80px 80px 176px";

  return (
    <section className="home-section-frame a8s-section-lazy relative overflow-hidden"
      ref={sectionRef}
      style={{
        padding: sectionPadding,
      }}
    >
      <div className="absolute top-19 right-13 rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          width: isMobile ? 220 : 310,
          height: isMobile ? 220 : 310,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.08)} 0%, transparent 70%)`,
        }}
      />
      <p className="text-primary type-eyebrow text-center relative z-1"
        style={{
          margin: "0 auto 10px",
          maxWidth: isTablet ? "100%" : 560,
          opacity: inView ? 1 : 0,
          transform: inView ? "translate3d(0, 0, 0)" : "translate3d(0, 14px, 0)",
          transition: "opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <LocalizedText text={messages.stepsSection.eyebrow} />
      </p>
      <h2 className="text-content type-title text-center relative z-1"
        style={{
          ...getSectionTitleTypography(viewportWidth),
          margin: isMobile ? "0 auto 36px" : "0 auto 60px",
          maxWidth: isTablet ? "100%" : 560,
          opacity: inView ? 1 : 0,
          transform: inView ? "translate3d(0, 0, 0)" : "translate3d(0, 20px, 0)",
          transition: "opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.06s, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.06s",
        }}
      >
        <span
          style={{
            display: "block",
          }}
        >
          <LocalizedText text={messages.stepsSection.lead} />
        </span>
        <span className="bg-brand-gradient"
          style={{
            display: "block",
            marginTop: isMobile ? 4 : 6,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          <LocalizedText text={messages.stepsSection.accent} />
        </span>
      </h2>

      <div className="grid relative z-1 items-stretch"
        style={{
          gridTemplateColumns: isTablet ? "1fr" : "repeat(2, minmax(0, 1fr))",
          gap: isMobile ? 18 : 28,
        }}
      >
        {!isTablet ? (
          <div className="absolute top-0 bottom-0 w-px"
            style={{
              left: "50%",
              transform: "translateX(-50%)",
              background:
                `linear-gradient(180deg, transparent, ${withBrandOpacity("primary", 0.3)} 20%, ${withBrandOpacity("primary", 0.3)} 80%, transparent)`,
              opacity: inView ? 1 : 0,
              transition: "opacity 0.8s 0.3s",
            }}
          />
        ) : null}

        {steps.map((step, index) => (
          <div className="relative overflow-hidden flex items-start gap-4 cursor-default"
            key={step.num}
            onMouseEnter={() => setActiveStep(index)}
            onMouseLeave={() => setActiveStep(null)}
            style={{
              padding:
                isTablet
                  ? isMobile
                    ? "18px"
                    : "20px 22px"
                  : index % 2 === 0
                    ? "20px 44px 20px 20px"
                    : "20px 20px 20px 44px",
              borderRadius: "var(--radius-md)",
              background:
                activeStep === index
                  ? createGlassSurface({
                      angle: 156,
                      strongOpacity: 0.94,
                      surfaceOpacity: 0.86,
                      accentOpacity: 0.1,
                    })
                  : createGlassSurface({
                      angle: 156,
                      strongOpacity: 0.76,
                      surfaceOpacity: 0.48,
                      accentOpacity: 0.03,
                    }),
              border: activeStep === index
                ? `1px solid ${withBrandOpacity("primary", 0.5)}`
                : createGlassBorder(0.08),
              boxShadow:
                activeStep === index
                  ? `0 12px 28px ${withThemeOpacity("shadow", 0.14)}, inset 0 0 0 1px ${withBrandOpacity("primary", 0.1)}`
                  : createGlassShadow(0.06),
              minHeight: isTablet ? (isMobile ? 0 : 176) : 188,
              opacity: inView ? 1 : 0,
              transform: inView
                ? activeStep === index
                  ? "translate3d(0, -5px, 0)"
                  : "translate3d(0, 0, 0)"
                : `translate3d(${index % 2 === 0 ? -28 : 28}px, 0, 0)`,
              transition: `opacity 0.52s cubic-bezier(0.22, 1, 0.36, 1) ${index * 0.08}s, transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease`,
            }}
          >
            <div className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at 86% 100%, ${withBrandOpacity("primary", activeStep === index ? 0.22 : 0)} 0%, transparent 40%)`,
                transition: "background 0.3s ease",
              }}
            />
            <div className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at 18% 14%, ${withThemeOpacity("text", activeStep === index ? 0.06 : 0)} 0%, transparent 36%)`,
                transition: "background 0.3s ease",
              }}
            />

            <div className="relative z-1 flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center type-body-strong weight-black"
                style={{
                  background:
                    activeStep === index
                      ? brandGradients.diagonal
                      : withBrandOpacity("primary", 0.15),
                  border: `2px solid ${activeStep === index ? "transparent" : withBrandOpacity("primary", 0.4)}`,
                  color: activeStep === index ? "white" : brandColors.primary,
                  flexShrink: 0,
                  transition: "all 0.3s ease",
                  boxShadow:
                    activeStep === index
                      ? `0 4px 12px ${withBrandOpacity("primary", 0.24)}`
                      : "none",
                }}
              >
                {step.num}
              </div>
              <div>
                <h3 className="type-body-strong"
                  style={{
                    color:
                      activeStep === index
                        ? themeColors.text
                        : withThemeOpacity("text", 0.85),
                    margin: "0 0 8px",
                    transition: "color 0.2s",
                  }}
                >
                  <LocalizedText text={step.title} />
                </h3>
                <p className="text-soft type-card-description m-0"
                  style={{
                    lineHeight: 1.75,
                  }}
                >
                  <LocalizedText text={step.desc} />
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
