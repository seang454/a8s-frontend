import { useRef, useState } from "react";
import { features } from "../../data/homeData";
import { useInView } from "../../hooks/useInView";
import {
  brandColors,
  mixWithTransparent,
  themeColors,
  withThemeOpacity,
} from "@/styles/colors";

export function Features() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section ref={sectionRef} style={{ padding: "80px 80px" }}>
      <div style={{ textAlign: "center", marginBottom: 52 }}>
        <p
          style={{
            color: brandColors.primary,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 2.5,
            textTransform: "uppercase",
            marginBottom: 8,
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(16px)",
            transition: "opacity 0.6s, transform 0.6s",
          }}
        >
          Features
        </p>
        <h2
          style={{
            color: themeColors.text,
            fontSize: 32,
            fontWeight: 700,
            margin: 0,
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s",
          }}
        >
          Everything you need to ship
        </h2>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
          gap: 20,
        }}
      >
        {features.map(({ Icon, title, desc, color }, index) => (
          <div
            key={title}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            style={{
              background:
                hovered === index
                  ? withThemeOpacity("surfaceStrong", 0.95)
                  : withThemeOpacity("surface", 0.8),
              border: `1px solid ${hovered === index ? mixWithTransparent(color, 0.33) : themeColors.border}`,
              borderRadius: 18,
              padding: "26px",
              opacity: inView ? 1 : 0,
              transform: inView
                ? hovered === index
                  ? "translateY(-6px) scale(1.01)"
                  : "translateY(0)"
                : "translateY(36px)",
              transition: `opacity 0.55s ease ${index * 0.08}s, transform 0.35s ease, border-color 0.25s, box-shadow 0.3s`,
              boxShadow:
                hovered === index
                  ? `0 20px 48px rgba(0,0,0,0.5), 0 0 0 1px ${mixWithTransparent(color, 0.13)}`
                  : "none",
              cursor: "default",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: mixWithTransparent(color, 0.09),
                  border: `1px solid ${mixWithTransparent(color, 0.21)}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "transform 0.3s, box-shadow 0.3s",
                  transform:
                    hovered === index
                      ? "rotate(-4deg) scale(1.1)"
                      : "rotate(0deg) scale(1)",
                  boxShadow:
                    hovered === index
                      ? `0 0 20px ${mixWithTransparent(color, 0.25)}`
                      : "none",
                }}
              >
                <Icon size={21} color={color} />
              </div>
              <h3
                style={{
                  color: themeColors.text,
                  fontSize: 16,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                {title}
              </h3>
            </div>
            <p
              style={{
                color: themeColors.textSoft,
                fontSize: 13,
                lineHeight: 1.75,
                margin: 0,
              }}
            >
              {desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
