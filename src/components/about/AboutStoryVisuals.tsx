import {
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import type { AboutStoryCard } from "@/types/about";
import { AboutStoryIcon } from "./aboutIcons";

function HistoryFeatureVisual({
  card,
  compact,
  isPhone,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
}) {
  return (
    <div
      className="about-story-feature-visual relative overflow-hidden"
      style={{
        minHeight: isPhone ? 232 : compact ? 280 : 420,
        borderRadius: "var(--radius-2xl)",
        background: createGlassSurface({
          angle: 148,
          strongOpacity: 0.96,
          surfaceOpacity: 0.86,
          accentOpacity: 0.08,
        }),
        border: createGlassBorder(0.16),
        boxShadow: createGlassShadow(0.12),
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 16% 18%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 28%), radial-gradient(circle at 86% 88%, ${withBrandOpacity("secondary", 0.14)} 0%, transparent 30%)`,
        }}
      />

      <div
        className="about-story-feature-window absolute overflow-hidden"
        style={{
          left: isPhone ? 14 : compact ? 18 : 30,
          top: isPhone ? 14 : compact ? 18 : 28,
          width: isPhone ? "74%" : compact ? "68%" : "60%",
          height: isPhone ? 144 : compact ? 168 : 232,
          borderRadius: "var(--radius-xl)",
          border: createGlassBorder(0.1),
          background: createGlassSurface({
            angle: 160,
            strongOpacity: 0.9,
            surfaceOpacity: 0.68,
            accentOpacity: 0.04,
          }),
          boxShadow: createGlassShadow(0.12),
        }}
      >
        <div
          className="flex items-center gap-1.75"
          style={{
            padding: isPhone
              ? "10px 12px 9px"
              : compact
                ? "12px 14px 10px"
                : "14px 18px 12px",
          }}
        >
          {[0, 1, 2].map((dot) => (
            <span
              className="w-2 h-2 rounded-full"
              key={dot}
              style={{
                background: withThemeOpacity("text", 0.6),
                opacity: 0.72 - dot * 0.12,
              }}
            />
          ))}
        </div>
        <svg
          className="absolute w-[calc(100%_-_24px)] h-[calc(100%_-_58px)]"
          viewBox="0 0 320 170"
          aria-hidden="true"
          style={{
            inset: isPhone
              ? "36px 10px 10px"
              : compact
                ? "42px 12px 12px"
                : "50px 16px 16px",
          }}
        >
          <defs>
            <linearGradient id="about-history-line" x1="0%" x2="100%">
              <stop
                offset="0%"
                stopColor={withBrandOpacity("secondary", 0.92)}
              />
              <stop
                offset="100%"
                stopColor={withBrandOpacity("primary", 0.98)}
              />
            </linearGradient>
          </defs>
          <path
            d="M8 110 C56 108, 86 52, 126 68 S206 136, 246 88 S300 42, 312 82"
            fill="none"
            stroke="url(#about-history-line)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {[34, 90, 154, 224, 286].map((x, pointIndex) => (
            <circle
              key={x}
              cx={x}
              cy={[104, 72, 80, 112, 62][pointIndex]}
              r="5.5"
              fill="white"
              opacity="0.88"
            />
          ))}
        </svg>
      </div>

      <div
        className="about-story-feature-console absolute"
        style={{
          right: isPhone ? 14 : compact ? 16 : 26,
          bottom: isPhone ? 14 : compact ? 18 : 30,
          width: isPhone ? 122 : compact ? 138 : 188,
          height: isPhone ? 108 : compact ? 128 : 162,
          borderRadius: "var(--radius-xl)",
          border: createGlassBorder(0.18),
          background: createGlassSurface({
            angle: 160,
            strongOpacity: 0.94,
            surfaceOpacity: 0.76,
            accentOpacity: 0.06,
          }),
          boxShadow: createGlassShadow(0.12),
        }}
      >
        <div
          className="absolute grid"
          style={{
            top: isPhone ? 12 : compact ? 16 : 22,
            left: isPhone ? 12 : compact ? 14 : 18,
            right: isPhone ? 12 : compact ? 14 : 18,
            gap: isPhone ? 8 : 10,
          }}
        >
          <div
            className="h-1.5 rounded-full"
            style={{
              width: isPhone ? 42 : compact ? 48 : 64,
              background: withBrandOpacity("primary", 0.94),
            }}
          />
          <div
            className="w-full h-2 rounded-full"
            style={{
              background: withThemeOpacity("text", 0.12),
            }}
          />
          <div
            className="w-[74%] h-2 rounded-full"
            style={{
              background: withThemeOpacity("text", 0.1),
            }}
          />
          <div
            className="w-[62%] h-2 rounded-full"
            style={{
              background: withThemeOpacity("text", 0.08),
            }}
          />
        </div>
      </div>

      <div
        className="about-story-feature-orb absolute rounded-full flex items-center justify-center"
        style={{
          right: isPhone ? 64 : compact ? 76 : 116,
          top: isPhone ? 100 : compact ? 112 : 136,
          width: isPhone ? 76 : compact ? 84 : 110,
          height: isPhone ? 76 : compact ? 84 : 110,
          background: `radial-gradient(circle at 34% 30%, ${withBrandOpacity("primary", 0.24)} 0%, ${withThemeOpacity("surfaceStrong", 0.96)} 62%, ${withThemeOpacity("surface", 0.82)} 100%)`,
          border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
          boxShadow: `0 0 0 18px ${withBrandOpacity("primary", 0.05)}, 0 20px 48px ${withThemeOpacity("shadow", 0.14)}`,
        }}
      >
        <AboutStoryIcon
          iconKey={card.iconKey}
          size={isPhone ? 30 : compact ? 34 : 46}
          color={card.accent}
        />
      </div>
    </div>
  );
}

function SupportFeatureVisual({
  card,
  compact,
  isPhone,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
}) {
  return (
    <div
      className="about-story-support-visual relative overflow-hidden flex items-center justify-center"
      style={{
        minHeight: isPhone ? 232 : compact ? 280 : 420,
        borderRadius: "var(--radius-2xl)",
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`,
        border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
      }}
    >
      <div className="about-story-support-sheen" aria-hidden="true" />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${card.reverse ? "84%" : "16%"} 20%, ${withBrandOpacity("primary", 0.18)} 0%, transparent 28%), radial-gradient(circle at ${card.reverse ? "18%" : "86%"} 84%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 28%)`,
        }}
      />
      <div
        className="absolute"
        style={{
          top: isPhone ? 20 : compact ? 26 : 38,
          [card.reverse ? "right" : "left"]: isPhone
            ? 18
            : compact
              ? 22
              : 30,
          width: isPhone ? "60%" : compact ? "56%" : "48%",
          height: isPhone ? 126 : compact ? 144 : 184,
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${withThemeOpacity("text", 0.1)}`,
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.82)} 0%, ${withThemeOpacity("surface", 0.62)} 100%)`,
          boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.12)}`,
          transform: `rotate(${card.reverse ? "-5deg" : "5deg"})`,
        }}
      />
      <div
        className="absolute"
        style={{
          bottom: isPhone ? 18 : compact ? 24 : 34,
          [card.reverse ? "left" : "right"]: isPhone
            ? 18
            : compact
              ? 22
              : 30,
          width: isPhone ? "56%" : compact ? "52%" : "42%",
          height: isPhone ? 102 : compact ? 120 : 148,
          borderRadius: "var(--radius-xl)",
          border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.88)} 0%, ${withThemeOpacity("surface", 0.68)} 100%)`,
          boxShadow: `0 18px 34px ${withThemeOpacity("shadow", 0.1)}`,
          transform: `rotate(${card.reverse ? "4deg" : "-4deg"})`,
        }}
      >
        <div
          className="absolute grid gap-2.25"
          style={{
            top: isPhone ? 12 : compact ? 16 : 18,
            left: isPhone ? 12 : compact ? 14 : 16,
            right: isPhone ? 12 : compact ? 14 : 16,
          }}
        >
          <div
            className="h-1.25 rounded-full"
            style={{
              width: isPhone ? 40 : compact ? 46 : 58,
              background: withBrandOpacity("primary", 0.96),
            }}
          />
          <div
            className="w-full h-2 rounded-full"
            style={{
              background: withThemeOpacity("text", 0.1),
            }}
          />
          <div
            className="w-[72%] h-2 rounded-full"
            style={{
              background: withThemeOpacity("text", 0.08),
            }}
          />
        </div>
      </div>
      <div
        className="absolute rounded-full"
        style={{
          width: isPhone ? 164 : compact ? 194 : 244,
          height: isPhone ? 164 : compact ? 194 : 244,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.18)} 0%, transparent 66%)`,
          filter: "blur(4px)",
        }}
      />
      <div
        className="relative rounded-full flex items-center justify-center"
        style={{
          width: isPhone ? 124 : compact ? 146 : 186,
          height: isPhone ? 124 : compact ? 146 : 186,
          border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
          background: `radial-gradient(circle at 50% 32%, ${withBrandOpacity("primary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.96)} 62%, ${withThemeOpacity("surface", 0.82)} 100%)`,
          boxShadow: `0 0 0 18px ${withBrandOpacity("primary", 0.05)}, 0 20px 46px ${withThemeOpacity("shadow", 0.14)}`,
        }}
      >
        <AboutStoryIcon
          iconKey={card.iconKey}
          size={isPhone ? 48 : compact ? 58 : 78}
          color={card.accent}
        />
      </div>
      <div
        className="absolute left-6.5 right-6.5 bottom-7 h-7.5 rounded-full"
        style={{
          background: `linear-gradient(90deg, ${withBrandOpacity("secondary", 0.06)} 0%, ${withBrandOpacity("primary", 0.18)} 50%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
          filter: "blur(18px)",
        }}
      />
    </div>
  );
}

export function FeatureStoryVisual({
  card,
  compact,
  isPhone,
}: {
  card: AboutStoryCard;
  compact: boolean;
  isPhone: boolean;
}) {
  if (card.iconKey === "history") {
    return (
      <HistoryFeatureVisual card={card} compact={compact} isPhone={isPhone} />
    );
  }

  return <SupportFeatureVisual card={card} compact={compact} isPhone={isPhone} />;
}
