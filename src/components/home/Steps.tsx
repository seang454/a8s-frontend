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
import { fontWeights, typography } from "@/styles/typography";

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
    <section
      ref={sectionRef}
      style={{
        padding: sectionPadding,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 76,
          right: 52,
          width: isMobile ? 180 : 260,
          height: isMobile ? 180 : 260,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.08)} 0%, transparent 72%)`,
          filter: "blur(12px)",
          pointerEvents: "none",
        }}
      />
      <p
        style={{
          color: brandColors.primary,
          ...typography.eyebrow,
          margin: "0 auto 10px",
          maxWidth: isTablet ? "100%" : 560,
          textAlign: "center",
          position: "relative",
          zIndex: 1,
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(16px)",
          transition: "opacity 0.6s, transform 0.6s",
        }}
      >
        <LocalizedText text={messages.stepsSection.eyebrow} />
      </p>
      <h2
        style={{
          color: themeColors.text,
          ...typography.title,
          margin: isMobile ? "0 auto 36px" : "0 auto 60px",
          maxWidth: isTablet ? "100%" : 560,
          textAlign: "center",
          position: "relative",
          zIndex: 1,
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(24px)",
          transition: "opacity 0.6s, transform 0.6s",
        }}
      >
        <LocalizedText text={messages.stepsSection.lead} />{" "}
        <span
          style={{
            background: brandGradients.horizontal,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          <LocalizedText text={messages.stepsSection.accent} />
        </span>
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isTablet ? "1fr" : "repeat(2, minmax(0, 1fr))",
          gap: isMobile ? 18 : 28,
          position: "relative",
          zIndex: 1,
          alignItems: "stretch",
        }}
      >
        {!isTablet ? (
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: 1,
              transform: "translateX(-50%)",
              background:
                `linear-gradient(180deg, transparent, ${withBrandOpacity("primary", 0.3)} 20%, ${withBrandOpacity("primary", 0.3)} 80%, transparent)`,
              opacity: inView ? 1 : 0,
              transition: "opacity 0.8s 0.3s",
            }}
          />
        ) : null}

        {steps.map((step, index) => (
          <div
            key={step.num}
            onMouseEnter={() => setActiveStep(index)}
            onMouseLeave={() => setActiveStep(null)}
            style={{
              position: "relative",
              overflow: "hidden",
              display: "flex",
              alignItems: "flex-start",
              gap: 16,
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
              backdropFilter: activeStep === index ? "blur(18px)" : "blur(0px)",
              boxShadow:
                activeStep === index
                  ? `0 12px 28px ${withThemeOpacity("shadow", 0.14)}, inset 0 0 0 1px ${withBrandOpacity("primary", 0.1)}`
                  : createGlassShadow(0.06),
              minHeight: isTablet ? (isMobile ? 0 : 176) : 188,
              opacity: inView ? 1 : 0,
              transform: inView
                ? activeStep === index
                  ? "translateY(-6px)"
                  : "translateX(0)"
                : `translateX(${index % 2 === 0 ? -40 : 40}px)`,
              transition: `opacity 0.65s ease ${index * 0.13}s, transform 0.35s ease, background 0.3s, border-color 0.3s, box-shadow 0.3s, backdrop-filter 0.3s`,
              cursor: "default",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `radial-gradient(circle at 86% 100%, ${withBrandOpacity("primary", activeStep === index ? 0.22 : 0)} 0%, transparent 40%)`,
                pointerEvents: "none",
                transition: "background 0.3s ease",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `radial-gradient(circle at 18% 14%, ${withThemeOpacity("text", activeStep === index ? 0.06 : 0)} 0%, transparent 36%)`,
                pointerEvents: "none",
                transition: "background 0.3s ease",
              }}
            />

            <div
              style={{
                position: "relative",
                zIndex: 1,
                display: "flex",
                alignItems: "flex-start",
                gap: 16,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background:
                    activeStep === index
                      ? brandGradients.diagonal
                      : withBrandOpacity("primary", 0.15),
                  border: `2px solid ${activeStep === index ? "transparent" : withBrandOpacity("primary", 0.4)}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...typography.bodyStrong,
                  fontWeight: fontWeights.black,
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
                <h3
                  style={{
                    color:
                      activeStep === index
                        ? themeColors.text
                        : withThemeOpacity("text", 0.85),
                    ...typography.bodyStrong,
                    margin: "0 0 8px",
                    transition: "color 0.2s",
                  }}
                >
                  <LocalizedText text={step.title} />
                </h3>
                <p
                  style={{
                    color: themeColors.textSoft,
                    ...typography.bodySm,
                    lineHeight: 1.75,
                    fontSize: isMobile ? 13 : undefined,
                    margin: 0,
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
