"use client";

import Image from "next/image";
import { X } from "lucide-react";
import type { AboutHeroSpotlightPanelProps } from "@/types/about";
import { brandColors, themeColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import {
  getAboutHeroInitials,
  getAboutHeroLane,
  getAboutHeroSummary,
} from "./aboutHeroUtils";

export function AboutHeroSpotlightPanel({
  person,
  position,
  total,
  isMobile,
  isTablet,
  onClose,
}: AboutHeroSpotlightPanelProps) {
  const lane = getAboutHeroLane(person);
  const summary = getAboutHeroSummary(person);

  return (
    <div
      className="about-editorial-spotlight-panel"
      style={{
        position: "relative",
        overflow: "hidden",
        padding: isMobile ? "16px" : isTablet ? "18px 20px" : "22px 24px",
        borderRadius: "var(--radius-2xl)",
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.92)} 0%, ${withBrandOpacity("primary", 0.08)} 48%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
        boxShadow: `0 16px 34px ${withThemeOpacity("shadow", 0.08)}`,
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, transparent 0%, ${withBrandOpacity("primary", 0.05)} 100%)`,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        className="about-editorial-spotlight-line"
        style={{
          position: "absolute",
          left: 18,
          right: 18,
          top: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent 0%, ${person.accent} 18%, ${brandColors.primary} 52%, ${person.accent} 82%, transparent 100%)`,
          opacity: 0.9,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: isMobile ? 12 : 20,
          top: isMobile ? 12 : 14,
          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
          fontSize: isMobile ? 58 : isTablet ? 78 : 110,
          lineHeight: 0.88,
          fontWeight: fontWeights.black,
          letterSpacing: "-0.08em",
          color: withThemeOpacity("text", 0.045),
          pointerEvents: "none",
        }}
      >
        <span lang="en">{String(position + 1).padStart(2, "0")}</span>
      </div>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: isMobile ? -34 : -22,
          bottom: isMobile ? -48 : -72,
          width: isMobile ? 140 : 220,
          height: isMobile ? 140 : 220,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.16)} 0%, transparent 68%)`,
          filter: "blur(12px)",
          pointerEvents: "none",
        }}
      />

      <button
        type="button"
        className="about-editorial-close"
        aria-label="Close member spotlight"
        onClick={onClose}
        style={{
          position: "absolute",
          right: isMobile ? 12 : 16,
          top: isMobile ? 12 : 16,
          zIndex: 2,
          width: isMobile ? 34 : 38,
          height: isMobile ? 34 : 38,
          borderRadius: "999px",
          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
          background: withThemeOpacity("surfaceStrong", 0.66),
          color: withThemeOpacity("text", 0.68),
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <X size={isMobile ? 16 : 18} strokeWidth={2.2} />
      </button>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "grid",
          gridTemplateColumns: isMobile
            ? "94px minmax(0, 1fr)"
            : isTablet
              ? "120px minmax(0, 1fr)"
              : "156px minmax(0, 1.35fr) minmax(200px, 0.9fr)",
          gap: isMobile ? 14 : isTablet ? 18 : 24,
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            position: "relative",
            width: isMobile ? 94 : isTablet ? 120 : 156,
            aspectRatio: "0.76 / 1",
            overflow: "hidden",
            background: withThemeOpacity("surface", 0.72),
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            boxShadow: `0 14px 24px ${withThemeOpacity("shadow", 0.08)}`,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(180deg, transparent 12%, ${withBrandOpacity("primary", 0.04)} 100%)`,
              zIndex: 1,
              pointerEvents: "none",
            }}
          />
          {person.imageSrc ? (
            <Image
              fill
              src={person.imageSrc}
              alt={person.name}
              sizes={isMobile ? "94px" : isTablet ? "120px" : "156px"}
              style={{ objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: withThemeOpacity("text", 0.32),
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isMobile ? 24 : 30,
                fontWeight: fontWeights.black,
                letterSpacing: "-0.04em",
                background: `linear-gradient(160deg, ${person.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
              }}
            >
              <span lang="en">{getAboutHeroInitials(person.name)}</span>
            </div>
          )}
          <div
            style={{
              position: "absolute",
              left: 10,
              right: 10,
              bottom: 10,
              zIndex: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span
              style={{
                padding: "5px 8px",
                borderRadius: "999px",
                background: withThemeOpacity("surfaceStrong", 0.76),
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                color: "#ffffff",
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
              }}
            >
              <span lang="en">Selected</span>
            </span>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: person.accent,
                boxShadow: `0 0 0 5px ${withBrandOpacity("primary", 0.16)}`,
                flexShrink: 0,
              }}
            />
          </div>
        </div>

        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {[lane, "A8S Core Team", `Member ${String(position + 1).padStart(2, "0")}`].map(
              (tag) => (
                <span
                  key={tag}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "6px 10px",
                    borderRadius: "999px",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: withThemeOpacity("surface", 0.44),
                    color: tag === "A8S Core Team" ? themeColors.textMuted : person.accent,
                    ...typography.caption,
                    fontWeight: fontWeights.semibold,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  <span lang="en">{tag}</span>
                </span>
              ),
            )}
          </div>

          <div
            style={{
              marginTop: isMobile ? 12 : 16,
              color: themeColors.text,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 26 : isTablet ? 34 : 42,
              lineHeight: 0.92,
              fontWeight: fontWeights.black,
              letterSpacing: "-0.05em",
            }}
          >
            <span lang="en">{person.name}</span>
          </div>

          <div
            style={{
              marginTop: 6,
              color: "#ffffff",
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 12 : 13,
              lineHeight: 1.2,
              fontWeight: fontWeights.semibold,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              opacity: 0.92,
            }}
          >
            <span lang="en">{person.role}</span>
          </div>

          <p
            style={{
              margin: "14px 0 0",
              maxWidth: 580,
              color: themeColors.textMuted,
              ...typography.body,
              fontSize: isMobile ? 14 : 15,
              lineHeight: 1.72,
            }}
          >
            <span lang="en">{summary}</span>
          </p>
        </div>

        {!isMobile ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr",
              gap: 10,
              alignContent: "start",
            }}
          >
            {[
              { label: "Current Lane", value: lane },
              {
                label: "Selected",
                value: `${String(position + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
              },
              { label: "Interaction", value: "Click portraits" },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: "12px 14px",
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: withThemeOpacity("surface", 0.4),
                  minHeight: 74,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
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
                  <span lang="en">{item.label}</span>
                </div>
                <div
                  style={{
                    marginTop: 8,
                    fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                    fontSize: item.label === "Selected" ? 24 : 18,
                    lineHeight: 1,
                    fontWeight: fontWeights.bold,
                    color: item.label === "Current Lane" ? person.accent : themeColors.text,
                    letterSpacing: item.label === "Selected" ? "-0.05em" : "-0.03em",
                  }}
                >
                  <span lang="en">{item.value}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              gridColumn: "1 / -1",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingTop: 4,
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
              <span lang="en">Tap portraits to switch</span>
            </div>
            <div
              style={{
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: 20,
                lineHeight: 1,
                fontWeight: fontWeights.bold,
                color: themeColors.text,
                letterSpacing: "-0.04em",
              }}
            >
              <span lang="en">
                {String(position + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
