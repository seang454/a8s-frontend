"use client";

import Image from "next/image";
import { useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { getResponsiveTitleTypography } from "@/styles/typography";
import type { AboutPerson, AboutPersonSocial } from "@/types/about";
import { PersonSocialIcon } from "./AboutPersonSocialIcon";
import { getInitials } from "./aboutPeopleUtils";

export function MentorFeatureCard({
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
        className="about-mentor-card-media relative overflow-hidden"
        style={{
          order: reverse ? 1 : 0,
          minHeight: isStackedLayout ? (isMobile ? 230 : 260) : "100%",
          borderRadius: "calc(var(--radius-2xl) - 10px)",
          background: `linear-gradient(180deg, ${withBrandOpacity("primary", 0.2)} 0%, ${withThemeOpacity("surfaceStrong", 0.86)} 100%)`,
          border: `1px solid ${withThemeOpacity("text", 0.06)}`,
        }}
      >
        <div
          className="about-mentor-card-media-frame absolute inset-0 z-1"
          style={{
            background: mentorMediaFrameBackground,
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
            className="about-mentor-card-image object-cover"
            style={{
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
            className="absolute inset-0 flex items-center justify-center weight-black"
            style={{
              background: `radial-gradient(circle at 36% 26%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", 0.8)} 76%)`,
              color: isLightTheme ? themeColors.text : "#ffffff",
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 42 : 56,
              letterSpacing: "-0.04em",
            }}
          >
            <span lang="en">{initials}</span>
          </div>
        )}

        <div
          className="about-mentor-card-media-glow absolute h-19 rounded-full opacity-90 z-1"
          style={{
            inset: "auto 18px 18px 18px",
            background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.16)} 0%, ${withBrandOpacity("primary", 0.24)} 52%, ${withBrandOpacity("secondary", 0.16)} 100%)`,
            filter: "blur(18px)",
          }}
        />

        <div
          className="about-mentor-card-index absolute top-3.5 right-4 z-2 weight-semibold uppercase"
          style={{
            color: withThemeOpacity("text", 0.34),
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: 16,
            letterSpacing: "0.18em",
          }}
        >
          <span lang="en">{String(index + 1).padStart(2, "0")}</span>
        </div>
      </div>

      <div
        className="about-mentor-card-content relative z-2 grid content-between gap-4"
        style={{
          order: reverse ? 0 : 1,
          padding: isMobile
            ? "2px 4px 4px"
            : isStackedLayout
              ? "4px 6px 8px"
              : "6px 10px 8px",
        }}
      >
        <div className="grid gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className="about-mentor-card-tag inline-flex items-center gap-2 min-h-8.5 text-primary type-eyebrow"
              style={{
                padding: "8px 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
                fontSize: 16,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  background: `linear-gradient(135deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                  boxShadow: `0 0 0 4px ${withBrandOpacity("primary", 0.08)}`,
                }}
              />
              <LocalizedText text={person.lane ?? person.role} />
            </span>

            <span
              className="type-caption uppercase"
              style={{
                color: withThemeOpacity("text", 0.36),
                fontSize: 16,
                letterSpacing: "0.18em",
              }}
            >
              <LocalizedText text={person.role} />
            </span>
          </div>

          <div className="grid gap-2">
            <h3
              className="m-0 max-w-full overflow-hidden text-content type-title"
              style={{
                ...getResponsiveTitleTypography(isMobile ? 640 : 1280, {
                  fontSize: {
                    mobile: "clamp(22px, 6.5vw, 28px)",
                    desktop: "clamp(24px, 2.1vw, 29px)",
                  },
                  lineHeight: {
                    default: 1.14,
                  },
                  letterSpacing: "-0.025em",
                }),
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                minHeight: isMobile ? "2.28em" : "2.38em",
              }}
            >
              <LocalizedText text={person.name} />
            </h3>

            <div
              className="inline-flex items-center gap-2.5 text-primary type-body-strong"
              style={{
                fontSize: isMobile ? 14 : 15,
              }}
            >
              <span
                className="about-mentor-card-accent-line w-10.5 h-0.5 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                }}
              />
              <LocalizedText text={person.role} />
            </div>
          </div>

          <p
            className="m-0 text-muted type-card-description"
            style={{
              maxWidth: isStackedLayout ? "100%" : 380,
              lineHeight: 1.65,
            }}
          >
            <LocalizedText
              text={person.summary ?? about.ui.mentorFallbackSummary}
            />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {socials.map((social) => (
            <a
              key={`${person.name}-${social.platform}`}
              className="about-mentor-card-chip inline-flex items-center justify-center w-8.5 h-8.5 no-underline cursor-pointer"
              aria-label={social.label}
              data-social-label={social.label}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => {
                event.stopPropagation();
              }}
              style={{
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: mentorChipBackground,
                color: withThemeOpacity("text", 0.7),
              }}
            >
              <span
                className="about-social-icon-glyph w-4.5 h-4.5 rounded-full inline-flex items-center justify-center text-primary"
                style={{
                  background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.16)} 0%, ${withBrandOpacity("secondary", 0.14)} 100%)`,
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
