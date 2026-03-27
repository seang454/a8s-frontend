"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { GitBranch, SendHorizontal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useInView } from "@/hooks/useInView";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type {
  AboutPerson,
  AboutPersonSocial,
  AboutPersonSocialPlatform,
} from "@/types/about";
import { AboutMentorSpotlightPanel } from "./AboutMentorSpotlightPanel";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function MentorSocialIcon({
  platform,
}: {
  platform: AboutPersonSocialPlatform;
}) {
  if (platform === "git") {
    return <GitBranch size={12} strokeWidth={2} />;
  }

  if (platform === "telegram") {
    return <SendHorizontal size={12} strokeWidth={2} />;
  }

  return (
    <span
      lang="en"
      style={{
        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
        fontSize: 12,
        fontWeight: fontWeights.black,
        lineHeight: 1,
        textTransform: "lowercase",
      }}
    >
      f
    </span>
  );
}

function CircleAvatar({
  person,
  size,
  inView,
  index,
}: {
  person: AboutPerson;
  size: number;
  inView: boolean;
  index: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = getInitials(person.name);

  return (
    <div
      className={inView ? "about-page-reveal is-visible" : "about-page-reveal"}
      style={{
        display: "grid",
        justifyItems: "center",
        gap: 10,
        ["--about-reveal-delay" as string]: `${index * 80}ms`,
      }}
    >
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          borderRadius: "50%",
          padding: 4,
          background: `linear-gradient(180deg, ${withBrandOpacity("primary", 0.34)} 0%, ${withThemeOpacity("surfaceStrong", 0.18)} 38%, ${withBrandOpacity("secondary", 0.18)} 100%)`,
          boxShadow: `0 12px 28px ${withThemeOpacity("shadow", 0.08)}`,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            overflow: "hidden",
            background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.98)} 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
          }}
        >
          {person.imageSrc && !imageFailed ? (
            <Image
              fill
              src={person.imageSrc}
              alt={person.name}
              sizes={`${size}px`}
              style={{ objectFit: "cover" }}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                fontFamily:
                  "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: Math.max(16, size * 0.22),
                fontWeight: fontWeights.black,
                letterSpacing: "0.08em",
                background: `radial-gradient(circle at 50% 24%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", 0.56)} 100%)`,
              }}
            >
              <span lang="en">{initials}</span>
            </div>
          )}
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <div
          style={{
            color: themeColors.text,
            ...typography.bodyStrong,
            fontSize: 14,
            marginBottom: 2,
          }}
        >
          <LocalizedText text={person.name} />
        </div>
        <div
          style={{
            color: themeColors.textMuted,
            ...typography.caption,
            fontSize: 12,
          }}
        >
          <LocalizedText text={person.role} />
        </div>
      </div>
    </div>
  );
}

function MentorFeatureCard({
  person,
  index,
  inView,
  isMobile,
  isActive,
  onSelect,
}: {
  person: AboutPerson;
  index: number;
  inView: boolean;
  isMobile: boolean;
  isActive: boolean;
  onSelect: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = getInitials(person.name);
  const reverse = !isMobile && index % 2 === 1;
  const socials: AboutPersonSocial[] = person.socials ?? [];

  return (
    <article
      className={
        inView
          ? `about-page-reveal about-mentor-card is-visible${isActive ? " is-active" : ""}`
          : `about-page-reveal about-mentor-card${isActive ? " is-active" : ""}`
      }
      role="button"
      tabIndex={0}
      aria-expanded={isActive}
      aria-label={`${person.name} mentor spotlight`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      style={{
        display: "grid",
        gridTemplateColumns: isMobile
          ? "1fr"
          : reverse
            ? "minmax(0, 1.08fr) minmax(280px, .92fr)"
            : "minmax(280px, .92fr) minmax(0, 1.08fr)",
        width: "100%",
        minHeight: isMobile ? 456 : 390,
        padding: isMobile ? 16 : 18,
        gap: isMobile ? 16 : 18,
        borderRadius: "var(--radius-2xl)",
        border: `1px solid ${withThemeOpacity("text", 0.09)}`,
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.9)} 56%, ${withBrandOpacity("primary", 0.08)} 100%)`,
        boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.08)}`,
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        cursor: "pointer",
        ["--about-reveal-delay" as string]: `${index * 110}ms`,
      }}
    >
      <div className="about-mentor-card-sheen" />

      <div
        className="about-mentor-card-media"
        style={{
          order: reverse ? 1 : 0,
          position: "relative",
          minHeight: isMobile ? 260 : "100%",
          borderRadius: "calc(var(--radius-2xl) - 10px)",
          overflow: "hidden",
          background: `linear-gradient(180deg, ${withBrandOpacity("primary", 0.2)} 0%, ${withThemeOpacity("surfaceStrong", 0.86)} 100%)`,
          border: `1px solid ${withThemeOpacity("text", 0.06)}`,
        }}
      >
        <div
          className="about-mentor-card-media-frame"
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, ${withThemeOpacity("background", 0)} 0%, ${withThemeOpacity("background", 0.06)} 52%, ${withThemeOpacity("background", 0.68)} 100%)`,
            zIndex: 1,
          }}
        />

        {person.imageSrc && !imageFailed ? (
          <Image
            fill
            src={person.imageSrc}
            alt={person.name}
            sizes={isMobile ? "100vw" : "(max-width: 1100px) 42vw, 28vw"}
            className="about-mentor-card-image"
            style={{
              objectFit: "cover",
              objectPosition: "center",
            }}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `radial-gradient(circle at 36% 26%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", 0.8)} 76%)`,
              color: "#ffffff",
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 42 : 56,
              fontWeight: fontWeights.black,
              letterSpacing: "-0.04em",
            }}
          >
            <span lang="en">{initials}</span>
          </div>
        )}

        <div
          className="about-mentor-card-media-glow"
          style={{
            position: "absolute",
            inset: "auto 18px 18px 18px",
            height: 76,
            borderRadius: "999px",
            background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.16)} 0%, ${withBrandOpacity("primary", 0.24)} 52%, ${withBrandOpacity("secondary", 0.16)} 100%)`,
            filter: "blur(18px)",
            opacity: 0.9,
            zIndex: 1,
          }}
        />

        <div
          className="about-mentor-card-index"
          style={{
            position: "absolute",
            top: 14,
            right: 16,
            zIndex: 2,
            color: withThemeOpacity("text", 0.34),
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: 12,
            fontWeight: fontWeights.semibold,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          <span lang="en">{String(index + 1).padStart(2, "0")}</span>
        </div>
      </div>

      <div
        className="about-mentor-card-content"
        style={{
          order: reverse ? 0 : 1,
          position: "relative",
          zIndex: 2,
          display: "grid",
          alignContent: "space-between",
          gap: 18,
          padding: isMobile ? "2px 4px 6px" : "8px 12px 10px",
        }}
      >
        <div style={{ display: "grid", gap: 14 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span
              className="about-mentor-card-tag"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "8px 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
                color: brandColors.primary,
                ...typography.eyebrow,
                fontSize: 11,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: `linear-gradient(135deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.08)}`,
                }}
              />
              <LocalizedText text={person.lane ?? person.role} />
            </span>

            <span
              style={{
                color: withThemeOpacity("text", 0.36),
                ...typography.caption,
                fontSize: 11,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              <LocalizedText text={person.role} />
            </span>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <h3
              style={{
                margin: 0,
                display: "-webkit-box",
                maxWidth: "100%",
                overflow: "hidden",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                minHeight: isMobile ? "2.1em" : "2.2em",
                color: themeColors.text,
                ...typography.title,
                fontSize: isMobile ? "clamp(24px, 7vw, 30px)" : "clamp(26px, 2.4vw, 32px)",
                lineHeight: 1.04,
                letterSpacing: "-0.03em",
              }}
            >
              <LocalizedText text={person.name} />
            </h3>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                color: brandColors.primary,
                ...typography.bodyStrong,
                fontSize: isMobile ? 15 : 16,
              }}
            >
              <span
                className="about-mentor-card-accent-line"
                style={{
                  width: 42,
                  height: 2,
                  borderRadius: "999px",
                  background: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                }}
              />
              <LocalizedText text={person.role} />
            </div>
          </div>

          <p
            style={{
              margin: 0,
              maxWidth: 420,
              color: themeColors.textMuted,
              ...typography.body,
              fontSize: isMobile ? 14 : 15,
              lineHeight: 1.7,
            }}
          >
            <LocalizedText
              text={
                person.summary ??
                "Guides the team with practical support, stronger decisions, and a clearer path toward better delivery."
              }
            />
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 10,
          }}
        >
          {socials.map((social) => (
            <a
              key={`${person.name}-${social.platform}`}
              className="about-mentor-card-chip"
              aria-label={social.label}
              title={social.label}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => {
                event.stopPropagation();
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 38,
                height: 38,
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: withThemeOpacity("surfaceStrong", 0.44),
                color: withThemeOpacity("text", 0.7),
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.16)} 0%, ${withBrandOpacity("secondary", 0.14)} 100%)`,
                  color: brandColors.primary,
                  boxShadow: `inset 0 0 0 1px ${withBrandOpacity("primary", 0.14)}`,
                  flexShrink: 0,
                }}
              >
                <MentorSocialIcon platform={social.platform} />
              </span>
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

export function AboutPeopleSection({
  title,
  Icon,
  people,
  maxWidth,
  desktopColumns,
  variant = "team",
}: {
  title: string;
  Icon: LucideIcon;
  people: AboutPerson[];
  maxWidth: number;
  desktopColumns: number;
  variant?: "mentors" | "team";
}) {
  const viewportWidth = useViewportWidth();
  const isTablet = viewportWidth < 1024;
  const isMobile = viewportWidth < 640;
  const avatarSize = isMobile ? 78 : isTablet ? 90 : 98;
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const ignoreScrollCloseUntilRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const inView = useInView(sectionRef, 0.16);
  const [activeMentorIndex, setActiveMentorIndex] = useState<number | null>(null);
  const [closingMentorIndex, setClosingMentorIndex] = useState<number | null>(null);
  const visibleMentorIndex =
    activeMentorIndex !== null ? activeMentorIndex : closingMentorIndex;
  const activeMentor =
    variant === "mentors" && activeMentorIndex !== null
      ? (people[
          Math.min(Math.max(activeMentorIndex, 0), people.length - 1)
        ] ?? null)
      : null;
  const spotlightMentor =
    variant === "mentors" && visibleMentorIndex !== null
      ? (people[
          Math.min(Math.max(visibleMentorIndex, 0), people.length - 1)
        ] ?? null)
      : null;
  const isMentorSpotlightClosing =
    activeMentorIndex === null && closingMentorIndex !== null;
  const hasVisibleMentorSpotlight = spotlightMentor !== null;

  const clearCloseTimeout = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const requestCloseMentorSpotlight = useCallback(() => {
    if (variant !== "mentors" || visibleMentorIndex === null || isMentorSpotlightClosing) {
      return;
    }

    clearCloseTimeout();
    setActiveMentorIndex(null);
    setClosingMentorIndex(visibleMentorIndex);
    closeTimeoutRef.current = window.setTimeout(() => {
      setClosingMentorIndex(null);
      closeTimeoutRef.current = null;
    }, 320);
  }, [
    clearCloseTimeout,
    isMentorSpotlightClosing,
    variant,
    visibleMentorIndex,
  ]);

  const handleSelectMentor = useCallback((index: number) => {
    if (variant !== "mentors") {
      return;
    }

    if (activeMentorIndex === index && !isMentorSpotlightClosing) {
      requestCloseMentorSpotlight();
      return;
    }

    clearCloseTimeout();
    setClosingMentorIndex(null);
    setActiveMentorIndex(index);
  }, [
    activeMentorIndex,
    clearCloseTimeout,
    isMentorSpotlightClosing,
    requestCloseMentorSpotlight,
    variant,
  ]);

  useEffect(() => {
    return () => {
      clearCloseTimeout();
    };
  }, [clearCloseTimeout]);

  useEffect(() => {
    if (variant !== "mentors" || !activeMentor || !spotlightRef.current) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    lastScrollYRef.current = window.scrollY;
    ignoreScrollCloseUntilRef.current =
      performance.now() + (prefersReducedMotion ? 180 : 950);

    let frameOne = 0;
    let frameTwo = 0;
    const scrollToSpotlight = () => {
      spotlightRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: isMobile ? "start" : "center",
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
  }, [activeMentor, isMobile, variant]);

  useEffect(() => {
    if (variant !== "mentors" || !activeMentor) {
      return;
    }

    const handleScroll = () => {
      const nextScrollY = window.scrollY;

      if (performance.now() < ignoreScrollCloseUntilRef.current) {
        lastScrollYRef.current = nextScrollY;
        return;
      }

      if (nextScrollY > lastScrollYRef.current + 8) {
        requestCloseMentorSpotlight();
      }

      lastScrollYRef.current = nextScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [activeMentor, requestCloseMentorSpotlight, variant]);

  return (
    <section ref={sectionRef} style={{ marginTop: isMobile ? 56 : 80 }}>
      <div
        className={inView ? "about-page-reveal is-visible" : "about-page-reveal"}
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 10,
          marginBottom: 22,
          ["--about-reveal-delay" as string]: "60ms",
        }}
      >
        <Icon size={18} color={brandColors.primary} />
        <h2
          style={{
            margin: 0,
            color: brandColors.primary,
            ...typography.cardTitle,
          }}
        >
          <LocalizedText text={title} />
        </h2>
      </div>

      <div
        style={{
          filter: hasVisibleMentorSpotlight ? "blur(12px)" : "none",
          opacity: hasVisibleMentorSpotlight ? 0.24 : 1,
          transform: hasVisibleMentorSpotlight ? "scale(0.986)" : "scale(1)",
          transition:
            "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
          pointerEvents: hasVisibleMentorSpotlight ? "none" : "auto",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              variant === "mentors"
                ? isMobile
                  ? "1fr"
                  : "repeat(2, minmax(0, 1fr))"
                : isMobile
                  ? "repeat(2, minmax(0, 1fr))"
                  : `repeat(${desktopColumns}, minmax(0, 1fr))`,
            gap: variant === "mentors" ? (isMobile ? 18 : 24) : isMobile ? 18 : 22,
            maxWidth,
            margin: "0 auto",
            justifyItems: variant === "mentors" ? "stretch" : "center",
          }}
        >
          {variant === "mentors"
            ? people.map((person, index) => (
                <MentorFeatureCard
                  key={person.name}
                  person={person}
                  index={index}
                  inView={inView}
                  isMobile={isMobile}
                  isActive={spotlightMentor?.name === person.name}
                  onSelect={() => handleSelectMentor(index)}
                />
              ))
            : people.map((person, index) => (
                <CircleAvatar
                  key={person.name}
                  person={person}
                  size={avatarSize}
                  inView={inView}
                  index={index}
                />
              ))}
        </div>
      </div>

      {variant === "mentors" && spotlightMentor ? (
        <>
          <button
            type="button"
            className={
              isMentorSpotlightClosing
                ? "about-mentor-spotlight-backdrop is-exiting"
                : "about-mentor-spotlight-backdrop"
            }
            aria-label="Close mentor spotlight"
            onClick={requestCloseMentorSpotlight}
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
              isMentorSpotlightClosing
                ? "about-mentor-spotlight-wrap is-exiting"
                : "about-mentor-spotlight-wrap"
            }
            style={{
              position: "relative",
              zIndex: 21,
              width: "100%",
              maxWidth,
              margin: `${isMobile ? 18 : 24}px auto 0`,
            }}
          >
            <AboutMentorSpotlightPanel
              key={`${spotlightMentor.name}-${isMentorSpotlightClosing ? "closing" : "open"}`}
              person={spotlightMentor}
              index={visibleMentorIndex ?? 0}
              isMobile={isMobile}
              isTablet={isTablet}
              onClose={requestCloseMentorSpotlight}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
