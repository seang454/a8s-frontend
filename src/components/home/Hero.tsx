import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Zap } from "lucide-react";
import { heroCards } from "../../data/homeData";
import { GuideMascot } from "./GuideMascot";
import { HeroCard } from "./HeroCard";
import { useViewportWidth } from "@/hooks/useViewportWidth";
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
  const viewportWidth = useViewportWidth();
  const isTablet = viewportWidth < 1100;
  const isMobile = viewportWidth < 720;
  const isCompactCard = viewportWidth < 640;
  const heroPadding = isMobile
    ? "108px 20px 56px"
    : isTablet
      ? "116px 32px 64px"
      : viewportWidth < 1320
        ? "118px 48px 68px"
        : "120px 88px 72px";
  const heroHeadlineSize = isMobile
    ? "clamp(54px, 17vw, 78px)"
    : isTablet
      ? "clamp(70px, 11vw, 108px)"
      : "clamp(92px, 9.6vw, 146px)";
  const heroVisualWidth = isMobile
    ? Math.max(300, Math.min(360, viewportWidth - 40))
    : isTablet
      ? Math.max(380, Math.min(500, viewportWidth - 96))
      : 560;
  const heroVisualHeight = isMobile ? 332 : isTablet ? 404 : 460;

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
        minHeight: isTablet ? "auto" : "100vh",
        display: "flex",
        flexDirection: isTablet ? "column" : "row",
        alignItems: isTablet ? "stretch" : "center",
        justifyContent: isTablet ? "flex-start" : "space-between",
        gap: isMobile ? 34 : isTablet ? 42 : 56,
        padding: heroPadding,
        position: "relative",
        overflow: "hidden",
        scrollMarginTop: 96,
      }}
    >
      <div
        style={{
          position: "absolute",
          bottom: isMobile ? -168 : isTablet ? -196 : -240,
          left: isMobile ? "-12%" : isTablet ? "0%" : "12%",
          width: isMobile ? "122%" : isTablet ? "104%" : "76%",
          height: isMobile ? 236 : isTablet ? 286 : 360,
          borderRadius: "50%",
          border: `${isMobile ? 10 : 16}px solid ${withBrandOpacity("primary", 0.2)}`,
          borderTopColor: "transparent",
          borderLeftColor: withBrandOpacity("secondary", 0.14),
          borderRightColor: withBrandOpacity("primary", 0.16),
          borderBottomColor: withBrandOpacity("primary", 0.34),
          opacity: 0.95,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: isMobile ? -16 : -22,
          left: "52%",
          width: isMobile ? 280 : isTablet ? 380 : 500,
          height: isMobile ? 74 : 94,
          transform: "translateX(-8%)",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.22)} 0%, ${withBrandOpacity("secondary", 0.12)} 38%, transparent 74%)`,
          filter: "blur(24px)",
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
          opacity: isMobile ? 0.72 : 1,
        }}
      />

      <div
        style={{
          flex: isTablet ? "1 1 auto" : "1 1 56%",
          maxWidth: isTablet ? "100%" : 820,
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
            borderRadius: "var(--radius-lg)",
            padding: isMobile ? "5px 12px" : "5px 14px",
            marginBottom: isMobile ? 22 : 28,
            fontSize: isMobile ? 12 : 13,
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
                fontSize: heroHeadlineSize,
                lineHeight: 0.94,
                letterSpacing: isMobile ? "-2px" : "-3.6px",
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
              greetingText="Hi!"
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
                fontSize: isMobile ? 15 : undefined,
                lineHeight: isMobile ? 1.7 : undefined,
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
                gap: isMobile ? 10 : 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <button
                style={{
                  background: brandGradients.diagonal,
                  border: "none",
                  color: "white",
                  padding: isMobile ? "12px 22px" : "14px 28px",
                  borderRadius: "var(--radius-sm)",
                  ...typography.button,
                  fontSize: isMobile ? 13 : undefined,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  boxShadow: `0 4px 14px ${withBrandOpacity("primary", 0.24)}`,
                  transition: "transform 0.2s, box-shadow 0.2s",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform =
                    "translateY(-3px) scale(1.02)";
                  event.currentTarget.style.boxShadow =
                    `0 8px 18px ${withBrandOpacity("primary", 0.32)}`;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform = "translateY(0) scale(1)";
                  event.currentTarget.style.boxShadow =
                    `0 4px 14px ${withBrandOpacity("primary", 0.24)}`;
                }}
              >
                Get Started <ArrowRight size={15} />
              </button>
              <button
                style={{
                  background: withThemeOpacity("surface", 0.72),
                  border: `1px solid ${themeColors.borderStrong}`,
                  color: themeColors.text,
                  padding: isMobile ? "12px 20px" : "14px 26px",
                  borderRadius: "var(--radius-sm)",
                  ...typography.button,
                  fontSize: isMobile ? 13 : undefined,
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
          flex: isTablet ? "1 1 auto" : "1 1 46%",
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
          zIndex: 1,
          minHeight: isMobile ? 320 : isTablet ? 404 : 590,
          opacity: mounted ? 1 : 0,
          transform: mounted
            ? "translateX(0)"
            : isTablet
              ? "translateY(48px)"
              : "translateX(60px)",
          transition: "opacity 0.9s ease 0.4s, transform 0.9s ease 0.4s",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: isMobile
              ? "12% 2% 10% 8%"
              : isTablet
                ? "14% 4% 10% 12%"
                : "16% 6% 12% 18%",
            borderRadius: "var(--radius-2xl)",
            background: `radial-gradient(circle at 14% 18%, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), radial-gradient(circle at 84% 78%, ${withBrandOpacity("secondary", 0.18)} 0%, transparent 38%)`,
            filter: "blur(18px)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "relative",
            width: heroVisualWidth,
            maxWidth: "100%",
            height: heroVisualHeight,
          }}
        >
          {heroCards.map((card, index) => (
            <HeroCard
              key={card.id}
              card={card}
              index={index}
              activeIndex={activeCard}
              total={heroCards.length}
              compact={isCompactCard}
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
                borderRadius: "var(--radius-pill)",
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
