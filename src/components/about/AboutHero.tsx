"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useInView } from "@/hooks/useInView";
import { formatCopy } from "@/lib/i18n/formatCopy";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { brandColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import {
  getResponsiveSubtitleTypography,
  getResponsiveTitleTypography,
} from "@/styles/typography";
import { AboutHeroMemberCard } from "./AboutHeroMemberCard";
import { AboutHeroSpotlightPanel } from "./AboutHeroSpotlightPanel";

export function AboutHero() {
  const { about } = useAboutI18n();
  const spotlightMembers = about.spotlightMembers;
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 640;
  const isCompactTablet = viewportWidth < 900;
  const isTablet = viewportWidth < 1024;
  const isCompactDesktop = viewportWidth < 1280;
  const total = spotlightMembers.length;
  const membersCountLabel = formatCopy(about.hero.membersCountLabel, {
    count: String(total),
  });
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

    let scrollFrameId = 0;
    const handleScroll = () => {
      if (scrollFrameId) {
        return;
      }

      scrollFrameId = window.requestAnimationFrame(() => {
        scrollFrameId = 0;
        const nextScrollY = window.scrollY;

        if (performance.now() < ignoreScrollCloseUntilRef.current) {
          lastScrollYRef.current = nextScrollY;
          return;
        }

        if (nextScrollY > lastScrollYRef.current + 8) {
          requestCloseSpotlight();
        }

        lastScrollYRef.current = nextScrollY;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (scrollFrameId) {
        window.cancelAnimationFrame(scrollFrameId);
      }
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
      className="relative overflow-hidden w-full"
      ref={sectionRef}
    >
      <div className="relative"
        style={{
          paddingBottom: isPhone ? 34 : isMobile ? 42 : isTablet ? 50 : 58,
          paddingInline: isPhone ? 14 : isMobile ? 20 : isTablet ? 32 : 48,
        }}
      >
        <div className="absolute pointer-events-none"
          aria-hidden="true"
          style={{
            top: -86,
            left: "50%",
            transform: "translateX(-50%)",
            width: isMobile ? 320 : 680,
            height: isMobile ? 260 : 420,
            background: `radial-gradient(ellipse at center, ${withBrandOpacity("primary", 0.13)} 0%, transparent 70%)`,
            filter: "blur(4px)",
          }}
        />
        <div className="absolute pointer-events-none"
          aria-hidden="true"
          style={{
            left: -92,
            bottom: isMobile ? 22 : 42,
            width: isMobile ? 200 : 360,
            height: isMobile ? 200 : 320,
            background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.11)} 0%, transparent 72%)`,
            filter: "blur(6px)",
          }}
        />
        <div className="absolute pointer-events-none"
          aria-hidden="true"
          style={{
            right: -84,
            top: isMobile ? 84 : 110,
            width: isMobile ? 200 : 340,
            height: isMobile ? 200 : 320,
            background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 74%)`,
            filter: "blur(6px)",
          }}
        />
        <div
          className={heroInView ? "about-page-reveal is-visible" : "about-page-reveal"}
          style={{
            ["--about-reveal-delay" as string]: "40ms",
          }}
        >
          <div className="relative z-1 mx-auto text-center"
            style={{
              maxWidth: isCompactTablet ? 660 : isTablet ? 720 : 860,
              filter: hasVisibleSpotlight ? "blur(4px)" : "none",
              opacity: hasVisibleSpotlight ? 0.26 : 1,
              transform: hasVisibleSpotlight ? "scale(0.99)" : "scale(1)",
              transition:
                "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
              pointerEvents: hasVisibleSpotlight ? "none" : "auto",
            }}
          >
            <div
              className="about-editorial-badge inline-flex items-center gap-2.25 text-primary"
              style={{
                padding: "8px 16px 8px 12px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
                marginBottom: isMobile ? 24 : 28,
              }}
            >
              <span className="w-2 h-2 rounded-full"
                aria-hidden="true"
                style={{
                  background: brandColors.primary,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.16)}`,
                  flexShrink: 0,
                }}
              />
              <span className="type-caption weight-semibold uppercase"
                style={{
                  letterSpacing: "0.1em",
                  fontFamily: "var(--font-body), Arial, Helvetica, sans-serif",
                }}
              >
                <LocalizedText text={about.hero.badge} />
              </span>
            </div>

            <h1 className="m-0 text-content weight-black"
              style={{
                ...getResponsiveTitleTypography(viewportWidth, {
                  fontSize: {
                    phone: "clamp(42px, 13vw, 56px)",
                    mobile: "clamp(50px, 14vw, 72px)",
                    tablet: "clamp(72px, 10vw, 94px)",
                    desktop: "clamp(84px, 7vw, 108px)",
                  },
                  lineHeight: {
                    default: 1.14,
                  },
                  letterSpacing: "-0.03em",
                }),
                paddingTop: "0.1em",
              }}
            >
              <span
                className="about-editorial-title-word"
                style={{
                  animationDelay: "0.18s",
                }}
              >
                <LocalizedText text={about.hero.titleLead} />
              </span>
              <span
                className="about-editorial-title-word inline-flex justify-center"
                style={{
                  animationDelay: "0.32s",
                  marginLeft: "0.22em",
                  minWidth: isPhone ? "1.78em" : isMobile ? "1.9em" : "2.02em",
                  paddingInline: isPhone ? "0.02em" : "0.04em",
                  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                  paddingTop: "0.06em",
                  paddingBottom: "0.08em",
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
              className="about-editorial-sub text-muted type-body"
              style={{
                margin: isPhone ? "0 auto 0" : isMobile ? "0 auto 0" : "0 auto 0",
                maxWidth: isPhone ? 360 : 520,
                ...getResponsiveSubtitleTypography(viewportWidth, {
                  fontSize: {
                    phone: 14,
                    mobile: 15,
                    desktop: 17,
                  },
                  lineHeight: {
                    default: 1.7,
                  },
                }),
                animationDelay: "0.46s",
              }}
            >
              <LocalizedText text={about.hero.subtitle} />
            </p>

            <div
              className="about-editorial-count inline-flex items-center gap-3 text-muted"
              style={{
                marginTop: isMobile ? 24 : 28,
                animationDelay: "0.56s",
              }}
            >
              <span className="h-px"
                aria-hidden="true"
                style={{
                  width: isMobile ? 36 : 48,
                  background: withThemeOpacity("text", 0.14),
                }}
              />
              <span className="type-caption weight-semibold uppercase"
                style={{
                  letterSpacing: "0.12em",
                  fontFamily: "var(--font-body), Arial, Helvetica, sans-serif",
                }}
              >
                {membersCountLabel}
              </span>
              <span className="h-px"
                aria-hidden="true"
                style={{
                  width: isMobile ? 36 : 48,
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
          <div className="relative z-1 w-full"
            style={{
              marginTop: isPhone ? 30 : isMobile ? 38 : isCompactTablet ? 48 : 58,
              marginInline: "auto",
              maxWidth: isCompactTablet ? 960 : isCompactDesktop ? 1480 : 1680,
              paddingInline: isPhone ? 2 : isMobile ? 0 : isCompactTablet ? 4 : isCompactDesktop ? 12 : 0,
              filter: hasVisibleSpotlight ? "blur(5px)" : "none",
              opacity: hasVisibleSpotlight ? 0.24 : 1,
              transform: hasVisibleSpotlight ? "scale(0.986)" : "scale(1)",
              transition:
                "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
              pointerEvents: hasVisibleSpotlight ? "none" : "auto",
            }}
          >
            <div
              ref={stripRef}
              className="about-editorial-strip flex items-end"
              style={{
                gap: isPhone ? 6 : isMobile ? 8 : 10,
                justifyContent: "center",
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
              className={`${isSpotlightClosing
                  ? "about-editorial-spotlight-backdrop is-exiting"
                  : "about-editorial-spotlight-backdrop"} fixed inset-0 z-[1000] p-0 m-0 cursor-pointer`}
              aria-label={about.hero.closeMemberSpotlightLabel}
              onClick={requestCloseSpotlight}
              style={{
                border: 0,
              }}
            />
            <div
              ref={spotlightRef}
              className={`${isSpotlightClosing
                  ? "about-editorial-spotlight-wrap is-exiting"
                  : "about-editorial-spotlight-wrap"} fixed inset-0 z-[1001] flex items-center justify-center overflow-auto`}
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  requestCloseSpotlight();
                }
              }}
              style={{
                padding: isPhone ? "12px 8px" : isMobile ? "18px 12px" : isTablet ? "28px 18px" : "40px 32px",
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
