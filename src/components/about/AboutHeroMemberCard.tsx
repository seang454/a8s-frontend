"use client";

import Image from "next/image";
import { useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
import type { AboutHeroMemberCardProps } from "@/types/about";
import { themeColors, withThemeOpacity } from "@/styles/colors";
import { fontWeights } from "@/styles/typography";
import {
  getAboutHeroCardMetrics,
  getAboutHeroInitials,
} from "./aboutHeroUtils";

export function AboutHeroMemberCard({
  person,
  index,
  isMobile,
  isTablet,
  isActive,
  onSelect,
}: AboutHeroMemberCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const { theme } = useTheme();
  const initials = getAboutHeroInitials(person.name);
  const baseImageScale = person.imageScale ?? 1.03;
  const responsiveImageScale = isMobile
    ? Math.max(0.94, baseImageScale - 0.08)
    : isTablet
      ? Math.max(0.97, baseImageScale - 0.04)
      : baseImageScale;
  const imageHoverScale = Number((responsiveImageScale + 0.05).toFixed(3));
  const isLightTheme = theme === "light";
  const imageFilter = isLightTheme
    ? "saturate(0.86) brightness(0.9) contrast(1.02)"
    : "saturate(0.76) brightness(0.76) contrast(1.04)";
  const imagePosition =
    person.imagePosition ??
    (isMobile ? "center 18%" : isTablet ? "center 16%" : "center");
  const overlayBackground = isLightTheme
    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0)} 0%, ${withThemeOpacity("surface", 0.04)} 40%, ${withThemeOpacity("surfaceStrong", 0.72)} 100%)`
    : "linear-gradient(180deg, rgb(8 8 14 / 0.12) 0%, rgb(8 8 14 / 0.28) 42%, rgb(8 8 14 / 0.84) 100%)";
  const nameColor = isLightTheme ? themeColors.text : "#ffffff";
  const nameShadow = isLightTheme
    ? `0 8px 18px ${withThemeOpacity("shadow", 0.08)}`
    : "0 6px 18px rgb(0 0 0 / 0.34)";
  const roleShadow = isLightTheme
    ? `0 6px 14px ${withThemeOpacity("shadow", 0.06)}`
    : "0 4px 14px rgb(0 0 0 / 0.24)";
  const { width, height, shift } = getAboutHeroCardMetrics(
    index,
    isMobile,
    isTablet,
  );

  return (
    <button
      type="button"
      className={`about-editorial-card${isActive ? " is-active" : ""}`}
      aria-label={`${person.name} ${person.role}`}
      aria-pressed={isActive}
      title={person.name}
      onClick={onSelect}
      style={{
        position: "relative",
        flex: "0 0 auto",
        width,
        height,
        marginTop: shift,
        overflow: "hidden",
        background: withThemeOpacity("surfaceStrong", 0.92),
        animationDelay: `${index * 80}ms`,
        ["--about-editorial-shift" as string]: `${shift}px`,
        appearance: "none",
        border: 0,
        padding: 0,
        textAlign: "left",
        cursor: "pointer",
        scrollSnapAlign: isMobile ? "center" : isTablet ? "start" : "unset",
      }}
    >
      {person.imageSrc && !imageFailed ? (
        <Image
          fill
          src={getPublicAssetUrl(person.imageSrc)}
          alt={person.name}
          sizes={
            isMobile
              ? "118px"
              : isTablet
                ? "136px"
                : "(max-width: 1440px) 106px, 106px"
          }
          className="about-editorial-image"
          style={{
            objectFit: "cover",
            objectPosition: imagePosition,
            filter: imageFilter,
            transform: `scale(${responsiveImageScale})`,
            ["--about-editorial-image-hover-scale" as string]: String(
              imageHoverScale,
            ),
          }}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div
          className="about-editorial-image"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(160deg, ${person.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
            color: withThemeOpacity("text", 0.24),
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(28, width * 0.28),
            fontWeight: fontWeights.black,
            letterSpacing: "-0.04em",
          }}
        >
          <span lang="en">{initials}</span>
        </div>
      )}

      <div
        className="about-editorial-overlay"
        style={{
          position: "absolute",
          inset: 0,
          background: overlayBackground,
          pointerEvents: "none",
        }}
      />

      <div
        className="about-editorial-bottom-glow"
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, transparent 0%, transparent 44%, ${person.accent}22 100%), linear-gradient(180deg, transparent 34%, ${person.accent}66 100%)`,
          opacity: 0.34,
          pointerEvents: "none",
        }}
      />

      <div
        className="about-editorial-accent"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: `linear-gradient(180deg, ${person.accent} 0%, transparent 80%)`,
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      <div
        className="about-editorial-index"
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
          fontSize: 10,
          fontWeight: fontWeights.medium,
          letterSpacing: "0.12em",
          color: withThemeOpacity("text", 0.38),
          textTransform: "uppercase",
          pointerEvents: "none",
        }}
      >
        <span lang="en">{String(index + 1).padStart(2, "0")}</span>
      </div>

      <div
        className="about-editorial-copy"
        style={{
          position: "absolute",
          left: 14,
          right: 14,
          bottom: 16,
          opacity: 0,
          transform: "translateY(18px)",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: nameColor,
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(13, width * 0.135),
            lineHeight: 1.14,
            fontWeight: fontWeights.bold,
            letterSpacing: "-0.02em",
            textShadow: nameShadow,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            minHeight: "2.28em",
            overflow: "hidden",
            textWrap: "balance",
          }}
        >
          <LocalizedText text={person.name} />
        </div>
        <div
          style={{
            marginTop: 5,
            color: person.accent,
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(10, width * 0.092),
            lineHeight: 1.15,
            fontWeight: fontWeights.semibold,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            textShadow: roleShadow,
          }}
        >
          <LocalizedText text={person.role} />
        </div>
      </div>
    </button>
  );
}
