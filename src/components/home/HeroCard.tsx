import { ArrowRight } from "lucide-react";
import type { HeroCardData } from "../../data/homeData";
import {
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

type HeroCardProps = {
  card: HeroCardData;
  index: number;
  activeIndex: number;
  total: number;
  onClick: () => void;
};

export function HeroCard({
  card,
  index,
  activeIndex,
  total,
  onClick,
}: HeroCardProps) {
  const offset = (index - activeIndex + total) % total;
  const isActive = offset === 0;
  const isMid = offset === 1;
  const zIndex = isActive ? 3 : isMid ? 2 : 1;
  const translateY = isActive ? 0 : isMid ? -58 : -110;
  const translateX = isActive ? 0 : isMid ? 28 : 48;
  const scale = isActive ? 1 : isMid ? 0.93 : 0.86;
  const opacity = isActive ? 1 : isMid ? 0.5 : 0.25;

  return (
    <div
      onClick={onClick}
      style={{
        position: "absolute",
        width: 430,
        background: withThemeOpacity("surface", 0.97),
        border: isActive
          ? `1px solid ${withBrandOpacity("primary", 0.55)}`
          : `1px solid ${themeColors.border}`,
        borderRadius: 20,
        padding: "24px 28px",
        cursor: "pointer",
        zIndex,
        opacity,
        transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale})`,
        transformOrigin: "top center",
        backdropFilter: "blur(20px)",
        boxShadow: isActive
          ? `0 28px 70px rgba(0,0,0,0.75), 0 0 0 1px ${withBrandOpacity("primary", 0.1)}, inset 0 1px 0 rgba(255,255,255,0.04)`
          : "0 8px 32px rgba(0,0,0,0.5)",
        transition: "all 0.55s cubic-bezier(0.34,1.15,0.64,1)",
        userSelect: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: withThemeOpacity("text", 0.05),
              border: `1px solid ${withThemeOpacity("text", 0.09)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {card.icon}
          </div>
          <span
            style={{ color: themeColors.text, fontSize: 15, fontWeight: 700 }}
          >
            {card.title}
          </span>
        </div>
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: "4px 11px",
            borderRadius: 20,
            background: mixWithTransparent(card.badgeColor, 0.09),
            color: card.badgeColor,
            border: `1px solid ${mixWithTransparent(card.badgeColor, 0.25)}`,
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: card.badgeColor,
              display: "inline-block",
              boxShadow: `0 0 6px ${mixWithTransparent(card.badgeColor, 0.45)}`,
              animation: "pulse-dot 2s ease infinite",
            }}
          />
          {card.badge}
        </span>
      </div>
      <div
        style={{
          height: 1,
          background: withThemeOpacity("text", 0.05),
          marginBottom: 14,
        }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {card.rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {row.icon}
              <span style={{ color: themeColors.textSoft, fontSize: 14 }}>
                {row.label}
              </span>
            </div>
            <span
              style={{ color: row.valueColor, fontSize: 14, fontWeight: 600 }}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
      {isActive && (
        <div
          style={{
            marginTop: 16,
            paddingTop: 13,
            borderTop: `1px solid ${withThemeOpacity("text", 0.05)}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            color: themeColors.textSoft,
            fontSize: 13,
          }}
        >
          <span>Click cards to cycle</span>
          <ArrowRight size={11} />
        </div>
      )}
    </div>
  );
}
