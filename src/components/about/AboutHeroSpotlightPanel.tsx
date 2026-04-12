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
      <div className="flex items-center justify-between gap-2"
      >
        <div className="type-caption weight-semibold uppercase"
          style={{
            letterSpacing: "0.12em",
            color: withThemeOpacity("text", 0.54),
          }}
        >
          <LocalizedText text={about.ui.mascotIntro} />
        </div>
        <div className="type-caption weight-semibold uppercase"
          style={{
            letterSpacing: "0.08em",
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

      <div className="mt-1 type-caption weight-medium text-center"
        style={{
          color: withThemeOpacity("text", 0.58),
          letterSpacing: "0.04em",
        }}
      >
        <LocalizedText text={about.ui.clickMascotReplay} />
      </div>
    </div>
  );

  return (
    <div
      className="about-editorial-spotlight-panel relative overflow-hidden"
      style={{
        padding: isMobile ? "16px" : isTablet ? "18px 20px" : "22px 24px",
        borderRadius: "var(--radius-2xl)",
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.92)} 0%, ${withBrandOpacity("primary", 0.08)} 48%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
        boxShadow: `0 16px 34px ${withThemeOpacity("shadow", 0.08)}`,
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${withBrandOpacity("primary", 0.05)} 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="about-editorial-spotlight-line absolute left-[18px] right-[18px] top-0 h-0.5 opacity-[0.9]"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${person.accent} 18%, ${brandColors.primary} 52%, ${person.accent} 82%, transparent 100%)`,
        }}
      />
      <div className="absolute weight-black pointer-events-none"
        aria-hidden="true"
        style={{
          right: isMobile ? 12 : 20,
          top: isMobile ? 12 : 14,
          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
          fontSize: isMobile ? 58 : isTablet ? 78 : 110,
          lineHeight: 0.88,
          letterSpacing: "-0.08em",
          color: withThemeOpacity("text", 0.045),
        }}
      >
        <span lang="en">{String(position + 1).padStart(2, "0")}</span>
      </div>
      <div className="absolute rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          left: isMobile ? -34 : -22,
          bottom: isMobile ? -48 : -72,
          width: isMobile ? 140 : 220,
          height: isMobile ? 140 : 220,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.16)} 0%, transparent 68%)`,
          filter: "blur(12px)",
        }}
      />

      <button
        type="button"
        className="about-editorial-close absolute z-[2] rounded-full inline-flex items-center justify-center cursor-pointer"
        aria-label={about.ui.closeMemberSpotlightLabel}
        onClick={onClose}
        style={{
          right: isMobile ? 8 : 10,
          top: isMobile ? 8 : 10,
          width: isMobile ? 30 : 32,
          height: isMobile ? 30 : 32,
          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
          background: closeButtonBackground,
          color: withThemeOpacity("text", isLightTheme ? 0.7 : 0.58),
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <X size={isMobile ? 14 : 15} strokeWidth={2.2} />
      </button>

      <div className="relative z-[1] grid items-stretch"
        style={{
          gridTemplateColumns: isMobile
            ? "1fr"
            : isTablet
              ? `${spotlightImageWidth}px minmax(0, 1fr)`
              : `${spotlightImageWidth}px minmax(0, 1.25fr) minmax(210px, 0.92fr)`,
          gap: isMobile ? 14 : isTablet ? 18 : 24,
        }}
      >
        <div className="relative aspect-[0.76_/_1] overflow-hidden"
          style={{
            width: isMobile ? "min(100%, 148px)" : spotlightImageWidth,
            background: withThemeOpacity("surface", 0.72),
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            boxShadow: `0 14px 24px ${withThemeOpacity("shadow", 0.08)}`,
            margin: isMobile ? "0 auto" : 0,
          }}
        >
          <div className="absolute inset-0 z-[1] pointer-events-none"
            aria-hidden="true"
            style={{
              background: `linear-gradient(180deg, transparent 12%, ${withBrandOpacity("primary", 0.04)} 100%)`,
            }}
          />
          {person.imageSrc ? (
            <Image className="object-cover"
              fill
              src={getPublicAssetUrl(person.imageSrc)}
              alt={person.name}
              sizes={`${spotlightImageWidth}px`}
              style={{
                objectPosition: person.imagePosition ?? "center",
                transform: `scale(${person.imageScale ?? 1})`,
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center weight-black"
              style={{
                color: withThemeOpacity("text", 0.32),
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isMobile ? 24 : 30,
                letterSpacing: "-0.04em",
                background: `linear-gradient(160deg, ${person.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
              }}
            >
              <span lang="en">{getAboutHeroInitials(person.name)}</span>
            </div>
          )}
          <div className="absolute left-[10px] right-[10px] bottom-[10px] z-[2] flex items-center justify-between gap-2"
            >
              <span className="rounded-full type-caption weight-semibold uppercase"
                style={{
                  padding: "5px 8px",
                  background: portraitBadgeBackground,
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  color: portraitBadgeColor,
                  letterSpacing: "0.1em",
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  boxShadow: isLightTheme
                  ? `0 10px 20px ${withThemeOpacity("shadow", 0.08)}`
                  : "none",
                }}
              >
              <LocalizedText text={about.ui.selected} />
            </span>
            <span className="w-2.5 h-2.5 rounded-full"
              style={{
                background: person.accent,
                boxShadow: `0 0 0 5px ${withBrandOpacity("primary", 0.16)}`,
                flexShrink: 0,
              }}
            />
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap gap-2"
          >
            {spotlightTags.map((tag) => (
                <span className="inline-flex items-center rounded-full type-caption weight-semibold uppercase"
                  key={tag.key}
                  style={{
                    padding: "6px 10px",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: withThemeOpacity("surface", 0.44),
                    color:
                      tag.tone === "muted" ? themeColors.textMuted : person.accent,
                    letterSpacing: "0.08em",
                  }}
                >
                  <LocalizedText text={tag.label} />
                </span>
              ))}
          </div>

          <div className="text-content weight-black"
            style={{
              marginTop: isMobile ? 12 : 16,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 26 : isTablet ? 34 : 42,
              lineHeight: 1.12,
              letterSpacing: "-0.05em",
            }}
          >
            <LocalizedText text={person.name} />
          </div>

          <div className="mt-2 weight-semibold uppercase"
            style={{
              color: roleColor,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: isMobile ? 12 : 13,
              lineHeight: 1.35,
              letterSpacing: "0.14em",
            }}
          >
            <LocalizedText text={person.role} />
          </div>

          <p className="max-w-[580px] text-muted type-body"
            style={{
              margin: "14px 0 0",
              fontSize: isMobile ? 14 : 15,
              lineHeight: 1.72,
            }}
          >
            <LocalizedText text={summary} />
          </p>

          {isMobile ? (
            <div className="mt-4"
            >
              {mascotCard}
            </div>
          ) : null}
        </div>

        {!isMobile ? (
          <div className="grid gap-2.5 content-start"
            style={{
              gridTemplateColumns: "1fr",
            }}
          >
            {mascotCard}
            {detailItems.map((item) => (
              <div className="min-h-[74px] flex flex-col justify-between"
                key={item.label}
                style={{
                  padding: "12px 14px",
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: withThemeOpacity("surface", 0.4),
                }}
              >
                <div className="type-caption weight-semibold uppercase"
                  style={{
                    letterSpacing: "0.12em",
                    color: withThemeOpacity("text", 0.54),
                  }}
                >
                  <LocalizedText text={item.label} />
                </div>
                <div className="mt-2 weight-bold"
                  style={{
                    fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                    fontSize: item.key === "selected" ? 24 : 18,
                    lineHeight: 1,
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
          <div className="col-span-full flex items-center justify-between gap-3 pt-1"
          >
            <div className="type-caption weight-semibold uppercase"
              style={{
                letterSpacing: "0.12em",
                color: withThemeOpacity("text", 0.54),
              }}
          >
              <LocalizedText text={about.ui.tapPortraitsToSwitch} />
            </div>
            <div className="weight-bold text-content"
              style={{
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: 20,
                lineHeight: 1,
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
