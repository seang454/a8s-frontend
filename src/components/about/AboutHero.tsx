"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Users } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useInView } from "@/hooks/useInView";
import { useLocale } from "@/hooks/useLocale";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { brandColors, themeColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import { AboutHeroMemberCard } from "./AboutHeroMemberCard";
import { AboutHeroSpotlightPanel } from "./AboutHeroSpotlightPanel";
import { AboutHeroStyles } from "./AboutHeroStyles";

export function AboutHero() {
  const { about } = useAboutI18n();
  const { locale } = useLocale();
  const spotlightMembers = about.spotlightMembers;
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 640;
  const isCompactTablet = viewportWidth < 900;
  const isTablet = viewportWidth < 1024;
  const isCompactDesktop = viewportWidth < 1280;
  const isKhmer = locale === "KH";
  const total = spotlightMembers.length;
  const [activeMemberIndex, setActiveMemberIndex] = useState<number | null>(null);
  const [closingMemberIndex, setClosingMemberIndex] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const ignoreScrollCloseUntilRef = useRef(0);
  const ignoreCloseUntilRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const closeTimeoutRef = useRef<number | null>(null);
  const heroInView = useInView(sectionRef, 0.18);
  const visibleMemberIndex =
    activeMemberIndex !== null ? activeMemberIndex : closingMemberIndex;
  const activeMember =
    activeMemberIndex === null
      ? null
      : (spotlightMembers[
          Math.min(Math.max(activeMemberIndex, 0), spotlightMembers.length - 1)
        ] ?? null);
  const spotlightMember =
    visibleMemberIndex === null
      ? null
      : (spotlightMembers[
          Math.min(Math.max(visibleMemberIndex, 0), spotlightMembers.length - 1)
        ] ?? null);
  const isSpotlightClosing =
    activeMemberIndex === null && closingMemberIndex !== null;
  const hasVisibleSpotlight = spotlightMember !== null;

  const clearCloseTimeout = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const requestCloseSpotlight = useCallback(() => {
    if (visibleMemberIndex === null || isSpotlightClosing) {
      return;
    }

    if (performance.now() < ignoreCloseUntilRef.current) {
      return;
    }

    clearCloseTimeout();
    setActiveMemberIndex(null);
    setClosingMemberIndex(visibleMemberIndex);
    closeTimeoutRef.current = window.setTimeout(() => {
      setClosingMemberIndex(null);
      closeTimeoutRef.current = null;
    }, 320);
  }, [clearCloseTimeout, isSpotlightClosing, visibleMemberIndex]);

  const handleSelectMember = useCallback((index: number) => {
    if (activeMemberIndex === index && !isSpotlightClosing) {
      requestCloseSpotlight();
      return;
    }

    clearCloseTimeout();
    ignoreCloseUntilRef.current = performance.now() + 180;
    setClosingMemberIndex(null);
    setActiveMemberIndex(index);
  }, [
    activeMemberIndex,
    clearCloseTimeout,
    isSpotlightClosing,
    requestCloseSpotlight,
  ]);

  useEffect(() => {
    return () => {
      clearCloseTimeout();
    };
  }, [clearCloseTimeout]);

  useEffect(() => {
    if (!activeMember) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    lastScrollYRef.current = window.scrollY;
    ignoreScrollCloseUntilRef.current =
      performance.now() + (prefersReducedMotion ? 160 : 950);
  }, [activeMember]);

  useEffect(() => {
    if (!activeMember) {
      return;
    }

    const handleScroll = () => {
      const nextScrollY = window.scrollY;

      if (performance.now() < ignoreScrollCloseUntilRef.current) {
        lastScrollYRef.current = nextScrollY;
        return;
      }

      if (nextScrollY > lastScrollYRef.current + 8) {
        requestCloseSpotlight();
      }

      lastScrollYRef.current = nextScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [activeMember, requestCloseSpotlight]);

  useEffect(() => {
    if (!isTablet || hasVisibleSpotlight) {
      return;
    }

    const stripNode = stripRef.current;

    if (!stripNode) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      return;
    }

    const getMaxScroll = () =>
      Math.max(0, stripNode.scrollWidth - stripNode.clientWidth);

    if (getMaxScroll() < 18) {
      return;
    }

    let frameId = 0;
    let resumeTimeoutId = 0;
    let lastTimestamp = 0;
    const speed = isMobile ? 0.048 : 0.038;

    const clearResumeTimeout = () => {
      if (resumeTimeoutId) {
        window.clearTimeout(resumeTimeoutId);
        resumeTimeoutId = 0;
      }
    };

    const startAutoScroll = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      lastTimestamp = 0;

      const step = (timestamp: number) => {
        const maxScroll = getMaxScroll();

        if (maxScroll < 18) {
          frameId = window.requestAnimationFrame(step);
          return;
        }

        if (!lastTimestamp) {
          lastTimestamp = timestamp;
        }

        const delta = timestamp - lastTimestamp;
        lastTimestamp = timestamp;

        let nextScrollLeft = stripNode.scrollLeft + delta * speed;

        if (nextScrollLeft >= maxScroll) {
          nextScrollLeft = 0;
        }

        stripNode.scrollLeft = nextScrollLeft;
        frameId = window.requestAnimationFrame(step);
      };

      frameId = window.requestAnimationFrame(step);
    };

    const pauseAutoScroll = (duration = 2200) => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }

      clearResumeTimeout();
      resumeTimeoutId = window.setTimeout(() => {
        startAutoScroll();
      }, duration);
    };

    const handleManualScroll = () => {
      pauseAutoScroll();
    };

    stripNode.addEventListener("pointerdown", handleManualScroll, {
      passive: true,
    });
    stripNode.addEventListener("wheel", handleManualScroll, { passive: true });
    stripNode.addEventListener("touchstart", handleManualScroll, {
      passive: true,
    });
    resumeTimeoutId = window.setTimeout(() => {
      startAutoScroll();
    }, 1100);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      clearResumeTimeout();
      stripNode.removeEventListener("pointerdown", handleManualScroll);
      stripNode.removeEventListener("wheel", handleManualScroll);
      stripNode.removeEventListener("touchstart", handleManualScroll);
    };
  }, [hasVisibleSpotlight, isMobile, isTablet]);

  return (
    <section
      ref={sectionRef}
      style={{
        position: "relative",
        overflow: "hidden",
        width: "100vw",
        marginLeft: "calc(50% - 50vw)",
        marginRight: "calc(50% - 50vw)",
      }}
    >
      <AboutHeroStyles />

      <div
        style={{
          position: "relative",
          paddingBottom: isPhone ? 34 : isMobile ? 42 : isTablet ? 50 : 58,
          paddingInline: isPhone ? 14 : isMobile ? 20 : isTablet ? 32 : 48,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -86,
            left: "50%",
            transform: "translateX(-50%)",
            width: isMobile ? 320 : 680,
            height: isMobile ? 260 : 420,
            background: `radial-gradient(ellipse at center, ${withBrandOpacity("primary", 0.13)} 0%, transparent 70%)`,
            filter: "blur(30px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: -92,
            bottom: isMobile ? 22 : 42,
            width: isMobile ? 200 : 360,
            height: isMobile ? 200 : 320,
            background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.11)} 0%, transparent 72%)`,
            filter: "blur(34px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: -84,
            top: isMobile ? 84 : 110,
            width: isMobile ? 200 : 340,
            height: isMobile ? 200 : 320,
            background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 74%)`,
            filter: "blur(36px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: isMobile ? 74 : 96,
            left: 0,
            right: 0,
            height: 1,
            background: `linear-gradient(90deg, transparent 0%, ${withThemeOpacity("text", 0.08)} 18%, ${withThemeOpacity("text", 0.08)} 82%, transparent 100%)`,
            pointerEvents: "none",
          }}
        />

        <div
          className={heroInView ? "about-page-reveal is-visible" : "about-page-reveal"}
          style={{
            ["--about-reveal-delay" as string]: "40ms",
          }}
        >
          <div
            style={{
              position: "relative",
              zIndex: 1,
              maxWidth: isCompactTablet ? 660 : isTablet ? 720 : 860,
              margin: "0 auto",
              textAlign: "center",
              filter: hasVisibleSpotlight ? "blur(10px)" : "none",
              opacity: hasVisibleSpotlight ? 0.26 : 1,
              transform: hasVisibleSpotlight ? "scale(0.99)" : "scale(1)",
              transition:
                "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
              pointerEvents: hasVisibleSpotlight ? "none" : "auto",
            }}
          >
            <div
              className="about-editorial-badge"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 9,
                padding: "8px 16px 8px 12px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
                marginBottom: isMobile ? 24 : 28,
                color: brandColors.primary,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.16)}`,
                  flexShrink: 0,
                }}
              />
              <Users size={14} />
              <span
                style={{
                  ...typography.caption,
                  fontWeight: fontWeights.semibold,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  fontFamily: "var(--font-body), Arial, Helvetica, sans-serif",
                }}
              >
                <LocalizedText text={about.hero.badge} />
              </span>
            </div>

            <h1
              style={{
                margin: 0,
                color: themeColors.text,
                fontFamily: "var(--font-body), Arial, Helvetica, sans-serif",
                fontWeight: fontWeights.black,
                lineHeight: isKhmer ? 1.14 : 0.98,
                letterSpacing: isKhmer ? "-0.02em" : "-0.06em",
                paddingTop: isKhmer ? "0.1em" : "0.02em",
                paddingBottom: isKhmer ? "0.18em" : "0.06em",
                fontSize: isPhone
                  ? "clamp(42px, 13vw, 56px)"
                  : isMobile
                    ? "clamp(50px, 14vw, 72px)"
                    : isTablet
                      ? "clamp(72px, 10vw, 94px)"
                      : "clamp(84px, 7vw, 108px)",
              }}
            >
              <span
                className="about-editorial-title-word"
                style={{
                  animationDelay: "0.18s",
                  paddingTop: isKhmer ? "0.06em" : 0,
                  paddingBottom: isKhmer ? "0.08em" : 0,
                }}
              >
                <LocalizedText text={about.hero.titleLead} />
              </span>
              <span
                className="about-editorial-title-word"
                style={{
                  animationDelay: "0.32s",
                  display: "inline-flex",
                  justifyContent: "center",
                  marginLeft: "0.22em",
                  minWidth: isPhone ? "1.78em" : isMobile ? "1.9em" : "2.02em",
                  paddingInline: isPhone ? "0.02em" : "0.04em",
                  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                  paddingTop: isKhmer ? "0.06em" : 0,
                  paddingBottom: isKhmer ? "0.08em" : 0,
                  background: `linear-gradient(135deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
                lang="en"
              >
                {about.hero.titleBrand}
              </span>
            </h1>

            <p
              className="about-editorial-sub"
              style={{
                margin: isPhone ? "16px auto 0" : isMobile ? "18px auto 0" : "22px auto 0",
                maxWidth: isPhone ? 360 : 520,
                color: themeColors.textMuted,
                ...typography.body,
                fontSize: isPhone ? 14 : isMobile ? 15 : 17,
                lineHeight: 1.7,
                animationDelay: "0.46s",
              }}
            >
              <LocalizedText text={about.hero.subtitle} />
            </p>

            <div
              className="about-editorial-count"
              style={{
                marginTop: isMobile ? 24 : 28,
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                color: themeColors.textMuted,
                animationDelay: "0.56s",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: isMobile ? 36 : 48,
                  height: 1,
                  background: withThemeOpacity("text", 0.14),
                }}
              />
              <span
                style={{
                  ...typography.caption,
                  fontWeight: fontWeights.semibold,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  fontFamily: "var(--font-body), Arial, Helvetica, sans-serif",
                }}
              >
                <span lang="en">{total}</span>{" "}
                <LocalizedText text={about.hero.membersLabel} />
              </span>
              <span
                aria-hidden="true"
                style={{
                  width: isMobile ? 36 : 48,
                  height: 1,
                  background: withThemeOpacity("text", 0.14),
                }}
              />
            </div>
          </div>
        </div>

        <div
          className={heroInView ? "about-page-reveal is-visible" : "about-page-reveal"}
          style={{
            ["--about-reveal-delay" as string]: "180ms",
          }}
        >
          <div
            style={{
              position: "relative",
              zIndex: 1,
              marginTop: isPhone ? 30 : isMobile ? 38 : isCompactTablet ? 48 : 58,
              width: "100%",
              marginInline: "auto",
              maxWidth: isCompactTablet ? 960 : isCompactDesktop ? 1480 : 1680,
              paddingInline: isPhone ? 2 : isMobile ? 0 : isCompactTablet ? 4 : isCompactDesktop ? 12 : 0,
              filter: hasVisibleSpotlight ? "blur(12px)" : "none",
              opacity: hasVisibleSpotlight ? 0.24 : 1,
              transform: hasVisibleSpotlight ? "scale(0.986)" : "scale(1)",
              transition:
                "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
              pointerEvents: hasVisibleSpotlight ? "none" : "auto",
            }}
          >
            <div
              ref={stripRef}
              className="about-editorial-strip"
              style={{
                display: "flex",
                gap: isPhone ? 6 : isMobile ? 8 : 10,
                alignItems: "flex-end",
                justifyContent: isTablet ? "flex-start" : "center",
                overflowX: isTablet ? "auto" : "visible",
                paddingInline: isTablet ? (isPhone ? 4 : isMobile ? 8 : 12) : 0,
                paddingBottom: isPhone ? 8 : 12,
                scrollSnapType: isTablet ? "x mandatory" : "none",
                scrollPaddingInline: isPhone ? 18 : 28,
                WebkitOverflowScrolling: "touch",
              }}
            >
              {spotlightMembers.map((person, index) => (
                <AboutHeroMemberCard
                  key={person.name}
                  person={person}
                  index={index}
                  isMobile={isMobile}
                  isTablet={isTablet}
                  isActive={spotlightMember?.name === person.name}
                  onSelect={() => handleSelectMember(index)}
                />
              ))}
            </div>
          </div>
        </div>

        {spotlightMember
          ? createPortal(
              <>
            <button
              type="button"
              className={
                isSpotlightClosing
                  ? "about-editorial-spotlight-backdrop is-exiting"
                  : "about-editorial-spotlight-backdrop"
              }
              aria-label={about.hero.closeMemberSpotlightLabel}
              onClick={requestCloseSpotlight}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 20,
                border: 0,
                padding: 0,
                margin: 0,
                cursor: "pointer",
              }}
            />
            <div
              ref={spotlightRef}
              className={
                isSpotlightClosing
                  ? "about-editorial-spotlight-wrap is-exiting"
                  : "about-editorial-spotlight-wrap"
              }
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 21,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: isPhone ? "12px 8px" : isMobile ? "18px 12px" : isTablet ? "28px 18px" : "40px 32px",
                overflow: "auto",
              }}
            >
              <div
                style={{
                  width: `min(calc(100vw - ${isPhone ? 16 : isMobile ? 24 : isTablet ? 40 : 72}px), ${isTablet ? 920 : 1180}px)`,
                  maxHeight: `calc(100vh - ${isPhone ? 24 : 88}px)`,
                  paddingInline: isMobile ? 0 : 4,
                }}
              >
                <AboutHeroSpotlightPanel
                  key={`${spotlightMember.name}-${isSpotlightClosing ? "closing" : "open"}`}
                  person={spotlightMember}
                  position={visibleMemberIndex ?? 0}
                  total={total}
                  isMobile={isMobile}
                  isTablet={isTablet}
                  onClose={requestCloseSpotlight}
                />
              </div>
            </div>
              </>,
              document.body,
            )
          : null}
      </div>
    </section>
  );
}
