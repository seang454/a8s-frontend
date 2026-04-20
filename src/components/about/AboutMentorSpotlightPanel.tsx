"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { GuideMascot } from "@/components/home";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
import { formatCopy } from "@/lib/i18n/formatCopy";
import { brandColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { getResponsiveTitleTypography } from "@/styles/typography";
import type { AboutPerson } from "@/types/about";

function getMentorInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
  const { about } = useAboutI18n();
  const { theme } = useTheme();
  const portraitWidth = isMobile ? 132 : isTablet ? 172 : 216;
  const isLightTheme = theme === "light";
  const greetingText = formatCopy(about.ui.mentorGreeting, {
    name: person.name,
    role: person.role,
  });

  return (
    <div
      className="about-mentor-spotlight-panel relative overflow-hidden"
      style={{
        padding: isMobile ? "18px" : isTablet ? "22px 24px" : "26px 30px",
        borderRadius: "var(--radius-2xl)",
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withBrandOpacity("primary", 0.08)} 54%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
        boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.08)}`,
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${withBrandOpacity("primary", 0.04)} 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="about-mentor-spotlight-line absolute left-4.5 right-4.5 top-0 h-0.5 opacity-92"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${person.accent} 20%, ${brandColors.primary} 54%, ${person.accent} 82%, transparent 100%)`,
        }}
      />
      <div className="absolute weight-black pointer-events-none"
        aria-hidden="true"
        style={{
          right: isMobile ? 12 : 18,
          top: isMobile ? 16 : 14,
          fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
          fontSize: isMobile ? 54 : isTablet ? 72 : 96,
          lineHeight: 0.9,
          letterSpacing: "-0.08em",
          color: withThemeOpacity("text", 0.045),
        }}
      >
        <span lang="en">{String(index + 1).padStart(2, "0")}</span>
      </div>

      <button className="absolute z-2 rounded-full inline-flex items-center justify-center cursor-pointer"
        type="button"
        aria-label={about.ui.closeMentorSpotlightLabel}
        onClick={onClose}
        style={{
          right: isMobile ? 8 : 10,
          top: isMobile ? 8 : 10,
          width: isMobile ? 30 : 32,
          height: isMobile ? 30 : 32,
          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
          background: isLightTheme
            ? withThemeOpacity("surface", 0.92)
            : withThemeOpacity("surfaceStrong", 0.6),
          color: withThemeOpacity("text", isLightTheme ? 0.7 : 0.62),
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <X size={isMobile ? 14 : 15} strokeWidth={2.2} />
      </button>

      <div className="relative z-1 grid items-stretch"
        style={{
          gridTemplateColumns: isMobile
            ? "1fr"
            : isTablet
              ? `${portraitWidth}px minmax(0, 1fr)`
              : `${portraitWidth}px minmax(0, 1.08fr) minmax(280px, 1fr)`,
          gap: isMobile ? 20 : isTablet ? 26 : 34,
        }}
      >
        <div className="relative aspect-[0.78_/_1] overflow-hidden"
          style={{
            width: isMobile ? "100%" : portraitWidth,
            maxWidth: isMobile ? 176 : portraitWidth,
            margin: isMobile ? "0 auto" : 0,
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            background: withThemeOpacity("surface", 0.74),
            boxShadow: `0 14px 28px ${withThemeOpacity("shadow", 0.08)}`,
          }}
        >
          {person.imageSrc ? (
            <Image className="object-cover"
              fill
              src={getPublicAssetUrl(person.imageSrc)}
              alt={person.name}
              sizes={isMobile ? "164px" : `${portraitWidth}px`}
              style={{
                objectPosition: person.imagePosition ?? "center",
                transform: `scale(${person.imageScale ?? 1})`,
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center weight-black"
              style={{
                color: withThemeOpacity("text", 0.28),
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isMobile ? 28 : 34,
                letterSpacing: "-0.04em",
                background: `linear-gradient(160deg, ${person.accent}40 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 100%)`,
              }}
            >
              <span lang="en">{getMentorInitials(person.name)}</span>
            </div>
          )}
          <div className="absolute h-15 rounded-full"
            aria-hidden="true"
            style={{
              inset: "auto 10px 10px 10px",
              background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.12)} 0%, ${withBrandOpacity("primary", 0.18)} 50%, ${withBrandOpacity("secondary", 0.12)} 100%)`,
              filter: "blur(16px)",
            }}
          />
        </div>

        <div className="min-w-0 grid content-center gap-4.5"
          style={{
            paddingInline: isMobile ? 0 : 6,
          }}
        >
          <div className="flex flex-wrap gap-2"
          >
            {[person.role, person.lane ?? about.ui.mentorGuide].map((tag) => (
              <span className="inline-flex items-center gap-2 min-h-8 text-primary type-caption uppercase"
                key={tag}
                style={{
                  padding: "8px 14px",
                  borderRadius: "var(--radius-pill)",
                  border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                  background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
                  fontSize: 11,
                  letterSpacing: "0.1em",
                }}
              >
                <LocalizedText text={tag} />
              </span>
            ))}
          </div>

          <div className="grid gap-2.5">
            <h3 className="m-0 text-content type-title"
              style={{
                ...getResponsiveTitleTypography(
                  isMobile ? 640 : isTablet ? 1024 : 1440,
                  {
                    fontSize: {
                      mobile: 30,
                      tablet: 38,
                      desktop: 44,
                    },
                    lineHeight: {
                      default: 1.12,
                    },
                    letterSpacing: "-0.04em",
                  },
                ),
              }}
            >
              <LocalizedText text={person.name} />
            </h3>
            <div className="inline-flex items-center gap-2.5 text-primary type-body-strong"
              style={{
                fontSize: isMobile ? 15 : 17,
              }}
            >
              <span className="w-11.5 h-0.5 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
                }}
              />
              <LocalizedText text={about.ui.mentorSpotlight} />
            </div>
          </div>

          <p className="m-0 max-w-155 text-muted type-body"
            style={{
              fontSize: isMobile ? 14 : 16,
              lineHeight: 1.75,
            }}
          >
            <LocalizedText
              text={
                person.summary ??
                formatCopy(about.ui.mentorPanelFallbackSummary, {
                  name: person.name,
                })
              }
            />
          </p>
        </div>

        <div className="grid"
          style={{
            alignContent: "stretch",
          }}
        >
          <div
            style={{
              padding: isMobile ? "16px 14px 14px" : "18px 16px 16px",
              borderRadius: "var(--radius-lg)",
              border: `1px solid ${withThemeOpacity("text", 0.08)}`,
              background: `linear-gradient(180deg, ${withThemeOpacity("surface", 0.54)} 0%, ${withBrandOpacity("primary", 0.06)} 100%)`,
              minHeight: isMobile ? 212 : 250,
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

            <div
              className="about-editorial-mascot-stage about-mentor-spotlight-mascot-stage mt-3"
            >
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
                  autoMessageKey={`mentor-${person.name}`}
                  autoShowMessage
                  className="about-mentor-spotlight-mascot"
                  greetingText={greetingText}
                />
              </div>
            </div>

            <div className="mt-2 type-caption weight-medium text-center"
              style={{
                color: withThemeOpacity("text", 0.58),
                letterSpacing: "0.04em",
              }}
            >
              <LocalizedText text={about.ui.clickMascotReplay} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
