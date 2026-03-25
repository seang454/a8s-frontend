import Image from "next/image";
import { useRef } from "react";
import { techStack } from "../../data/homeData";
import { useInView } from "../../hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

export function TechStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const { theme } = useTheme();
  const items = [...techStack, ...techStack, ...techStack];

  return (
    <section
      ref={sectionRef}
      style={{ padding: "80px 0", textAlign: "center", overflow: "hidden" }}
    >
      <div style={{ padding: "0 80px", marginBottom: 48 }}>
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
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: 2.5,
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            The Technology
          </p>
          <h2
            style={{
              color: themeColors.text,
              fontSize: 30,
              fontWeight: 700,
              margin: 0,
            }}
          >
            Support to Deploy
          </h2>
        </div>
      </div>

      <div style={{ position: "relative" }}>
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
                  borderRadius: 16,
                  background: withThemeOpacity("text", 0.04),
                  border: `1px solid ${themeColors.border}`,
                  transition:
                    "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform =
                    "translateY(-8px) scale(1.1)";
                  event.currentTarget.style.boxShadow =
                    `0 14px 32px ${withBrandOpacity("primary", 0.3)}`;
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
                    theme === "light"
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
                  fontSize: 12,
                  color: themeColors.textSoft,
                  fontWeight: 500,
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
