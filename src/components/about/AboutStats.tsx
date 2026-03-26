"use client";

import { useRef } from "react";
import { Sparkles } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { impactStats } from "@/data/aboutData";
import { useInView } from "@/hooks/useInView";
import {
  brandGradients,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

export function AboutStats() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, 0.18);

  return (
    <section
      ref={sectionRef}
      style={{
        marginTop: isMobile ? 68 : 108,
        paddingTop: isMobile ? 8 : 12,
        paddingBottom: isMobile ? 76 : 128,
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: "0 auto",
          display: "grid",
          gap: isMobile ? 52 : 72,
        }}
      >
        <div
          className={inView ? "about-page-reveal is-visible" : "about-page-reveal"}
          style={{
            maxWidth: 760,
            margin: "0 auto",
            textAlign: "center",
            ["--about-reveal-delay" as string]: "40ms",
          }}
        >
          <h2
            style={{
              margin: 0,
              background: brandGradients.diagonal,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              ...typography.title,
              fontSize: isMobile ? 34 : 52,
              lineHeight: isMobile ? 1.02 : 0.98,
              letterSpacing: "-0.05em",
              fontWeight: fontWeights.black,
            }}
          >
            <LocalizedText text="Hey There! We're A8S" />
          </h2>
          <p
            style={{
              margin: isMobile ? "14px auto 0" : "18px auto 0",
              maxWidth: 720,
              color: withThemeOpacity("text", 0.58),
              ...typography.body,
              fontSize: isMobile ? 15 : 17,
              lineHeight: 1.65,
            }}
          >
            <LocalizedText text="the next generation of cloud-native development. We believe that developers should spend their time building world-changing applications, not wrestling with infrastructure. Our platform bridges the gap between code and production, providing a fully automated, self-service environment that empowers teams to deploy with confidence and scale without limits." />
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile
              ? "repeat(2, minmax(0, 1fr))"
              : "repeat(4, minmax(0, 1fr))",
            gap: isMobile ? 12 : 18,
          }}
        >
          {impactStats.map((stat, index) => (
            <div
              key={stat.label}
              className={
                inView
                  ? "about-page-reveal about-stat-card is-visible"
                  : "about-page-reveal about-stat-card"
              }
              style={{
                minHeight: isMobile ? 132 : 176,
                padding: isMobile ? "18px 12px" : "24px 20px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
                background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withThemeOpacity("surface", 0.88)} 100%)`,
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                ["--about-reveal-delay" as string]: `${120 + index * 90}ms`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <div
                  className="about-stat-card-top"
                  style={{ width: "100%" }}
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
                  className="about-stat-card-value"
                  style={{
                    marginTop: isMobile ? 14 : 18,
                    marginBottom: isMobile ? 10 : 12,
                    ...typography.title,
                    fontSize: isMobile ? 36 : 56,
                    lineHeight: 1,
                    letterSpacing: "-0.05em",
                  }}
                >
                  <LocalizedText text={stat.value} />
                </div>
              </div>
              <div
                className="about-stat-card-label"
                style={{
                  color: withThemeOpacity("text", 0.58),
                  ...typography.bodyStrong,
                  fontSize: isMobile ? 13 : 17,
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
