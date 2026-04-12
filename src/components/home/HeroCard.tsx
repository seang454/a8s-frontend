import { ArrowRight } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import type { HeroCardProps } from "@/types/components";
import { renderHomeIcon } from "./homeIcons";
import { createGlassBorder, createGlassShadow, createGlassSurface, mixWithTransparent, withBrandOpacity, withThemeOpacity } from "@/styles/colors";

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
  const zIndex = isActive ? 3 : isMid ? 2 : 1;
  const translateY = compact ? (isActive ? 0 : isMid ? -28 : -56) : isActive ? 0 : isMid ? -52 : -98;
  const translateX = compact ? (isActive ? 0 : isMid ? 10 : 22) : isActive ? 0 : isMid ? 22 : 42;
  const scale = compact ? (isActive ? 1 : isMid ? 0.97 : 0.93) : isActive ? 1 : isMid ? 0.94 : 0.88;
  const opacity = compact ? (isActive ? 1 : isMid ? 0.62 : 0.22) : isActive ? 1 : isMid ? 0.56 : 0.28;

  return (
    <div className="absolute w-full overflow-hidden cursor-pointer select-none"
      onClick={onClick}
      style={{
        background: createGlassSurface({
          angle: 156,
          strongOpacity: 0.97,
          surfaceOpacity: 0.92,
          accentOpacity: 0.08,
        }),
        border: isActive
          ? `1px solid ${withBrandOpacity("primary", 0.55)}`
          : createGlassBorder(0.12),
        borderRadius: "var(--radius-xl)",
        padding: compact ? "18px 18px" : "22px 24px",
        zIndex,
        opacity,
        transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale})`,
        transformOrigin: "top center",
        backdropFilter: "blur(22px)",
        boxShadow: isActive
          ? `0 16px 40px ${withThemeOpacity("shadow", 0.24)}, 0 0 0 1px ${withBrandOpacity("primary", 0.1)}, inset 0 1px 0 ${withThemeOpacity("text", 0.05)}`
          : createGlassShadow(0.1),
        transition: "all 0.55s cubic-bezier(0.34,1.15,0.64,1)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 84% 100%, ${withBrandOpacity("primary", isActive ? 0.18 : 0.1)} 0%, transparent 40%)`,
        }}
      />

      <div className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 18% 16%, ${withThemeOpacity("text", 0.05)} 0%, transparent 36%)`,
        }}
      />

      <div className="relative flex items-center justify-between gap-3"
        style={{
          flexWrap: compact ? "wrap" : "nowrap",
          marginBottom: compact ? 14 : 16,
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-[38px] h-[38px] flex items-center justify-center"
            style={{
              borderRadius: "var(--radius-sm)",
              background: withThemeOpacity("text", 0.05),
              border: `1px solid ${withThemeOpacity("text", 0.09)}`,
            }}
          >
            {renderHomeIcon(card.iconKey, {
              size: 18,
              color: card.id === 1 ? "var(--primary)" : card.id === 2 ? "#22c55e" : "#3b82f6",
            })}
          </div>
          <span className="text-content type-body-strong weight-bold"
            style={{
              fontSize: compact ? 15 : undefined,
            }}
          >
            <LocalizedText text={card.title} />
          </span>
        </div>
        <span className="flex items-center gap-1.5 type-caption weight-bold"
          style={{
            padding: "5px 11px",
            borderRadius: "var(--radius-pill)",
            background: mixWithTransparent(card.badgeColor, 0.09),
            color: card.badgeColor,
            border: `1px solid ${mixWithTransparent(card.badgeColor, 0.25)}`,
            fontSize: compact ? 11 : undefined,
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full inline-block"
            style={{
              background: card.badgeColor,
              boxShadow: `0 0 4px ${mixWithTransparent(card.badgeColor, 0.24)}`,
              animation: "pulse-dot 2s ease infinite",
            }}
          />
          <LocalizedText text={card.badge} />
        </span>
      </div>

      <div className="relative grid"
        style={{
          gridTemplateColumns: compact ? "1fr" : "repeat(2, minmax(0, 1fr))",
          gap: compact ? 10 : 12,
          marginBottom: compact ? 14 : 16,
        }}
      >
        {card.rows.slice(0, 2).map((row, rowIndex) => (
          <div className="flex flex-col gap-2.5"
            key={rowIndex}
            style={{
              borderRadius: "var(--radius-lg)",
              padding: compact ? "12px 12px 11px" : "14px 14px 12px",
              background: withThemeOpacity("text", 0.035),
              border: `1px solid ${withThemeOpacity("text", 0.07)}`,
            }}
          >
            <div className="flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                {renderHomeIcon(row.iconKey, { size: 13, color: "#6b7280" })}
                <span className="text-soft type-caption"
                  style={{
                    fontSize: compact ? 11 : undefined,
                  }}
                  >
                  <LocalizedText text={row.label} />
                </span>
              </div>
            </div>
            <div className="type-body-strong weight-bold"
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

      <div className="h-px"
        style={{
          background: withThemeOpacity("text", 0.06),
          marginBottom: compact ? 12 : 14,
        }}
      />

      <div className="relative flex flex-col"
        style={{
          gap: compact ? 10 : 12,
        }}
      >
        {card.rows.slice(2).map((row, rowIndex) => (
          <div className="flex items-center justify-between gap-3"
            key={rowIndex}
          >
            <div className="flex items-center gap-2">
              {renderHomeIcon(row.iconKey, { size: 13, color: "#6b7280" })}
              <span className="text-soft type-body-sm"
                style={{
                  fontSize: compact ? 12 : undefined,
                }}
              >
              <LocalizedText text={row.label} />
              </span>
            </div>
            <span className="type-body-sm weight-semibold"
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
        <div className="mt-4 flex items-center justify-center gap-1.5 text-soft type-caption"
          style={{
            paddingTop: compact ? 11 : 13,
            borderTop: `1px solid ${withThemeOpacity("text", 0.05)}`,
            fontSize: compact ? 11 : undefined,
          }}
        >
          <span>Click cards to cycle</span>
          <ArrowRight size={11} />
        </div>
      )}
    </div>
  );
}
