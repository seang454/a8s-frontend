"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { GuideMascot } from "@/components/home";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
import { formatCopy } from "@/lib/i18n/formatCopy";
import type { AboutHeroSpotlightPanelProps } from "@/types/about";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import {
  getAboutHeroInitials,
} from "./aboutHeroUtils";

export function AboutHeroSpotlightPanel({
  person,
  position,
  total,
  isMobile,
  isTablet,
  onClose,
}: AboutHeroSpotlightPanelProps) {
  const { about } = useAboutI18n();
  const { theme } = useTheme();
  const lane = person.lane ?? person.role;
  const isLightTheme = theme === "light";
  const summary =
    person.summary ??
    formatCopy(about.ui.heroFallbackSummary, {
      name: person.name,
      role: person.role,
    });
  const greetingText = formatCopy(about.ui.heroGreeting, {
    name: person.name,
    role: person.role,
  });
  const spotlightImageWidth = isMobile ? 132 : isTablet ? 140 : 184;
  const memberIndex = String(position + 1).padStart(2, "0");
  const totalLabel = String(total).padStart(2, "0");
  const closeButtonBackground = isLightTheme
    ? withThemeOpacity("surface", 0.92)
    : withThemeOpacity("surfaceStrong", 0.58);
  const portraitBadgeBackground = isLightTheme
    ? withThemeOpacity("surface", 0.9)
    : withThemeOpacity("surfaceStrong", 0.76);
  const portraitBadgeColor = isLightTheme ? themeColors.text : "#ffffff";
  const roleColor = isLightTheme ? withThemeOpacity("text", 0.62) : "#ffffff";
  const spotlightTags = [
    { key: "role", label: person.role, tone: "accent" as const },
    { key: "team", label: about.ui.coreTeam, tone: "muted" as const },
    {
      key: "member",
      label: `${about.ui.memberLabel} ${memberIndex}`,
      tone: "accent" as const,
    },
  ];
  const detailItems = [
    { key: "role", label: about.ui.roleLabel, value: person.role },
    ...(lane && lane !== person.role
      ? [{ key: "lane", label: about.ui.currentLaneLabel, value: lane }]
      : []),
    {
      key: "selected",
      label: about.ui.selectedLabel,
      value: `${memberIndex} / ${totalLabel}`,
    },
  ];
  const mascotCard = (
    <div
      className="about-editorial-mascot-card"
      style={{
        padding: isMobile ? "14px 12px 12px" : "16px 14px 14px",
        borderRadius: "var(--radius-lg)",
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        background: `linear-gradient(180deg, ${withThemeOpacity("surface", 0.52)} 0%, ${withBrandOpacity("primary", 0.06)} 100%)`,
        minHeight: isMobile ? 186 : 214,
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
          <LocalizedText text={about.ui.mascotIntro} />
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

      <div className="about-editorial-mascot-stage">
        <div className="about-editorial-mascot-pop-wrap">
          <div className="about-editorial-mascot-bomb" aria-hidden="true">
            <span className="about-editorial-mascot-bomb-core" />
            <span className="about-editorial-mascot-smoke about-editorial-mascot-smoke-left" />
            <span className="about-editorial-mascot-smoke about-editorial-mascot-smoke-center" />
            <span className="about-editorial-mascot-smoke about-editorial-mascot-smoke-right" />
            <span className="about-editorial-mascot-smoke about-editorial-mascot-smoke-far-left" />
            <span className="about-editorial-mascot-smoke about-editorial-mascot-smoke-far-right" />
            <span className="about-editorial-mascot-ring" />
          </div>
          <GuideMascot
            autoHideMs={4200}
            autoMessageKey={person.name}
            autoShowMessage
            className="about-spotlight-mascot"
            greetingText={greetingText}
          />
        </div>
      </div>

      <div
        style={{
          marginTop: 4,
          color: withThemeOpacity("text", 0.58),
          ...typography.caption,
          fontWeight: fontWeights.medium,
          letterSpacing: "0.04em",
          textAlign: "center",
        }}
      >
        <LocalizedText text={about.ui.clickMascotReplay} />
      </div>
    </div>
  );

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
        aria-label={about.ui.closeMemberSpotlightLabel}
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
          background: closeButtonBackground,
          color: withThemeOpacity("text", isLightTheme ? 0.7 : 0.58),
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
              ? `${spotlightImageWidth}px minmax(0, 1fr)`
              : `${spotlightImageWidth}px minmax(0, 1.25fr) minmax(210px, 0.92fr)`,
          gap: isMobile ? 14 : isTablet ? 18 : 24,
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            position: "relative",
            width: isMobile ? "min(100%, 148px)" : spotlightImageWidth,
            aspectRatio: "0.76 / 1",
            overflow: "hidden",
            background: withThemeOpacity("surface", 0.72),
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            boxShadow: `0 14px 24px ${withThemeOpacity("shadow", 0.08)}`,
            margin: isMobile ? "0 auto" : 0,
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
              src={getPublicAssetUrl(person.imageSrc)}
              alt={person.name}
              sizes={`${spotlightImageWidth}px`}
              style={{
                objectFit: "cover",
                objectPosition: person.imagePosition ?? "center",
                transform: `scale(${person.imageScale ?? 1})`,
              }}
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
                background: portraitBadgeBackground,
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                color: portraitBadgeColor,
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                boxShadow: isLightTheme
                  ? `0 10px 20px ${withThemeOpacity("shadow", 0.08)}`
                  : "none",
                }}
              >
              <LocalizedText text={about.ui.selected} />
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
            {spotlightTags.map((tag) => (
                <span
                  key={tag.key}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "6px 10px",
                    borderRadius: "999px",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: withThemeOpacity("surface", 0.44),
                    color:
                      tag.tone === "muted" ? themeColors.textMuted : person.accent,
                    ...typography.caption,
                    fontWeight: fontWeights.semibold,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  <LocalizedText text={tag.label} />
                </span>
              ))}
          </div>

          <div
            style={{
              marginTop: isMobile ? 12 : 16,
              color: themeColors.text,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 26 : isTablet ? 34 : 42,
              lineHeight: 1.12,
              fontWeight: fontWeights.black,
              letterSpacing: "-0.05em",
            }}
          >
            <LocalizedText text={person.name} />
          </div>

          <div
            style={{
              marginTop: 8,
              color: roleColor,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 12 : 13,
              lineHeight: 1.35,
              fontWeight: fontWeights.semibold,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            <LocalizedText text={person.role} />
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
            <LocalizedText text={summary} />
          </p>

          {isMobile ? (
            <div
              style={{
                marginTop: 16,
              }}
            >
              {mascotCard}
            </div>
          ) : null}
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
            {mascotCard}
            {detailItems.map((item) => (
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
                  <LocalizedText text={item.label} />
                </div>
                <div
                  style={{
                    marginTop: 8,
                    fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                    fontSize: item.key === "selected" ? 24 : 18,
                    lineHeight: 1,
                    fontWeight: fontWeights.bold,
                    color: item.key === "lane" ? person.accent : themeColors.text,
                    letterSpacing: item.key === "selected" ? "-0.05em" : "-0.03em",
                  }}
                >
                  <LocalizedText text={item.value} />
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
              <LocalizedText text={about.ui.tapPortraitsToSwitch} />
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
              <span lang="en">{memberIndex} / {totalLabel}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
