import { ArrowRight } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import type { HeroCardProps } from "@/types/components";
import { renderHomeIcon } from "./homeIcons";
import {
  createGlassBorder,
  createGlassSurface,
  mixWithTransparent,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

export function HeroCard({
  card,
  index,
  activeIndex,
  total,
  compact = false,
  onClick,
}: HeroCardProps) {
  const offset = (index - activeIndex + total) % total;
  const isActive = offset === 0;
  const isMid = offset === 1;

  const zIndex = isActive ? 30 : isMid ? 20 : 10;

  const translateY = compact
    ? isActive
      ? 0
      : isMid
        ? -30
        : -62
    : isActive
      ? 0
      : isMid
        ? -58
        : -112;

  const translateX = compact
    ? isActive
      ? 0
      : isMid
        ? 16
        : 34
    : isActive
      ? 0
      : isMid
        ? 34
        : 64;

  const scale = compact
    ? isActive
      ? 1
      : isMid
        ? 0.96
        : 0.9
    : isActive
      ? 1
      : isMid
        ? 0.93
        : 0.86;

  const opacity = isActive ? 1 : isMid ? 0.62 : 0.26;

  const rotateX = isActive ? 0 : isMid ? 5 : 9;
  const rotateY = isActive ? 0 : isMid ? -7 : -13;

  return (
    <div
      className="absolute w-full cursor-pointer select-none overflow-hidden group"
      onClick={onClick}
      style={{
        zIndex,
        opacity,
        borderRadius: "var(--radius-xl)",
        padding: compact ? "18px" : "24px",
        transform: `
          perspective(1000px)
          translateX(${translateX}px)
          translateY(${translateY}px)
          rotateX(${rotateX}deg)
          rotateY(${rotateY}deg)
          scale(${scale})
        `,
        transformOrigin: "top center",
        transformStyle: "preserve-3d",
        background: `
          linear-gradient(145deg,
            ${withThemeOpacity("text", 0.1)} 0%,
            transparent 24%,
            transparent 68%,
            ${withBrandOpacity("primary", isActive ? 0.18 : 0.08)} 100%
          ),
          ${createGlassSurface({
            angle: 156,
            strongOpacity: isActive ? 0.98 : 0.9,
            surfaceOpacity: isActive ? 0.92 : 0.78,
            accentOpacity: isActive ? 0.14 : 0.06,
          })}
        `,
        border: isActive
          ? `1px solid ${withBrandOpacity("primary", 0.6)}`
          : createGlassBorder(0.12),
        backdropFilter: "blur(18px) saturate(150%)",
        boxShadow: isActive
          ? `
            0 28px 70px ${withThemeOpacity("shadow", 0.32)},
            0 18px 38px ${withBrandOpacity("primary", 0.16)},
            inset 0 1px 0 ${withThemeOpacity("text", 0.12)},
            inset 0 -26px 50px ${withThemeOpacity("shadow", 0.12)}
          `
          : `
            0 18px 38px ${withThemeOpacity("shadow", 0.14)},
            inset 0 1px 0 ${withThemeOpacity("text", 0.06)}
          `,
        transition: "all 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* 3D glow */}
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full blur-3xl"
        style={{
          background: withBrandOpacity("primary", isActive ? 0.32 : 0.14),
          transform: "translateZ(-20px)",
        }}
      />

      {/* bottom depth shadow */}
      <div
        className="pointer-events-none absolute inset-x-8 bottom-0 h-16 rounded-full blur-2xl"
        style={{
          background: withThemeOpacity("shadow", isActive ? 0.24 : 0.12),
          transform: "translateY(34px) translateZ(-30px)",
        }}
      />

      {/* shine */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background: `
            linear-gradient(120deg,
              transparent 0%,
              ${withThemeOpacity("text", 0.08)} 18%,
              transparent 36%
            )
          `,
        }}
      />

      <div
        className="relative flex items-center justify-between gap-3"
        style={{
          flexWrap: compact ? "wrap" : "nowrap",
          marginBottom: compact ? 14 : 18,
          transform: "translateZ(34px)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center"
            style={{
              borderRadius: "16px",
              background: `
                linear-gradient(145deg,
                  ${withThemeOpacity("text", 0.12)},
                  ${withThemeOpacity("text", 0.035)}
                )
              `,
              border: `1px solid ${withThemeOpacity("text", 0.12)}`,
              boxShadow: `
                inset 0 1px 0 ${withThemeOpacity("text", 0.14)},
                0 10px 22px ${withThemeOpacity("shadow", 0.14)}
              `,
            }}
          >
            {renderHomeIcon(card.iconKey, {
              size: 18,
              color:
                card.id === 1
                  ? "var(--primary)"
                  : card.id === 2
                    ? "#22c55e"
                    : "#3b82f6",
            })}
          </div>

          <span
            className="text-content type-body-strong weight-bold"
            style={{ fontSize: compact ? 15 : undefined }}
          >
            <LocalizedText text={card.title} />
          </span>
        </div>

        <span
          className="flex items-center gap-1.5 type-caption weight-bold"
          style={{
            padding: "6px 12px",
            borderRadius: "var(--radius-pill)",
            background: mixWithTransparent(card.badgeColor, 0.1),
            color: card.badgeColor,
            border: `1px solid ${mixWithTransparent(card.badgeColor, 0.28)}`,
            boxShadow: `0 8px 24px ${mixWithTransparent(card.badgeColor, 0.12)}`,
            fontSize: compact ? 11 : undefined,
          }}
        >
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{
              background: card.badgeColor,
              boxShadow: `0 0 8px ${mixWithTransparent(card.badgeColor, 0.5)}`,
              animation: "pulse-dot 2s ease infinite",
            }}
          />
          <LocalizedText text={card.badge} />
        </span>
      </div>

      <div
        className="relative grid"
        style={{
          gridTemplateColumns: compact ? "1fr" : "repeat(2, minmax(0, 1fr))",
          gap: compact ? 10 : 12,
          marginBottom: compact ? 14 : 16,
          transform: "translateZ(26px)",
        }}
      >
        {card.rows.slice(0, 2).map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="flex flex-col gap-2.5"
            style={{
              borderRadius: "20px",
              padding: compact ? "12px" : "15px",
              background: `
                linear-gradient(145deg,
                  ${withThemeOpacity("text", 0.07)},
                  ${withThemeOpacity("text", 0.025)}
                )
              `,
              border: `1px solid ${withThemeOpacity("text", 0.08)}`,
              boxShadow: `
                inset 0 1px 0 ${withThemeOpacity("text", 0.08)},
                0 12px 24px ${withThemeOpacity("shadow", 0.08)}
              `,
            }}
          >
            <div className="flex items-center gap-2">
              {renderHomeIcon(row.iconKey, { size: 13, color: "#6b7280" })}
              <span
                className="text-soft type-caption"
                style={{ fontSize: compact ? 11 : undefined }}
              >
                <LocalizedText text={row.label} />
              </span>
            </div>

            <div
              className="type-body-strong weight-bold"
              style={{
                color: row.valueColor,
                fontSize: compact ? 15 : undefined,
              }}
            >
              <LocalizedText text={row.value} />
            </div>
          </div>
        ))}
      </div>

      <div
        className="h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${withThemeOpacity(
            "text",
            0.12,
          )}, transparent)`,
          marginBottom: compact ? 12 : 14,
        }}
      />

      <div
        className="relative flex flex-col"
        style={{
          gap: compact ? 10 : 12,
          transform: "translateZ(22px)",
        }}
      >
        {card.rows.slice(2).map((row, rowIndex) => (
          <div key={rowIndex} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {renderHomeIcon(row.iconKey, { size: 13, color: "#6b7280" })}
              <span
                className="text-soft type-body-sm"
                style={{ fontSize: compact ? 12 : undefined }}
              >
                <LocalizedText text={row.label} />
              </span>
            </div>

            <span
              className="type-body-sm weight-semibold"
              style={{
                color: row.valueColor,
                fontSize: compact ? 12 : undefined,
              }}
            >
              <LocalizedText text={row.value} />
            </span>
          </div>
        ))}
      </div>

      {isActive && (
        <div
          className="mt-4 flex items-center justify-center gap-1.5 text-soft type-caption"
          style={{
            paddingTop: compact ? 11 : 13,
            borderTop: `1px solid ${withThemeOpacity("text", 0.06)}`,
            fontSize: compact ? 11 : undefined,
            transform: "translateZ(18px)",
          }}
        >
          <span>Click cards to cycle</span>
          <ArrowRight size={11} />
        </div>
      )}
    </div>
  );
}