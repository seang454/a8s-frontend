import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { techStack } from "../../data/homeData";
import { useInView } from "../../hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";

export function TechStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const { theme } = useTheme();
  const [themeAssetsReady, setThemeAssetsReady] = useState(false);
  const items = [...techStack, ...techStack, ...techStack];

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setThemeAssetsReady(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <section
      ref={sectionRef}
      style={{
        padding: "84px 0",
        textAlign: "center",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 44,
          left: "-4%",
          width: 260,
          height: 260,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.09)} 0%, transparent 72%)`,
          filter: "blur(10px)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: "-2%",
          bottom: 8,
          width: 280,
          height: 280,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.07)} 0%, transparent 74%)`,
          filter: "blur(12px)",
          pointerEvents: "none",
        }}
      />
      <div style={{ padding: "0 80px", marginBottom: 48, position: "relative", zIndex: 1 }}>
        <div
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s ease, transform 0.6s ease",
          }}
        >
          <p
            style={{
              color: brandColors.primary,
              ...typography.eyebrow,
              marginBottom: 8,
            }}
          >
            The Technology
          </p>
          <h2
            style={{
              color: themeColors.text,
              ...typography.title,
              margin: 0,
            }}
          >
            Support to Deploy
          </h2>
        </div>
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 160,
            zIndex: 2,
            background: `linear-gradient(90deg, ${themeColors.background}, transparent)`,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            width: 160,
            zIndex: 2,
            background: `linear-gradient(270deg, ${themeColors.background}, transparent)`,
            pointerEvents: "none",
          }}
        />
        <div className="marquee-track">
          {items.map((item, index) => (
            <div
              key={`${item.name}-${index}`}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <div
                className="tech-icon"
                style={{
                  padding: 14,
                  borderRadius: "var(--radius-md)",
                  background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.42)} 0%, ${withThemeOpacity("surface", 0.26)} 100%)`,
                  border: `1px solid ${themeColors.border}`,
                  transition:
                    "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform =
                    "translateY(-8px) scale(1.1)";
                  event.currentTarget.style.boxShadow =
                    `0 8px 18px ${withBrandOpacity("primary", 0.16)}`;
                  event.currentTarget.style.borderColor =
                    withBrandOpacity("primary", 0.5);
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform =
                    "translateY(0) scale(1)";
                  event.currentTarget.style.boxShadow = "none";
                  event.currentTarget.style.borderColor = themeColors.border;
                }}
              >
                <Image
                  src={
                    !themeAssetsReady
                      ? item.src
                      : theme === "light"
                      ? item.lightSrc ?? item.src
                      : item.darkSrc ?? item.src
                  }
                  alt={`${item.name} logo`}
                  width={44}
                  height={44}
                  sizes="44px"
                  style={{
                    width: 44,
                    height: 44,
                    objectFit: "contain",
                  }}
                />
              </div>
              <span
                style={{
                  ...typography.caption,
                  fontSize: 12,
                  color: themeColors.textSoft,
                }}
              >
                {item.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
