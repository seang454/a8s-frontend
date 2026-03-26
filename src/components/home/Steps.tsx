import { useRef, useState } from "react";
import { steps } from "../../data/homeData";
import { useInView } from "../../hooks/useInView";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

export function Steps() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const [activeStep, setActiveStep] = useState<number | null>(null);

  return (
    <section
      ref={sectionRef}
      style={{
        padding: "80px 80px 200px",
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
          width: 260,
          height: 260,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.08)} 0%, transparent 72%)`,
          filter: "blur(12px)",
          pointerEvents: "none",
        }}
      />
      <h2
        style={{
          color: themeColors.text,
          ...typography.title,
          margin: "0 0 60px",
          maxWidth: 380,
          position: "relative",
          zIndex: 1,
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(24px)",
          transition: "opacity 0.6s, transform 0.6s",
        }}
      >
        From push to production{" "}
        <span
          style={{
            background: brandGradients.horizontal,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          in four steps
        </span>
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2,1fr)",
          gap: 28,
          position: "relative",
          zIndex: 1,
        }}
      >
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
                index % 2 === 0 ? "20px 44px 20px 20px" : "20px 20px 20px 44px",
              borderRadius: "var(--radius-md)",
              background:
                activeStep === index
                  ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`
                  : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.18)} 0%, ${withThemeOpacity("surface", 0.1)} 100%)`,
              border: `1px solid ${activeStep === index ? withBrandOpacity("primary", 0.5) : withThemeOpacity("text", 0.05)}`,
              backdropFilter: activeStep === index ? "blur(18px)" : "blur(0px)",
              boxShadow:
                activeStep === index
                  ? `0 12px 28px ${withThemeOpacity("shadow", 0.14)}, inset 0 0 0 1px ${withBrandOpacity("primary", 0.1)}`
                  : `0 6px 16px ${withThemeOpacity("shadow", 0.06)}`,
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
                  {step.title}
                </h3>
                <p
                  style={{
                    color: themeColors.textSoft,
                    ...typography.bodySm,
                    lineHeight: 1.75,
                    margin: 0,
                  }}
                >
                  {step.desc}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
