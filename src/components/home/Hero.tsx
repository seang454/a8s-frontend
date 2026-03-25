import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Zap } from "lucide-react";
import { heroCards } from "../../data/homeData";
import { GuideMascot } from "./GuideMascot";
import { HeroCard } from "./HeroCard";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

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
      id="about"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 56,
        padding: "92px 88px 72px",
        position: "relative",
        overflow: "hidden",
        scrollMarginTop: 96,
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

      <div
        style={{
          flex: "1 1 56%",
          maxWidth: 820,
          zIndex: 1,
        }}
      >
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
            fontWeight: fontWeights.semibold,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.7s ease 0.1s, transform 0.7s ease 0.1s",
          }}
        >
          <Zap size={13} fill={brandColors.primary} /> Zero-config deployment platform
        </div>

        <div className="hero-headline-block">
          {["Push.", "Deploy.", "Done."].map((word, index) => (
            <div
              key={word}
              style={{
                ...typography.display,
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
              }}
            >
              {word}
            </div>
          ))}
        </div>

        <div className="hero-intro-row">
          <div
            className="guide-mascot-anchor"
            data-guide-anchor="hero"
            aria-hidden="true"
          />

          <div className="guide-mascot-inline-mobile">
            <GuideMascot
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? "translateY(0)" : "translateY(24px)",
                transition: "opacity 0.7s ease 0.58s, transform 0.7s ease 0.58s",
              }}
            />
          </div>

          <div
            className="hero-intro-copy"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.7s ease 0.64s, transform 0.7s ease 0.64s",
            }}
          >
            <p
              style={{
                color: themeColors.textMuted,
                ...typography.bodyLg,
                margin: "0 0 22px",
                maxWidth: "100%",
              }}
            >
              <strong
                style={{
                  fontWeight: fontWeights.extrabold,
                  display: "inline-block",
                  background: brandGradients.horizontal,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                A8S
              </strong>{" "}
              automates your entire pipeline from git push to production in
              under 20 seconds. Zero config. Intelligent rollback. Built for
              teams who ship.
            </p>

            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <button
                style={{
                  background: brandGradients.diagonal,
                  border: "none",
                  color: "white",
                  padding: "14px 28px",
                  borderRadius: 12,
                  ...typography.button,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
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
                Get Started <ArrowRight size={15} />
              </button>
              <button
                style={{
                  background: withThemeOpacity("surface", 0.72),
                  border: `1px solid ${themeColors.borderStrong}`,
                  color: themeColors.text,
                  padding: "14px 26px",
                  borderRadius: 12,
                  ...typography.button,
                  fontWeight: fontWeights.semibold,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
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
                  event.currentTarget.style.borderColor =
                    themeColors.borderStrong;
                  event.currentTarget.style.background = withThemeOpacity(
                    "surface",
                    0.72,
                  );
                  event.currentTarget.style.color = themeColors.text;
                }}
              >
                <BookOpen size={15} /> View Docs
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          flex: "1 1 46%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
          zIndex: 1,
          minHeight: 590,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateX(0)" : "translateX(60px)",
          transition: "opacity 0.9s ease 0.4s, transform 0.9s ease 0.4s",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: "16% 6% 12% 18%",
            borderRadius: 34,
            background: `radial-gradient(circle at 14% 18%, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), radial-gradient(circle at 84% 78%, ${withBrandOpacity("secondary", 0.18)} 0%, transparent 38%)`,
            filter: "blur(18px)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 560,
            height: 420,
            borderRadius: 32,
            border: `1px solid ${withThemeOpacity("text", 0.07)}`,
            background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.24)} 0%, transparent 100%)`,
            boxShadow: `0 34px 84px ${withThemeOpacity("shadow", 0.3)}`,
            transform: "translateY(16px) rotate(-4deg)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "relative",
            width: 560,
            height: 460,
          }}
        >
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
