"use client";

import Image from "next/image";
import { useState } from "react";
import type { AboutHeroMemberCardProps } from "@/types/about";
import { withThemeOpacity } from "@/styles/colors";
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
  const initials = getAboutHeroInitials(person.name);
  const imageBaseScale = person.imageScale ?? 1.03;
  const imageHoverScale = Number((imageBaseScale + 0.06).toFixed(3));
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
          src={person.imageSrc}
          alt={person.name}
          sizes={
            isMobile
              ? "126px"
              : isTablet
                ? "144px"
                : "(max-width: 1440px) 106px, 106px"
          }
          className="about-editorial-image"
          style={{
            objectFit: "cover",
            objectPosition: person.imagePosition ?? "center",
            filter: "saturate(0.76) brightness(0.76) contrast(1.04)",
            transform: `scale(${imageBaseScale})`,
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
          background:
            "linear-gradient(180deg, rgb(8 8 14 / 0.12) 0%, rgb(8 8 14 / 0.28) 42%, rgb(8 8 14 / 0.84) 100%)",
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
            color: "#ffffff",
            fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
            fontSize: Math.max(13, width * 0.135),
            lineHeight: 1.02,
            fontWeight: fontWeights.bold,
            letterSpacing: "-0.02em",
            textShadow: "0 6px 18px rgb(0 0 0 / 0.34)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <span lang="en">{person.name}</span>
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
            textShadow: "0 4px 14px rgb(0 0 0 / 0.24)",
          }}
        >
          <span lang="en">{person.role}</span>
        </div>
      </div>
    </button>
  );
}
