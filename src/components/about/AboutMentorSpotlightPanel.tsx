"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { GuideMascot } from "@/components/home";
import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type { AboutPerson } from "@/types/about";

function getMentorInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getMentorGreeting(person: AboutPerson) {
  return `Meet ${person.name}. ${person.role} guiding A8S with sharper direction and stronger delivery.`;
}

export function AboutMentorSpotlightPanel({
  person,
  index,
  isMobile,
  isTablet,
  onClose,
}: {
  person: AboutPerson;
  index: number;
  isMobile: boolean;
  isTablet: boolean;
  onClose: () => void;
}) {
  const portraitWidth = isMobile ? 122 : isTablet ? 156 : 188;
  const greetingText = getMentorGreeting(person);

  return (
    <div
      className="about-mentor-spotlight-panel"
      style={{
        position: "relative",
        overflow: "hidden",
        padding: isMobile ? "16px" : isTablet ? "18px 20px" : "22px 24px",
        borderRadius: "var(--radius-2xl)",
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withBrandOpacity("primary", 0.08)} 54%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
        boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.08)}`,
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, transparent 0%, ${withBrandOpacity("primary", 0.04)} 100%)`,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        className="about-mentor-spotlight-line"
        style={{
          position: "absolute",
          left: 18,
          right: 18,
          top: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent 0%, ${person.accent} 20%, ${brandColors.primary} 54%, ${person.accent} 82%, transparent 100%)`,
          opacity: 0.92,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: isMobile ? 12 : 18,
          top: isMobile ? 16 : 14,
          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
          fontSize: isMobile ? 54 : isTablet ? 72 : 96,
          lineHeight: 0.9,
          fontWeight: fontWeights.black,
          letterSpacing: "-0.08em",
          color: withThemeOpacity("text", 0.045),
          pointerEvents: "none",
        }}
      >
        <span lang="en">{String(index + 1).padStart(2, "0")}</span>
      </div>

      <button
        type="button"
        aria-label="Close mentor spotlight"
        onClick={onClose}
        style={{
          position: "absolute",
          right: isMobile ? 8 : 10,
          top: isMobile ? 8 : 10,
          zIndex: 2,
          width: isMobile ? 30 : 32,
          height: isMobile ? 30 : 32,
          borderRadius: "999px",
          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
          background: withThemeOpacity("surfaceStrong", 0.6),
          color: withThemeOpacity("text", 0.62),
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <X size={isMobile ? 14 : 15} strokeWidth={2.2} />
      </button>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "grid",
          gridTemplateColumns: isMobile
            ? "1fr"
            : isTablet
              ? `${portraitWidth}px minmax(0, 1fr)`
              : `${portraitWidth}px minmax(0, 1.1fr) minmax(230px, 0.96fr)`,
          gap: isMobile ? 16 : isTablet ? 18 : 24,
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            position: "relative",
            width: isMobile ? "100%" : portraitWidth,
            maxWidth: isMobile ? 164 : portraitWidth,
            aspectRatio: "0.78 / 1",
            margin: isMobile ? "0 auto" : 0,
            overflow: "hidden",
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            background: withThemeOpacity("surface", 0.74),
            boxShadow: `0 14px 28px ${withThemeOpacity("shadow", 0.08)}`,
          }}
        >
          {person.imageSrc ? (
            <Image
              fill
              src={person.imageSrc}
              alt={person.name}
              sizes={isMobile ? "164px" : `${portraitWidth}px`}
              style={{ objectFit: "cover", objectPosition: "center" }}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: withThemeOpacity("text", 0.28),
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isMobile ? 28 : 34,
                fontWeight: fontWeights.black,
                letterSpacing: "-0.04em",
                background: `linear-gradient(160deg, ${person.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
              }}
            >
              <span lang="en">{getMentorInitials(person.name)}</span>
            </div>
          )}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "auto 10px 10px 10px",
              height: 60,
              borderRadius: "999px",
              background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.12)} 0%, ${withBrandOpacity("primary", 0.18)} 50%, ${withBrandOpacity("secondary", 0.12)} 100%)`,
              filter: "blur(16px)",
            }}
          />
        </div>

        <div
          style={{
            minWidth: 0,
            display: "grid",
            alignContent: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {[person.role, person.lane ?? "Mentor Guide"].map((tag) => (
              <span
                key={tag}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  minHeight: 32,
                  padding: "8px 14px",
                  borderRadius: "var(--radius-pill)",
                  border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                  background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
                  color: brandColors.primary,
                  ...typography.caption,
                  fontSize: 11,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                }}
              >
                <LocalizedText text={tag} />
              </span>
            ))}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <h3
              style={{
                margin: 0,
                color: themeColors.text,
                ...typography.title,
                fontSize: isMobile ? 28 : isTablet ? 34 : 40,
                lineHeight: 1,
                letterSpacing: "-0.04em",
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
                fontSize: isMobile ? 14 : 16,
              }}
            >
              <span
                style={{
                  width: 46,
                  height: 2,
                  borderRadius: "999px",
                  background: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                }}
              />
              <span lang="en">Mentor spotlight</span>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              maxWidth: 560,
              color: themeColors.textMuted,
              ...typography.body,
              fontSize: isMobile ? 14 : 16,
              lineHeight: 1.72,
            }}
          >
            <LocalizedText
              text={
                person.summary ??
                `${person.name} supports the A8S team with stronger direction, sharper feedback, and better delivery confidence.`
              }
            />
          </p>
        </div>

        <div
          style={{
            display: "grid",
            alignContent: "stretch",
          }}
        >
          <div
            style={{
              padding: isMobile ? "14px 12px 12px" : "16px 14px 14px",
              borderRadius: "var(--radius-lg)",
              border: `1px solid ${withThemeOpacity("text", 0.08)}`,
              background: `linear-gradient(180deg, ${withThemeOpacity("surface", 0.54)} 0%, ${withBrandOpacity("primary", 0.06)} 100%)`,
              minHeight: isMobile ? 190 : 220,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <div
                style={{
                  ...typography.caption,
                  fontWeight: fontWeights.semibold,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: withThemeOpacity("text", 0.54),
                }}
              >
                <span lang="en">Mascot intro</span>
              </div>
              <div
                style={{
                  ...typography.caption,
                  fontWeight: fontWeights.semibold,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: person.accent,
                }}
              >
                <LocalizedText text={person.role} />
              </div>
            </div>

            <div
              style={{
                marginTop: 12,
                display: "grid",
                justifyItems: "center",
              }}
            >
              <GuideMascot
                autoHideMs={4200}
                autoMessageKey={`mentor-${person.name}`}
                autoShowMessage
                className="about-spotlight-mascot"
                greetingText={greetingText}
              />
            </div>

            <div
              style={{
                marginTop: 8,
                color: withThemeOpacity("text", 0.58),
                ...typography.caption,
                fontWeight: fontWeights.medium,
                letterSpacing: "0.04em",
                textAlign: "center",
              }}
            >
              <span lang="en">Click the mascot to replay the intro.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
