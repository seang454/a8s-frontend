"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Zap } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useInView } from "@/hooks/useInView";
import { GuideMascot } from "./GuideMascot";
import { HeroCard } from "./HeroCard";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { typography } from "@/styles/typography";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { signInWithKeycloak } from "@/lib/auth-client";
import {
  setAuthUiErrorBanner,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
  setAuthUiRedirectTo,
} from "@/store/slices/auth-ui-slice";
import { useTransition } from "react";

type HeroProps = {
  showMascot?: boolean;
};

export function Hero({ showMascot = true }: HeroProps) {
  const lightweightDevMode = process.env.NODE_ENV === "development";
  const [activeCard, setActiveCard] = useState(0);
  const [mounted, setMounted] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const { heroCards, messages } = useHomeI18n();
  const heroInView = useInView(sectionRef, 0.2);
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 480;
  const isTablet = viewportWidth < 1100;
  const isMobile = viewportWidth < 720;
  const isNarrowTablet = viewportWidth < 900;
  const isCompactCard = viewportWidth < 640;
  const dispatch = useAppDispatch();
  const [isAuthActionPending, startAuthTransition] = useTransition();

  const heroVisible = mounted && heroInView;
  const heroPadding = isMobile
    ? isPhone
      ? "102px 16px 22px"
      : "106px 20px 24px"
    : isTablet
      ? isNarrowTablet
        ? "112px 24px 30px"
        : "116px 32px 32px"
      : viewportWidth < 1320
        ? "118px 48px 30px"
        : "120px 88px 34px";
  const heroHeadlineSize = isMobile
    ? "clamp(50px, 15vw, 74px)"
    : isTablet
      ? "clamp(64px, 10vw, 100px)"
      : "clamp(92px, 9.6vw, 146px)";
  const heroVisualWidth = isMobile
    ? Math.min(352, Math.max(248, viewportWidth - (isPhone ? 24 : 36)))
    : isTablet
      ? Math.min(
          isNarrowTablet ? 460 : 500,
          Math.max(320, viewportWidth - (isNarrowTablet ? 76 : 112)),
        )
      : 560;
  const heroVisualHeight = isMobile ? (isPhone ? 286 : 304) : isTablet ? 392 : 460;

  useEffect(() => {
    const timeout = window.setTimeout(() => setMounted(true), 100);

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!heroInView) {
      return;
    }

    const intervalMs = lightweightDevMode ? 5200 : 3200;
    let intervalId: number | null = null;

    const startRotation = () => {
      if (document.visibilityState !== "visible" || intervalId !== null) {
        return;
      }

      intervalId = window.setInterval(() => {
        setActiveCard((previous) => (previous + 1) % heroCards.length);
      }, intervalMs);
    };

    const stopRotation = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        startRotation();
        return;
      }

      stopRotation();
    };

    startRotation();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopRotation();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [heroCards.length, heroInView, lightweightDevMode]);

  const handleGetStarted = () => {
    startAuthTransition(async () => {
      const callbackURL = "/dashboard";
      dispatch(setAuthUiRedirectTo(callbackURL));
      dispatch(setAuthUiErrorBanner(null));
      dispatch(setAuthUiPostLoginSyncStatus("idle"));
      dispatch(setAuthUiFlowStatus("signing-in"));
      await signInWithKeycloak(callbackURL);
    });
  };

  const handleViewDocs = () => {
    window.open("http://doc.autonomous-istad.com/", "_blank", "noopener,noreferrer");
  };

  return (
    <section className="home-section-frame flex relative overflow-hidden"
      ref={sectionRef}
      id="about"
      style={{
        minHeight: isTablet ? "auto" : "100vh",
        flexDirection: isTablet ? "column" : "row",
        alignItems: isTablet ? "stretch" : "center",
        justifyContent: isTablet ? "flex-start" : "space-between",
        gap: isMobile ? 34 : isTablet ? 42 : 56,
        padding: heroPadding,
        scrollMarginTop: 96,
      }}
    >
      <div className="absolute pointer-events-none"
        style={{
          bottom: isMobile ? -16 : -22,
          left: "52%",
          width: isMobile ? 280 : isTablet ? 380 : 500,
          height: isMobile ? 74 : 94,
          transform: "translateX(-8%)",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.22)} 0%, ${withBrandOpacity("secondary", 0.12)} 38%, transparent 74%)`,
          filter: "blur(12px)",
        }}
      />

      <div className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.03)} 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          opacity: isMobile ? 0.72 : 1,
        }}
      />

      <div className="w-full grid z-1"
        style={{
          flex: isTablet ? "1 1 auto" : "1 1 56%",
          maxWidth: isTablet ? "100%" : 820,
          justifyItems: isTablet ? "center" : "start",
          textAlign: isTablet ? "center" : "left",
        }}
      >
        <div
          className={`${heroVisible ? "home-page-reveal is-visible" : "home-page-reveal"} inline-flex items-center gap-2 text-primary weight-semibold`}
          style={{
            background: withBrandOpacity("primary", 0.1),
            border: `1px solid ${withBrandOpacity("primary", 0.25)}`,
            borderRadius: "var(--radius-lg)",
            padding: isMobile ? "5px 12px" : "5px 14px",
            marginBottom: isMobile ? 22 : 28,
            fontSize: isMobile ? 12 : 13,
            ["--home-reveal-delay" as string]: "80ms",
          }}
        >
          <Zap size={13} fill={brandColors.primary} /> <LocalizedText text={messages.hero.badge} />
        </div>

        <h1
          className="hero-headline-block"
          style={{
            textAlign: isTablet ? "center" : "left",
          }}
        >
          {messages.hero.headline.map((word, index) => (
            <span
              key={word}
              className={`hero-headline-line hero-headline-line-${
                index === 0 ? "push" : index === 1 ? "deploy" : "done"
              }${heroVisible ? " is-visible" : ""}`}
              style={{
                ...typography.display,
                fontSize: heroHeadlineSize,
                lineHeight: 0.94,
                letterSpacing: isMobile ? "-2px" : "-3.6px",
                display: "block",
                position: "relative",
                width: "fit-content",
                maxWidth: "100%",
                margin: isTablet ? "0 auto" : "0",
                ["--hero-headline-delay" as string]: `${180 + index * 110}ms`,
                ...(index < 2 ? { color: themeColors.text } : {}),
              }}
            >
              <span
                className="hero-headline-word"
                style={
                  index < 2
                    ? undefined
                    : {
                        background: brandGradients.horizontal,
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }
                }
              >
                <LocalizedText text={word} />
              </span>
            </span>
          ))}
        </h1>

        <div className="hero-intro-row" style={{ justifyContent: isTablet ? "center" : "flex-start" }}>
          {showMascot ? (
            <>
              <div
                className="guide-mascot-anchor"
                data-guide-anchor="hero"
                aria-hidden="true"
              />

              <div
                className={`${heroVisible ? "home-page-reveal is-visible" : "home-page-reveal"} guide-mascot-inline-mobile`}
                style={{
                  ["--home-reveal-delay" as string]: "520ms",
                }}
              >
                <GuideMascot
                  greetingText={messages.hero.mascotGreeting}
                />
              </div>
            </>
          ) : null}

          <div
            className={`${heroVisible ? "home-page-reveal is-visible" : "home-page-reveal"} hero-intro-copy`}
            style={{
              ["--home-reveal-delay" as string]: "620ms",
            }}
          >
            <p className="text-muted type-body-lg max-w-full"
              style={{
                margin: "0 0 22px",
                fontSize: isMobile ? 15 : undefined,
                lineHeight: isMobile ? 1.7 : undefined,
              }}
            >
              <strong className="weight-extrabold inline-block bg-brand-gradient"
                lang="en"
                style={{
                  fontFamily:
                    "var(--font-body-latin), Arial, Helvetica, sans-serif",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                A8S
              </strong>{" "}
              <LocalizedText text={messages.hero.descriptionAfterBrand} />
            </p>

            <div className="flex flex-wrap items-center w-full"
              style={{
                gap: isMobile ? 10 : 12,
                justifyContent: isTablet ? "center" : "flex-start",
              }}
            >
              <button className="type-button cursor-pointer flex items-center justify-center gap-2.25 relative overflow-hidden"
                onClick={handleGetStarted}
                disabled={isAuthActionPending}
                style={{
                  background: brandGradients.diagonal,
                  border: "none",
                  color: "white",
                  padding: isMobile ? "12px 22px" : "14px 28px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: isMobile ? 13 : undefined,
                  width: isPhone ? "100%" : undefined,
                  boxShadow: `0 4px 14px ${withBrandOpacity("primary", 0.24)}`,
                  transition: "transform 0.2s, box-shadow 0.2s",
                  opacity: isAuthActionPending ? 0.8 : 1,
                }}
                onMouseEnter={(event) => {
                  if (isAuthActionPending) return;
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
                <LocalizedText text={messages.hero.getStarted} /> <ArrowRight size={15} />
              </button>
              <button className="text-content type-button weight-semibold cursor-pointer flex items-center justify-center gap-1.75"
                onClick={handleViewDocs}
                style={{
                  background: withThemeOpacity("surface", 0.72),
                  border: `1px solid ${themeColors.borderStrong}`,
                  padding: isMobile ? "12px 20px" : "14px 26px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: isMobile ? 13 : undefined,
                  width: isPhone ? "100%" : undefined,
                  transition: "all 0.2s",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.borderColor = withBrandOpacity(
                    "primary",
                    0.4,
                  );
                  event.currentTarget.style.background = withBrandOpacity(
                    "primary",
                    0.12,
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
                <BookOpen size={15} /> <LocalizedText text={messages.hero.viewDocs} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`${heroVisible ? "home-page-reveal is-visible" : "home-page-reveal"} w-full flex justify-center items-center relative z-1`}
        style={{
          flex: isTablet ? "1 1 auto" : "1 1 46%",
          minHeight: isMobile ? (isPhone ? 286 : 304) : isTablet ? 392 : 590,
          ["--home-reveal-delay" as string]: "360ms",
        }}
      >
        <div className="absolute pointer-events-none"
          style={{
            inset: isMobile
              ? "12% 2% 10% 8%"
              : isTablet
                ? "14% 4% 10% 12%"
                : "16% 6% 12% 18%",
            borderRadius: "var(--radius-2xl)",
            background: `radial-gradient(circle at 14% 18%, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), radial-gradient(circle at 84% 78%, ${withBrandOpacity("secondary", 0.18)} 0%, transparent 38%)`,
            filter: "blur(18px)",
          }}
        />
        <div className="relative max-w-full"
          style={{
            width: heroVisualWidth,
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
        <div className="absolute flex gap-2"
          style={{
            bottom: isPhone ? -4 : -10,
            left: "50%",
            transform: "translateX(-50%)",
          }}
        >
          {heroCards.map((_, index) => (
            <button className="h-2 cursor-pointer p-0"
              key={index}
              type="button"
              aria-label={`Show ${heroCards[index]?.title ?? "hero"} card`}
              aria-pressed={index === activeCard}
              onClick={() => setActiveCard(index)}
              style={{
                width: index === activeCard ? 26 : 8,
                borderRadius: "var(--radius-pill)",
                background:
                  index === activeCard
                    ? brandColors.primary
                    : themeColors.borderStrong,
                border: "none",
                transition: "all 0.4s ease",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
