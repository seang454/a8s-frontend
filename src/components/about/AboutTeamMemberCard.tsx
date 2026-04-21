"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { GuideMascot } from "@/components/home";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
import { borderRadius } from "@/styles/border";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { getResponsiveTitleTypography } from "@/styles/typography";
import type { AboutPerson, AboutPersonSocial } from "@/types/about";
import { PersonSocialIcon } from "./AboutPersonSocialIcon";
import {
  getInitials,
  getTeamHoverGreeting,
  type TeamHoverMascotPosition,
} from "./aboutPeopleUtils";

export function TeamMemberCard({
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
  const hoverGreeting = getTeamHoverGreeting(
    about.ui.teamHoverGreeting,
    person,
  );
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
      (cardShellRef.current.querySelector(
        ".about-team-card",
      ) as HTMLElement | null) ?? cardShellRef.current;
    const cardBounds = cardElement.getBoundingClientRect();
    const flyoutHeight = featured ? 166 : 150;
    const viewportPadding = 20;
    const availableBelow =
      window.innerHeight - viewportPadding - cardBounds.bottom;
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
          className="about-team-card-accent absolute w-full opacity-95 z-2"
          aria-hidden="true"
          style={{
            inset: "0 auto auto 0",
            height: isExpandedCard ? 4 : 3,
            background: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="about-team-card-ghost absolute weight-black pointer-events-none z-2"
          style={{
            right: isMobile ? 12 : 16,
            top: isMobile ? 14 : 18,
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: isExpandedCard
              ? isMobile
                ? 42
                : 72
              : isMobile
                ? 36
                : 52,
            lineHeight: 0.88,
            letterSpacing: "-0.08em",
            color: withThemeOpacity("text", 0.06),
          }}
        >
          <span lang="en">{initials}</span>
        </div>

        <div className="about-team-card-media-stage absolute inset-0 z-0">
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
              className="about-team-card-image object-cover"
              style={{
                objectPosition:
                  person.imagePosition ?? (isMobile ? "center 18%" : "center"),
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
              className="about-team-card-image absolute inset-0 flex items-center justify-center weight-black"
              style={{
                background: `radial-gradient(circle at 36% 24%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", 0.88)} 78%)`,
                color: footerTextColor,
                fontFamily:
                  "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isExpandedCard
                  ? isMobile
                    ? 36
                    : 56
                  : isMobile
                    ? 28
                    : 40,
                letterSpacing: "-0.04em",
              }}
            >
              <span lang="en">{initials}</span>
            </div>
          )}

          <div
            className="absolute inset-0"
            style={{
              background: teamMediaOverlay,
            }}
          />

          <div
            className="about-team-card-media-glow absolute rounded-full opacity-92 z-1"
            style={{
              inset: "auto 18px 18px 18px",
              height: isExpandedCard ? 78 : 64,
              background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.12)} 0%, ${withBrandOpacity("primary", 0.22)} 52%, ${withBrandOpacity("secondary", 0.12)} 100%)`,
              filter: "blur(18px)",
            }}
          />
        </div>

        <div
          className="about-team-card-content-stage absolute inset-0 z-3 flex flex-col justify-between"
          style={{
            padding: isExpandedCard
              ? isMobile
                ? "16px"
                : "20px"
              : isMobile
                ? "14px"
                : "16px",
          }}
        >
          <div className="flex justify-between gap-3">
            <span
              className="about-team-card-tag inline-flex items-center gap-1.5 min-h-7"
              aria-hidden="true"
              style={{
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
                className="about-team-card-line w-2 h-2 rounded-full"
                style={{
                  background: brandColors.primary,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.1)}`,
                }}
              />
              <span
                className="about-team-card-line w-2 h-2 rounded-full"
                style={{
                  background: brandColors.secondary,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("secondary", 0.08)}`,
                }}
              />
              <span
                className="about-team-card-line w-2 h-2 rounded-full"
                style={{
                  background: withThemeOpacity("text", 0.56),
                }}
              />
            </span>

            <span
              className="about-team-card-index-badge type-caption uppercase"
              style={{
                color: withThemeOpacity("text", 0.48),
                fontSize: 11,
                letterSpacing: "0.18em",
              }}
              lang="en"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <div
            className="about-team-card-copy min-w-0 grid self-end justify-items-end"
            style={{
              gap: isExpandedCard ? 12 : 10,
            }}
          >
            <div
              className="about-team-card-footer grid"
              style={{
                gap: isMobile ? 2 : 4,
                width: `min(100%, ${resolvedFooterWidth}px)`,
                padding: isMobile ? "10px 10px 9px" : "12px 12px 11px",
                borderRadius: isMobile ? borderRadius.md : borderRadius.lg,
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: footerBackground,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                boxShadow: `0 14px 28px ${withThemeOpacity("shadow", 0.14)}`,
              }}
            >
              <h3
                className="m-0 max-w-full type-title overflow-hidden"
                style={{
                  color: footerTextColor,
                  ...getResponsiveTitleTypography(
                    isExpandedCard
                      ? isMobile
                        ? 640
                        : 1280
                      : isMobile
                        ? 640
                        : 960,
                    {
                      fontSize: isExpandedCard
                        ? {
                            mobile: 22,
                            desktop: 26,
                          }
                        : {
                            mobile: 16,
                            desktop: 18,
                          },
                      lineHeight: {
                        default: 1.14,
                      },
                      letterSpacing: "-0.04em",
                    },
                  ),
                  textShadow: footerTextShadow,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 2,
                  minHeight: "1.8em",
                  textWrap: "balance",
                }}
              >
                <LocalizedText text={person.name} />
              </h3>

              <div className="about-team-card-socials flex flex-wrap items-center gap-2">
                {socials.map((social) => (
                  <a
                    key={`${person.name}-${social.platform}`}
                    className="about-team-card-social-link inline-flex items-center justify-center rounded-full text-content no-underline"
                    aria-label={social.label}
                    data-social-label={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      width: isMobile ? 30 : isExpandedCard ? 32 : 30,
                      height: isMobile ? 30 : isExpandedCard ? 32 : 30,
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: glassChipBackground,
                      backdropFilter: "blur(12px)",
                      WebkitBackdropFilter: "blur(12px)",
                      boxShadow: `0 10px 20px ${withThemeOpacity("shadow", 0.12)}`,
                    }}
                  >
                    <span
                      className="about-social-icon-glyph rounded-full inline-flex items-center justify-center"
                      style={{
                        width: isMobile ? 18 : isExpandedCard ? 19 : 18,
                        height: isMobile ? 18 : isExpandedCard ? 19 : 18,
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
