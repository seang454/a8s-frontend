"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LocalizedText } from "@/components/LocalizedText";
import { GuideMascot } from "@/components/home";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { getPublicAssetUrl } from "@/lib/assets";
import { formatCopy } from "@/lib/i18n/formatCopy";
import {
  brandColors,
  createGlassShadow,
  createGlassSurface,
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

function PersonSocialIcon({
  platform,
}: {
  platform: AboutPersonSocialPlatform;
}) {
  if (platform === "git") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 19c-4.5 1.4-4.5-2.4-6.5-3" />
        <path d="M15 22v-3.9a3.35 3.35 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 19 4.77 5.07 5.07 0 0 0 18.91 1S17.73.65 15 2.48a13.38 13.38 0 0 0-6 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.35 3.35 0 0 0 9 18.1V22" />
      </svg>
    );
  }

  if (platform === "linkedin") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z" />
        <path d="M2 9h4v12H2z" />
        <path d="M4 4.5a2 2 0 1 1 0 .01" />
      </svg>
    );
  }

  if (platform === "youtube") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 12c0 1.73-.2 3.46-.61 5.14a2.7 2.7 0 0 1-1.93 1.93C17.78 19.48 15.99 19.68 12 19.68s-5.78-.2-7.46-.61a2.7 2.7 0 0 1-1.93-1.93A22 22 0 0 1 2 12c0-1.73.2-3.46.61-5.14a2.7 2.7 0 0 1 1.93-1.93C6.22 4.52 8.01 4.32 12 4.32s5.78.2 7.46.61a2.7 2.7 0 0 1 1.93 1.93C21.8 8.54 22 10.27 22 12Z" />
        <path d="m10 15.5 5-3.5-5-3.5z" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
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
  const { theme } = useTheme();
  const initials = getInitials(person.name);
  const isLightTheme = theme === "light";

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
          background: createGlassSurface({
            angle: 180,
            strongOpacity: 0.28,
            surfaceOpacity: 0.18,
            accent: "secondary",
            accentOpacity: 0.14,
          }),
          boxShadow: createGlassShadow(0.08),
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            overflow: "hidden",
            background: createGlassSurface({
              angle: 180,
              strongOpacity: 0.98,
              surfaceOpacity: 0.92,
              accentOpacity: 0.04,
            }),
          }}
        >
          {person.imageSrc && !imageFailed ? (
            <Image
              fill
              src={getPublicAssetUrl(person.imageSrc)}
              alt={person.name}
              sizes={`${size}px`}
              style={{
                objectFit: "cover",
                objectPosition: person.imagePosition ?? "center",
                transform: `scale(${person.imageScale ?? 1})`,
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
                color: isLightTheme ? themeColors.text : "#ffffff",
                fontFamily:
                  "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: Math.max(16, size * 0.22),
                fontWeight: fontWeights.black,
                letterSpacing: "0.08em",
                background: `radial-gradient(circle at 50% 24%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.94 : 0.56)} 100%)`,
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

function getSharedTeamFooterWidth(people: AboutPerson[], isMobile: boolean) {
  const longestName = people.reduce((currentLongest, person) => {
    return person.name.trim().length > currentLongest.trim().length
      ? person.name.trim()
      : currentLongest;
  }, "");

  const longestNameLength = longestName.length;
  const extraDockWidth = isMobile ? 44 : 100;
  const estimatedWidth =
    longestNameLength * (isMobile ? 10.2 : 11.4) +
    (isMobile ? 138 : 166) +
    extraDockWidth;

  return Math.round(
    Math.max(isMobile ? 292 : 408, Math.min(estimatedWidth, isMobile ? 360 : 520)),
  );
}

function getTeamHoverGreeting(template: string, person: AboutPerson) {
  return formatCopy(template, {
    name: person.name,
    role: person.role,
  });
}

type TeamHoverMascotPosition = {
  vertical: "top" | "bottom";
};

function TeamMemberCard({
  person,
  inView,
  index,
  isMobile,
  featured,
  footerWidth,
}: {
  person: AboutPerson;
  inView: boolean;
  index: number;
  isMobile: boolean;
  featured?: boolean;
  footerWidth: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [hoverPopupPlacement, setHoverPopupPlacement] =
    useState<TeamHoverMascotPosition | null>(null);
  const cardShellRef = useRef<HTMLDivElement>(null);
  const { about } = useAboutI18n();
  const { theme } = useTheme();
  const initials = getInitials(person.name);
  const socials: AboutPersonSocial[] = person.socials ?? [];
  const isExpandedCard = featured || isMobile;
  const baseImageScale = person.imageScale ?? 1;
  const responsiveImageScale = isMobile
    ? Math.max(0.95, baseImageScale - 0.08)
    : baseImageScale;
  const imageHoverScale = Number((responsiveImageScale + 0.05).toFixed(3));
  const resolvedFooterWidth =
    footerWidth + (isExpandedCard ? (isMobile ? 18 : 32) : 0);
  const hoverGreeting = getTeamHoverGreeting(about.ui.teamHoverGreeting, person);
  const showHoverMascot = !isMobile && isHovering;
  const isLightTheme = theme === "light";
  const teamImageFilter = isLightTheme
    ? "saturate(.92) brightness(.92) contrast(1.02)"
    : "saturate(.86) brightness(.76) contrast(1.04)";
  const teamMediaOverlay = isLightTheme
    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.02)} 0%, ${withThemeOpacity("surface", 0)} 26%, ${withThemeOpacity("surface", 0.12)} 54%, ${withThemeOpacity("surface", 0.78)} 100%)`
    : `linear-gradient(180deg, ${withThemeOpacity("background", 0.06)} 0%, ${withThemeOpacity("background", 0)} 26%, ${withThemeOpacity("background", 0.22)} 54%, ${withThemeOpacity("background", 0.88)} 100%)`;
  const footerBackground = isLightTheme
    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.88)} 0%, ${withThemeOpacity("surfaceStrong", 0.76)} 100%)`
    : withThemeOpacity("surfaceStrong", isExpandedCard ? 0.48 : 0.42);
  const footerTextColor = isLightTheme ? themeColors.text : "#ffffff";
  const footerTextShadow = isLightTheme
    ? `0 8px 18px ${withThemeOpacity("shadow", 0.08)}`
    : `0 12px 30px ${withThemeOpacity("shadow", 0.38)}`;
  const glassChipBackground = isLightTheme
    ? withThemeOpacity("surface", 0.84)
    : withThemeOpacity("surfaceStrong", 0.42);
  const manualHoverMascotVertical = person.hoverMascotVertical;

  const updateHoverPopupPlacement = useCallback(() => {
    if (isMobile || !cardShellRef.current) {
      return;
    }

    if (manualHoverMascotVertical) {
      setHoverPopupPlacement((current) =>
        current?.vertical === manualHoverMascotVertical
          ? current
          : { vertical: manualHoverMascotVertical },
      );

      return;
    }

    const cardElement =
      (cardShellRef.current.querySelector(".about-team-card") as HTMLElement | null) ??
      cardShellRef.current;
    const cardBounds = cardElement.getBoundingClientRect();
    const flyoutHeight = featured ? 166 : 150;
    const viewportPadding = 20;
    const availableBelow = window.innerHeight - viewportPadding - cardBounds.bottom;
    const vertical: "top" | "bottom" =
      availableBelow < flyoutHeight * 0.34 ||
      cardBounds.bottom > window.innerHeight * 0.74
        ? "bottom"
        : "top";

    setHoverPopupPlacement((current) =>
      current?.vertical === vertical ? current : { vertical },
    );
  }, [featured, isMobile, manualHoverMascotVertical]);

  useEffect(() => {
    if (!showHoverMascot) {
      return;
    }

    const settleTimeoutOne = window.setTimeout(updateHoverPopupPlacement, 90);
    const settleTimeoutTwo = window.setTimeout(updateHoverPopupPlacement, 220);

    const handleViewportChange = () => {
      updateHoverPopupPlacement();
    };

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, { passive: true });

    return () => {
      window.clearTimeout(settleTimeoutOne);
      window.clearTimeout(settleTimeoutTwo);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange);
    };
  }, [showHoverMascot, updateHoverPopupPlacement]);

  return (
    <div
      ref={cardShellRef}
      className={`about-team-card-shell${showHoverMascot ? " is-hovering" : ""}`}
      style={{
        position: "relative",
        width: "100%",
        overflow: "visible",
        zIndex: showHoverMascot ? 8 : 1,
      }}
      onMouseEnter={() => {
        if (!isMobile) {
          updateHoverPopupPlacement();
          setIsHovering(true);
        }
      }}
      onMouseLeave={() => {
        setIsHovering(false);
        setHoverPopupPlacement(null);
      }}
    >
      <article
        className={
          inView
            ? `about-page-reveal about-team-card${featured ? " is-featured" : ""} is-visible`
            : `about-page-reveal about-team-card${featured ? " is-featured" : ""}`
        }
        style={{
          position: "relative",
          width: "100%",
          minHeight: isExpandedCard
            ? isMobile
              ? 332
              : 396
            : isMobile
              ? 248
              : 292,
          padding: 0,
          borderRadius: "var(--radius-2xl)",
          border: `1px solid ${withThemeOpacity("text", 0.09)}`,
          background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.9)} 56%, ${withBrandOpacity("primary", 0.08)} 100%)`,
          boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.08)}`,
          overflow: "hidden",
          isolation: "isolate",
          cursor: "default",
          ["--about-reveal-delay" as string]: `${index * 70}ms`,
        }}
      >
        <div className="about-team-card-sheen" aria-hidden="true" />
        <div className="about-team-card-frame" aria-hidden="true" />
        <div className="about-team-card-orbit" aria-hidden="true" />
        <div
          className="about-team-card-accent"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0 auto auto 0",
            width: "100%",
            height: isExpandedCard ? 4 : 3,
            background: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
            opacity: 0.95,
            zIndex: 2,
          }}
        />
        <div
          aria-hidden="true"
          className="about-team-card-ghost"
          style={{
            position: "absolute",
            right: isMobile ? 12 : 16,
            top: isMobile ? 14 : 18,
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: isExpandedCard ? (isMobile ? 42 : 72) : isMobile ? 36 : 52,
            lineHeight: 0.88,
            fontWeight: fontWeights.black,
            letterSpacing: "-0.08em",
            color: withThemeOpacity("text", 0.06),
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          <span lang="en">{initials}</span>
        </div>

        <div
          className="about-team-card-media-stage"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
          }}
        >
          {person.imageSrc && !imageFailed ? (
            <Image
              fill
              src={getPublicAssetUrl(person.imageSrc)}
              alt={person.name}
              sizes={
                isExpandedCard
                  ? isMobile
                    ? "100vw"
                    : "(max-width: 1100px) 50vw, 42vw"
                  : isMobile
                    ? "50vw"
                    : "(max-width: 1100px) 33vw, 22vw"
              }
              className="about-team-card-image"
              style={{
                objectFit: "cover",
                objectPosition: person.imagePosition ?? (isMobile ? "center 18%" : "center"),
                filter: teamImageFilter,
                transform: `scale(${responsiveImageScale})`,
                ["--about-team-card-image-hover-scale" as string]: String(
                  imageHoverScale,
                ),
              }}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              className="about-team-card-image"
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: `radial-gradient(circle at 36% 24%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", 0.88)} 78%)`,
                color: footerTextColor,
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isExpandedCard ? (isMobile ? 36 : 56) : isMobile ? 28 : 40,
                fontWeight: fontWeights.black,
                letterSpacing: "-0.04em",
              }}
            >
              <span lang="en">{initials}</span>
            </div>
          )}

          <div
            style={{
              position: "absolute",
              inset: 0,
              background: teamMediaOverlay,
            }}
          />

          <div
            className="about-team-card-media-glow"
            style={{
              position: "absolute",
              inset: "auto 18px 18px 18px",
              height: isExpandedCard ? 78 : 64,
              borderRadius: "999px",
              background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.12)} 0%, ${withBrandOpacity("primary", 0.22)} 52%, ${withBrandOpacity("secondary", 0.12)} 100%)`,
              filter: "blur(18px)",
              opacity: 0.92,
              zIndex: 1,
            }}
          />
        </div>

        <div
          className="about-team-card-content-stage"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 3,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: isExpandedCard
              ? isMobile
                ? "16px"
                : "20px"
              : isMobile
                ? "14px"
                : "16px",
          }}
        >
          <div
            style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
          >
            <span
              className="about-team-card-tag"
              aria-hidden="true"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                minHeight: 28,
                padding: "7px 10px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: isLightTheme
                  ? withThemeOpacity("surface", 0.84)
                  : withThemeOpacity("surfaceStrong", 0.34),
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            >
              <span
                className="about-team-card-line"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.1)}`,
                }}
              />
              <span
                className="about-team-card-line"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.secondary,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("secondary", 0.08)}`,
                }}
              />
              <span
                className="about-team-card-line"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "999px",
                  background: withThemeOpacity("text", 0.56),
                }}
              />
            </span>

            <span
              className="about-team-card-index-badge"
              style={{
                color: withThemeOpacity("text", 0.48),
                ...typography.caption,
                fontSize: 11,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
              lang="en"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <div
            className="about-team-card-copy"
            style={{
              minWidth: 0,
              display: "grid",
              gap: isExpandedCard ? 12 : 10,
              alignSelf: "end",
              justifyItems: "end",
            }}
          >
            <div
              className="about-team-card-footer"
              style={{
                display: "grid",
                gap: isMobile ? 10 : 12,
                width: `min(100%, ${resolvedFooterWidth}px)`,
                padding: isMobile ? "10px 10px 9px" : "12px 12px 11px",
                borderRadius: isMobile ? "16px" : "18px",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: footerBackground,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                boxShadow: `0 14px 28px ${withThemeOpacity("shadow", 0.14)}`,
              }}
            >
              <h3
                style={{
                  margin: 0,
                  maxWidth: "100%",
                  color: footerTextColor,
                  ...typography.title,
                  fontSize: isExpandedCard
                    ? isMobile
                      ? 22
                      : 26
                    : isMobile
                      ? 16
                      : 18,
                  lineHeight: 1.14,
                  letterSpacing: "-0.04em",
                  textShadow: footerTextShadow,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 2,
                  minHeight: isExpandedCard
                    ? isMobile
                      ? "2.28em"
                      : "2.38em"
                    : isMobile
                      ? "2.3em"
                      : "2.38em",
                  overflow: "hidden",
                  textWrap: "balance",
                }}
              >
                <LocalizedText text={person.name} />
              </h3>

              <div
                className="about-team-card-socials"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {socials.map((social) => (
                  <a
                    key={`${person.name}-${social.platform}`}
                    className="about-team-card-social-link"
                    aria-label={social.label}
                    data-social-label={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: isMobile ? 30 : isExpandedCard ? 32 : 30,
                      height: isMobile ? 30 : isExpandedCard ? 32 : 30,
                      borderRadius: "999px",
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: glassChipBackground,
                      color: themeColors.text,
                      textDecoration: "none",
                      backdropFilter: "blur(12px)",
                      WebkitBackdropFilter: "blur(12px)",
                      boxShadow: `0 10px 20px ${withThemeOpacity("shadow", 0.12)}`,
                    }}
                  >
                    <span
                      className="about-social-icon-glyph"
                      style={{
                        width: isMobile ? 18 : isExpandedCard ? 19 : 18,
                        height: isMobile ? 18 : isExpandedCard ? 19 : 18,
                        borderRadius: "50%",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withBrandOpacity("secondary", 0.12)} 100%)`,
                        boxShadow: `inset 0 0 0 1px ${withBrandOpacity("primary", 0.12)}`,
                        flexShrink: 0,
                      }}
                    >
                      <PersonSocialIcon platform={social.platform} />
                    </span>
                    <span className="about-social-tooltip" aria-hidden="true">
                      {social.label}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>

      {showHoverMascot && hoverPopupPlacement ? (
        <div
          className={`about-team-card-flyout is-${hoverPopupPlacement.vertical}${featured ? " is-featured" : ""}`}
          aria-hidden="true"
          style={{
            ["--team-flyout-offset-x" as string]: `${person.hoverMascotOffsetX ?? 0}px`,
            ["--team-flyout-offset-y" as string]: `${person.hoverMascotOffsetY ?? 0}px`,
          }}
        >
          <div className="about-team-card-flyout-bomb">
            <span className="about-team-card-flyout-bomb-core" />
            <span className="about-team-card-flyout-smoke about-team-card-flyout-smoke-left" />
            <span className="about-team-card-flyout-smoke about-team-card-flyout-smoke-center" />
            <span className="about-team-card-flyout-smoke about-team-card-flyout-smoke-right" />
            <span className="about-team-card-flyout-smoke about-team-card-flyout-smoke-far-left" />
            <span className="about-team-card-flyout-smoke about-team-card-flyout-smoke-far-right" />
            <span className="about-team-card-flyout-ring" />
          </div>
          <div
            className="about-team-card-flyout-mascot-wrap"
            data-guide-side="right"
          >
            <GuideMascot
              autoHideMs={3400}
              autoMessageKey={`${person.name}-hover`}
              autoShowMessage
              className="about-team-card-flyout-mascot"
              greetingText={hoverGreeting}
              style={{ transform: `scale(${featured ? 0.84 : 0.74})` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MentorFeatureCard({
  person,
  index,
  inView,
  isMobile,
  isStackedLayout,
  isActive,
  onSelect,
}: {
  person: AboutPerson;
  index: number;
  inView: boolean;
  isMobile: boolean;
  isStackedLayout: boolean;
  isActive: boolean;
  onSelect: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const { about } = useAboutI18n();
  const { theme } = useTheme();
  const initials = getInitials(person.name);
  const reverse = !isStackedLayout && index % 2 === 1;
  const socials: AboutPersonSocial[] = person.socials ?? [];
  const imageBaseScale = person.imageScale ?? 1;
  const imageHoverScale = Number((imageBaseScale + 0.05).toFixed(3));
  const isLightTheme = theme === "light";
  const mentorMediaFrameBackground = isLightTheme
    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0)} 0%, ${withThemeOpacity("surface", 0.04)} 52%, ${withThemeOpacity("surface", 0.56)} 100%)`
    : `linear-gradient(180deg, ${withThemeOpacity("background", 0)} 0%, ${withThemeOpacity("background", 0.06)} 52%, ${withThemeOpacity("background", 0.68)} 100%)`;
  const mentorChipBackground = isLightTheme
    ? withThemeOpacity("surface", 0.84)
    : withThemeOpacity("surfaceStrong", 0.44);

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
      aria-label={`${person.name} ${about.ui.mentorSpotlight}`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      style={{
        display: "grid",
        gridTemplateColumns: isStackedLayout
          ? "1fr"
          : reverse
            ? "minmax(0, 1.04fr) minmax(252px, .9fr)"
            : "minmax(252px, .9fr) minmax(0, 1.04fr)",
        width: "100%",
        minHeight: isStackedLayout ? (isMobile ? 418 : 440) : 350,
        padding: isMobile ? 14 : isStackedLayout ? 18 : 16,
        gap: isMobile ? 14 : isStackedLayout ? 18 : 16,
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
          minHeight: isStackedLayout ? (isMobile ? 230 : 260) : "100%",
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
            background: mentorMediaFrameBackground,
            zIndex: 1,
          }}
        />

        {person.imageSrc && !imageFailed ? (
          <Image
            fill
            src={getPublicAssetUrl(person.imageSrc)}
            alt={person.name}
            sizes={
              isStackedLayout
                ? "100vw"
                : isMobile
                  ? "100vw"
                  : "(max-width: 1100px) 42vw, 28vw"
            }
            className="about-mentor-card-image"
            style={{
              objectFit: "cover",
              objectPosition: person.imagePosition ?? "center",
              transform: `scale(${imageBaseScale})`,
              ["--about-mentor-card-image-hover-scale" as string]: String(
                imageHoverScale,
              ),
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
              color: isLightTheme ? themeColors.text : "#ffffff",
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
            gap: 16,
            padding: isMobile ? "2px 4px 4px" : isStackedLayout ? "4px 6px 8px" : "6px 10px 8px",
          }}
        >
        <div style={{ display: "grid", gap: 12 }}>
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
                fontSize: 10,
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
                fontSize: 10,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              <LocalizedText text={person.role} />
            </span>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            <h3
              style={{
                margin: 0,
                display: "-webkit-box",
                maxWidth: "100%",
                overflow: "hidden",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                minHeight: isMobile ? "2.28em" : "2.38em",
                color: themeColors.text,
                ...typography.title,
                fontSize: isMobile ? "clamp(22px, 6.5vw, 28px)" : "clamp(24px, 2.1vw, 29px)",
                lineHeight: 1.14,
                letterSpacing: "-0.025em",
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
                fontSize: isMobile ? 14 : 15,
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
            maxWidth: isStackedLayout ? "100%" : 380,
            color: themeColors.textMuted,
            ...typography.body,
            fontSize: isMobile ? 13 : 14,
              lineHeight: 1.65,
            }}
          >
            <LocalizedText
              text={
                person.summary ??
                about.ui.mentorFallbackSummary
              }
            />
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
          }}
        >
          {socials.map((social) => (
            <a
              key={`${person.name}-${social.platform}`}
              className="about-mentor-card-chip"
              aria-label={social.label}
              data-social-label={social.label}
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
                width: 34,
                height: 34,
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: mentorChipBackground,
                color: withThemeOpacity("text", 0.7),
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <span
                className="about-social-icon-glyph"
                style={{
                  width: 18,
                  height: 18,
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
                <PersonSocialIcon platform={social.platform} />
              </span>
              <span className="about-social-tooltip" aria-hidden="true">
                {social.label}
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
  people,
  maxWidth,
  desktopColumns,
  variant = "team",
}: {
  title: string;
  people: AboutPerson[];
  maxWidth: number;
  desktopColumns: number;
  variant?: "mentors" | "team";
}) {
  const { about } = useAboutI18n();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 520;
  const isCompactTablet = viewportWidth < 880;
  const isCompactDesktop = viewportWidth < 1320;
  const isTablet = viewportWidth < 1100;
  const isMobile = viewportWidth < 640;
  const stackMentorCards = viewportWidth < 960;
  const avatarSize = isPhone ? 70 : isMobile ? 78 : isTablet ? 90 : 98;
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const ignoreScrollCloseUntilRef = useRef(0);
  const ignoreCloseUntilRef = useRef(0);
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
  const featuredTeamMembers = variant === "team" ? people.slice(0, 2) : [];
  const remainingTeamMembers = variant === "team" ? people.slice(2) : [];
  const sharedTeamFooterWidth =
    variant === "team" ? getSharedTeamFooterWidth(people, isMobile) : 0;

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

    if (performance.now() < ignoreCloseUntilRef.current) {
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
    ignoreCloseUntilRef.current = performance.now() + 180;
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
    if (variant !== "mentors" || !activeMentor) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    lastScrollYRef.current = window.scrollY;
    ignoreScrollCloseUntilRef.current =
      performance.now() + (prefersReducedMotion ? 180 : 950);
  }, [activeMentor, variant]);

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
    <section
      ref={sectionRef}
      style={{
        marginTop:
          variant === "team"
            ? isPhone
              ? 64
              : isMobile
                ? 72
                : isTablet
                  ? 92
                  : 108
            : isPhone
              ? 48
              : isMobile
                ? 56
                : isCompactTablet
                  ? 72
                  : 80,
        marginBottom:
          variant === "team"
            ? isPhone
              ? 84
              : isMobile
                ? 96
                : isTablet
                  ? 112
                  : 120
            : 0,
      }}
    >
      <div
        className={inView ? "about-page-reveal is-visible" : "about-page-reveal"}
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 22,
          ["--about-reveal-delay" as string]: "60ms",
        }}
      >
        <h2
          style={{
            margin: 0,
            color: brandColors.primary,
            ...typography.title,
            fontSize: isPhone ? 26 : isMobile ? 28 : isTablet ? 32 : 36,
            lineHeight: 1.14,
            letterSpacing: "-0.03em",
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
        {variant === "team" ? (
          <div
            style={{
              maxWidth,
              margin: "0 auto",
              display: "grid",
              gap: isPhone ? 16 : isMobile ? 18 : 24,
            }}
          >
            {isMobile ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr",
                  gap: isPhone ? 16 : 18,
                }}
              >
                {people.map((person, index) => (
                  <TeamMemberCard
                    key={person.name}
                    person={person}
                    inView={inView}
                    index={index}
                    isMobile={isMobile}
                    featured
                    footerWidth={sharedTeamFooterWidth}
                  />
                ))}
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: viewportWidth < 960
                      ? "1fr"
                      : "repeat(2, minmax(0, 1fr))",
                    gap: isPhone ? 16 : isMobile ? 18 : 24,
                  }}
                >
                  {featuredTeamMembers.map((person, index) => (
                    <TeamMemberCard
                      key={person.name}
                      person={person}
                      inView={inView}
                      index={index}
                      isMobile={isMobile}
                      featured
                      footerWidth={sharedTeamFooterWidth}
                    />
                  ))}
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isCompactTablet
                      ? "repeat(2, minmax(0, 1fr))"
                      : isTablet
                        ? "repeat(2, minmax(0, 1fr))"
                        : isCompactDesktop
                          ? "repeat(3, minmax(0, 1fr))"
                          : `repeat(${desktopColumns}, minmax(0, 1fr))`,
                    gap: isPhone ? 14 : isMobile ? 16 : 20,
                  }}
                >
                  {remainingTeamMembers.map((person, index) => (
                    <TeamMemberCard
                      key={person.name}
                      person={person}
                      inView={inView}
                      index={index + featuredTeamMembers.length}
                      isMobile={isMobile}
                      footerWidth={sharedTeamFooterWidth}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                variant === "mentors"
                  ? isCompactTablet
                    ? "1fr"
                    : "repeat(2, minmax(0, 1fr))"
                  : isPhone
                    ? "1fr"
                    : isMobile
                    ? "repeat(2, minmax(0, 1fr))"
                    : `repeat(${desktopColumns}, minmax(0, 1fr))`,
              gap: variant === "mentors"
                ? isPhone
                  ? 16
                  : isMobile
                    ? 18
                    : 24
                : isPhone
                  ? 16
                  : isMobile
                    ? 18
                    : 22,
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
                    isStackedLayout={stackMentorCards}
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
        )}
      </div>

      {variant === "mentors" && spotlightMentor ? createPortal(
        <>
          <button
            type="button"
            className={
              isMentorSpotlightClosing
                ? "about-mentor-spotlight-backdrop is-exiting"
                : "about-mentor-spotlight-backdrop"
            }
            aria-label={about.ui.closeMentorSpotlightLabel}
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
                width: `min(calc(100vw - ${isPhone ? 16 : isMobile ? 24 : isTablet ? 36 : 72}px), ${isTablet ? 960 : 1320}px)`,
                maxHeight: `calc(100vh - ${isPhone ? 24 : 88}px)`,
                paddingInline: isMobile ? 0 : 4,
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
          </div>
        </>,
        document.body,
      ) : null}
    </section>
  );
}
