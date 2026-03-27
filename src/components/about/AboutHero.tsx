"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Users } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { spotlightMembers } from "@/data/aboutData";
import { brandColors, themeColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import { AboutHeroMemberCard } from "./AboutHeroMemberCard";
import { AboutHeroSpotlightPanel } from "./AboutHeroSpotlightPanel";
import { AboutHeroStyles } from "./AboutHeroStyles";

export function AboutHero() {
  const viewportWidth = useViewportWidth();
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth < 1024;
  const total = spotlightMembers.length;
  const [activeMemberIndex, setActiveMemberIndex] = useState<number | null>(null);
  const [closingMemberIndex, setClosingMemberIndex] = useState<number | null>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const ignoreScrollCloseUntilRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const closeTimeoutRef = useRef<number | null>(null);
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
    if (!activeMember || !spotlightRef.current) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    lastScrollYRef.current = window.scrollY;
    ignoreScrollCloseUntilRef.current =
      performance.now() + (prefersReducedMotion ? 160 : 950);

    let frameOne = 0;
    let frameTwo = 0;
    const scrollToSpotlight = () => {
      spotlightRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
        inline: "nearest",
      });
    };

    frameOne = window.requestAnimationFrame(() => {
      frameTwo = window.requestAnimationFrame(scrollToSpotlight);
    });
    const timeoutId = window.setTimeout(
      scrollToSpotlight,
      prefersReducedMotion ? 0 : 220,
    );

    return () => {
      window.cancelAnimationFrame(frameOne);
      window.cancelAnimationFrame(frameTwo);
      window.clearTimeout(timeoutId);
    };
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

  return (
    <section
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
          paddingBottom: isMobile ? 42 : 58,
          paddingInline: isMobile ? 20 : isTablet ? 32 : 48,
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
          style={{
            position: "relative",
            zIndex: 1,
            maxWidth: 860,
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
              lang="en"
              style={{
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              IT Professional-ISTAD 1st generation
            </span>
          </div>

          <h1
            style={{
              margin: 0,
              color: themeColors.text,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontWeight: fontWeights.black,
              lineHeight: 0.9,
              letterSpacing: "-0.06em",
              fontSize: isMobile
                ? "clamp(50px, 14vw, 72px)"
                : isTablet
                  ? "clamp(72px, 10vw, 94px)"
                  : "clamp(84px, 7vw, 108px)",
            }}
          >
            <span
              className="about-editorial-title-word"
              style={{ animationDelay: "0.18s" }}
              lang="en"
            >
              About
            </span>
            <span
              className="about-editorial-title-word"
              style={{
                animationDelay: "0.32s",
                marginLeft: "0.22em",
                background: `linear-gradient(135deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
              lang="en"
            >
              A8S
            </span>
          </h1>

          <p
            className="about-editorial-sub"
            style={{
              margin: isMobile ? "18px auto 0" : "22px auto 0",
              maxWidth: 520,
              color: themeColors.textMuted,
              ...typography.body,
              fontSize: isMobile ? 15 : 17,
              lineHeight: 1.7,
              animationDelay: "0.46s",
            }}
          >
            <LocalizedText text="the next generation of cloud-native development." />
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
              lang="en"
              style={{
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              {total} Members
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

        <div
          style={{
            position: "relative",
            zIndex: 1,
            marginTop: isMobile ? 42 : 58,
            width: "100%",
            marginInline: "auto",
            maxWidth: 1680,
            paddingInline: isMobile ? 2 : 0,
            filter: hasVisibleSpotlight ? "blur(12px)" : "none",
            opacity: hasVisibleSpotlight ? 0.24 : 1,
            transform: hasVisibleSpotlight ? "scale(0.986)" : "scale(1)",
            transition:
              "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
            pointerEvents: hasVisibleSpotlight ? "none" : "auto",
          }}
        >
          <div
            className="about-editorial-strip"
            style={{
              display: "flex",
              gap: isMobile ? 8 : 10,
              alignItems: "flex-end",
              justifyContent:
                isTablet || viewportWidth < 1280 ? "flex-start" : "center",
              overflowX: isTablet || viewportWidth < 1280 ? "auto" : "visible",
              paddingBottom: 12,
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

        {spotlightMember ? (
          <>
            <button
              type="button"
              className={
                isSpotlightClosing
                  ? "about-editorial-spotlight-backdrop is-exiting"
                  : "about-editorial-spotlight-backdrop"
              }
              aria-label="Close member spotlight"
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
                position: "relative",
                zIndex: 21,
                width: "100%",
                maxWidth: 1680,
                margin: `${isMobile ? 18 : 24}px auto 0`,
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
          </>
        ) : null}
      </div>
    </section>
  );
}
