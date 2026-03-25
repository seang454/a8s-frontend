import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Zap } from "lucide-react";
import { heroCards } from "../../data/homeData";
import { HeroCard } from "./HeroCard";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

export function Hero() {
  const [activeCard, setActiveCard] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setMounted(true), 100);

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setActiveCard((previous) => (previous + 1) % heroCards.length),
      3200,
    );

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        padding: "80px 80px 60px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -100,
          right: -100,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.2)} 0%, transparent 68%)`,
          animation: "orb-float-a 9s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -50,
          left: "20%",
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.13)} 0%, transparent 70%)`,
          animation: "orb-float-b 12s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "40%",
          left: "10%",
          width: 200,
          height: 200,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.07)} 0%, transparent 70%)`,
          animation: "orb-float-a 15s ease-in-out 2s infinite",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.03)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.03)} 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          pointerEvents: "none",
        }}
      />

      <div style={{ flex: 1, maxWidth: 560, zIndex: 1 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: withBrandOpacity("primary", 0.1),
            border: `1px solid ${withBrandOpacity("primary", 0.25)}`,
            borderRadius: 20,
            padding: "5px 14px",
            marginBottom: 28,
            fontSize: 13,
            color: brandColors.primary,
            fontWeight: 600,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.7s ease 0.1s, transform 0.7s ease 0.1s",
          }}
        >
          <Zap size={13} fill={brandColors.primary} /> Zero-config deployment platform
        </div>

        {["Push.", "Deploy.", "Done."].map((word, index) => (
          <div
            key={word}
            style={{
              fontFamily: "'Bebas Neue','Arial Black',sans-serif",
              fontSize: "clamp(72px,8vw,112px)",
              lineHeight: 0.95,
              letterSpacing: "-1px",
              display: "block",
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateX(0)" : "translateX(-40px)",
              transition: `opacity 0.7s ease ${0.2 + index * 0.12}s, transform 0.7s ease ${0.2 + index * 0.12}s`,
              ...(index < 2
                ? { color: themeColors.text }
                : {
                    background: brandGradients.horizontal,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }),
              marginBottom: index === 2 ? 28 : 0,
            }}
          >
            {word}
          </div>
        ))}

        <p
          style={{
            color: themeColors.textMuted,
            fontSize: 16,
            lineHeight: 1.75,
            margin: "0 0 36px",
            maxWidth: 440,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.7s ease 0.6s, transform 0.7s ease 0.6s",
          }}
        >
          <strong style={{ color: brandColors.primary }}>A8S</strong> automates your
          entire pipeline from git push to production in under 20 seconds. Zero
          config, intelligent rollback. Built for teams who ship.
        </p>

        <div
          style={{
            display: "flex",
            gap: 12,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.7s ease 0.75s, transform 0.7s ease 0.75s",
          }}
        >
          <button
            style={{
              background: brandGradients.diagonal,
              border: "none",
              color: "white",
              padding: "14px 28px",
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 10,
              boxShadow: `0 6px 24px ${withBrandOpacity("primary", 0.45)}`,
              transition: "transform 0.2s, box-shadow 0.2s",
              position: "relative",
              overflow: "hidden",
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.transform =
                "translateY(-3px) scale(1.02)";
              event.currentTarget.style.boxShadow =
                `0 14px 36px ${withBrandOpacity("primary", 0.6)}`;
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.transform = "translateY(0) scale(1)";
              event.currentTarget.style.boxShadow =
                `0 6px 24px ${withBrandOpacity("primary", 0.45)}`;
            }}
          >
            Get Started <ArrowRight size={16} />
          </button>
          <button
            style={{
              background: withThemeOpacity("surface", 0.72),
              border: `1px solid ${themeColors.borderStrong}`,
              color: themeColors.text,
              padding: "14px 28px",
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              transition: "all 0.2s",
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.borderColor = withBrandOpacity(
                "primary",
                0.4,
              );
              event.currentTarget.style.background = withBrandOpacity(
                "primary",
                0.06,
              );
              event.currentTarget.style.color = brandColors.primary;
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.borderColor = themeColors.borderStrong;
              event.currentTarget.style.background = withThemeOpacity(
                "surface",
                0.72,
              );
              event.currentTarget.style.color = themeColors.text;
            }}
          >
            <BookOpen size={16} /> View Docs
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
          zIndex: 1,
          minHeight: 460,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateX(0)" : "translateX(60px)",
          transition: "opacity 0.9s ease 0.4s, transform 0.9s ease 0.4s",
        }}
      >
        <div style={{ position: "relative", width: 360, height: 360 }}>
          {heroCards.map((card, index) => (
            <HeroCard
              key={card.id}
              card={card}
              index={index}
              activeIndex={activeCard}
              total={heroCards.length}
              onClick={() => setActiveCard(index)}
            />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -10,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: 8,
          }}
        >
          {heroCards.map((_, index) => (
            <button
              key={index}
              onClick={() => setActiveCard(index)}
              style={{
                width: index === activeCard ? 26 : 8,
                height: 8,
                borderRadius: 4,
                background:
                  index === activeCard
                    ? brandColors.primary
                    : themeColors.borderStrong,
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "all 0.4s ease",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
