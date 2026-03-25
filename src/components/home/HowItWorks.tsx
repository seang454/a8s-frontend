import { useEffect, useRef, useState } from "react";
import { useInView } from "../../hooks/useInView";
import {
  brandColors,
  brandGradients,
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, 0.2);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) {
      return;
    }

    const intervalId = window.setInterval(
      () => setStep((currentStep) => (currentStep + 1) % 4),
      1200,
    );

    return () => window.clearInterval(intervalId);
  }, [inView]);

  const nodes = [
    { label: "Your Repository", color: "#3b82f6" },
    { label: "A8S", color: brandColors.primary },
    { label: "Deploy", color: brandColors.primary },
  ];

  const versions = ["Public:v2", "Public:v1", "Public:v3"];

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      style={{ padding: "80px 80px", textAlign: "center", scrollMarginTop: 96 }}
    >
      <p
        style={{
          color: brandColors.primary,
          ...typography.eyebrow,
          marginBottom: 8,
          opacity: inView ? 1 : 0,
          transition: "opacity 0.6s",
        }}
      >
        Architecture
      </p>
      <h2
        style={{
          color: themeColors.text,
          ...typography.title,
          margin: "0 0 48px",
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s",
        }}
      >
        How A8S work?
      </h2>

      <div
        style={{
          background: withThemeOpacity("surface", 0.95),
          border: `1px solid ${withBrandOpacity("primary", 0.15)}`,
          borderRadius: "var(--radius-xl)",
          padding: "60px 40px",
          position: "relative",
          overflow: "hidden",
          opacity: inView ? 1 : 0,
          transform: inView ? "scale(1)" : "scale(0.97)",
          transition: "opacity 0.7s 0.2s, transform 0.7s 0.2s",
        }}
      >
        <div
          style={{
            position: "absolute",
            bottom: -80,
            right: "25%",
            width: 360,
            height: 360,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 70%)`,
            pointerEvents: "none",
            animation: "orb-float-b 8s ease-in-out infinite",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0,
            position: "relative",
            zIndex: 1,
          }}
        >
          {nodes.map((node, index) => (
            <div
              key={node.label}
              style={{ display: "flex", alignItems: "center" }}
            >
              <div
                style={{
                  padding: index === 0 ? "12px 24px" : "10px 20px",
                  borderRadius: "var(--radius-sm)",
                  background: mixWithTransparent(node.color, 0.09),
                  border: `2px solid ${step >= index ? node.color : mixWithTransparent(node.color, 0.27)}`,
                  color: step >= index ? node.color : mixWithTransparent(node.color, 0.53),
                  fontSize: index === 0 ? 15 : 14,
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  boxShadow:
                    step >= index
                      ? `0 0 12px ${mixWithTransparent(node.color, 0.14)}`
                      : "none",
                  transition: "all 0.5s ease",
                  transform: step === index ? "scale(1.05)" : "scale(1)",
                }}
              >
                {node.label}
              </div>
              {index < nodes.length - 1 && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "0 8px",
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 2,
                      background:
                        step > index
                          ? brandColors.primary
                          : withBrandOpacity("primary", 0.2),
                      transition: "background 0.5s ease",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    {step > index && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: `linear-gradient(90deg, transparent, ${brandColors.primary}, transparent)`,
                          animation: "beam 1.2s ease infinite",
                        }}
                      />
                    )}
                  </div>
                  <div
                    style={{
                      borderLeft: "8px solid",
                      borderTop: "5px solid transparent",
                      borderBottom: "5px solid transparent",
                      borderLeftColor:
                        step > index
                          ? withBrandOpacity("primary", 0.8)
                          : withBrandOpacity("primary", 0.2),
                      transition: "border-left-color 0.5s",
                    }}
                  />
                </div>
              )}
            </div>
          ))}
          <div
            style={{ display: "flex", alignItems: "center", padding: "0 8px" }}
          >
            <div
              style={{
                width: 40,
                height: 2,
                background:
                  step >= 3
                    ? brandColors.primary
                    : withBrandOpacity("primary", 0.2),
                transition: "background 0.5s ease",
              }}
            />
            <div
              style={{
                borderLeft: "8px solid",
                borderTop: "5px solid transparent",
                borderBottom: "5px solid transparent",
                borderLeftColor:
                  step >= 3
                    ? withBrandOpacity("primary", 0.8)
                    : withBrandOpacity("primary", 0.2),
                transition: "border-left-color 0.5s",
              }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {versions.map((version, index) => (
              <div
                key={version}
                style={{
                  padding: "8px 18px",
                  borderRadius: "var(--radius-sm)",
                  background:
                    index === 0
                      ? brandGradients.diagonal
                      : withBrandOpacity("primary", 0.12),
                  border: `1px solid ${withBrandOpacity("primary", 0.4)}`,
                  color: index === 0 ? themeColors.text : brandColors.primary,
                  fontSize: 13,
                  fontWeight: 700,
                  boxShadow:
                    index === 0 && step >= 3
                      ? `0 4px 12px ${withBrandOpacity("primary", 0.22)}`
                      : "none",
                  transition: "all 0.4s ease",
                  opacity: step >= 3 ? 1 : 0.3,
                  transform: step >= 3 ? "translateX(0)" : "translateX(20px)",
                }}
              >
                {version}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
