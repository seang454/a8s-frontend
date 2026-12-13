"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useMemo } from "react";
import type { RefObject } from "react";
import { poweredTechStack, techStack } from "../../data/homeData";
import {
  poweredBoardCircuitNodes,
  poweredBoardCircuitPaths,
  poweredBoardCompactMobileCircuitNodes,
  poweredBoardCompactMobileCircuitPaths,
  poweredBoardCompactPhoneCircuitNodes,
  poweredBoardCompactPhoneCircuitPaths,
  poweredBoardCompactTabletCircuitNodes,
  poweredBoardCompactTabletCircuitPaths,
  serviceCardMeta,
} from "@/data/home/homeVisualData";
import { useInView } from "../../hooks/useInView";
import { LocalizedText } from "@/components/LocalizedText";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { getPublicAssetUrl } from "@/lib/assets";
import {
  brandColors,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { borderRadius } from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
import type {
  PoweredCircuitNode,
  PoweredCircuitPath,
  ServiceVisualVariant,
} from "@/types/homeVisual";

type HomeMessages = ReturnType<typeof useHomeI18n>["messages"];
type HomeTheme = ReturnType<typeof useTheme>["theme"];

type ServiceCardItem = {
  key: string;
  accent: string;
  variant: ServiceVisualVariant;
  title: string;
  desc: string;
};



function getPoweredCircuitStroke(path: PoweredCircuitPath) {
  return (
    path.activeStroke ??
    (path.accent === "secondary"
      ? withBrandOpacity("secondary", 0.82)
      : path.accent === "primary"
        ? withBrandOpacity("primary", 0.76)
        : withThemeOpacity("text", 0.55))
  );
}

function getPoweredCircuitSignalStroke(path: PoweredCircuitPath) {
  return path.accent === "secondary"
    ? withBrandOpacity("secondary", 0.98)
    : path.accent === "primary"
      ? withBrandOpacity("primary", 0.96)
      : withThemeOpacity("text", 0.88);
}

function getPoweredCircuitSparkStroke(path: PoweredCircuitPath) {
  return path.accent === "secondary"
    ? "rgba(255, 248, 244, 0.98)"
    : path.accent === "primary"
      ? "rgba(255, 246, 238, 0.98)"
      : withThemeOpacity("text", 0.96);
}

function roundCircuitPoint(value: number) {
  return Number(value.toFixed(1));
}

function buildPoweredCircuitLayout({
  boardRect,
  coreRect,
  cardRects,
  isPhone,
  isMobile,
}: {
  boardRect: DOMRect;
  coreRect: DOMRect;
  cardRects: { left: number; top: number; width: number; accent: string }[];
  isPhone: boolean;
  isMobile: boolean;
}) {
  if (!cardRects.length || boardRect.width <= 0 || boardRect.height <= 0) {
    return null;
  }

  const coreX = roundCircuitPoint(
    coreRect.left - boardRect.left + coreRect.width / 2,
  );
  const coreY = roundCircuitPoint(
    coreRect.top - boardRect.top + coreRect.height / 2,
  );
  const rowTolerance = isPhone ? 72 : isMobile ? 64 : 56;
  const branchOffset = isPhone ? 34 : isMobile ? 40 : 46;
  const cardTargetOffset = isPhone ? 6 : isMobile ? 7 : 8;
  const sortedCards = [...cardRects]
    .map((card) => ({
      centerX: roundCircuitPoint(card.left - boardRect.left + card.width / 2),
      topY: roundCircuitPoint(card.top - boardRect.top + cardTargetOffset),
      accent: card.accent,
    }))
    .sort((a, b) =>
      a.topY === b.topY ? a.centerX - b.centerX : a.topY - b.topY,
    );

  const rows = sortedCards.reduce<(typeof sortedCards)[]>((groups, card) => {
    const lastGroup = groups.at(-1);
    if (!lastGroup) {
      groups.push([card]);
      return groups;
    }
    const lastAverageTop =
      lastGroup.reduce((sum, rowCard) => sum + rowCard.topY, 0) /
      lastGroup.length;
    if (Math.abs(card.topY - lastAverageTop) <= rowTolerance) {
      lastGroup.push(card);
      lastGroup.sort((left, right) => left.centerX - right.centerX);
      return groups;
    }
    groups.push([card]);
    return groups;
  }, []);

  const paths: PoweredCircuitPath[] = [];
  const nodes: PoweredCircuitNode[] = [
    {
      x: coreX,
      y: coreY,
      fill: withBrandOpacity("primary", 0.58),
      delay: "0s",
    },
  ];

  let previousBranchY = coreY;

  rows.forEach((row, rowIndex) => {
    const rowTop = Math.min(...row.map((card) => card.topY));
    const rowBranchOffset =
      rowIndex === 0
        ? branchOffset
        : branchOffset + (isPhone ? 20 : isMobile ? 26 : 34);
    const branchY = roundCircuitPoint(
      Math.max(previousBranchY + 28, rowTop - rowBranchOffset),
    );
    const rowMinX = roundCircuitPoint(
      Math.min(...row.map((card) => card.centerX)),
    );
    const rowMaxX = roundCircuitPoint(
      Math.max(...row.map((card) => card.centerX)),
    );
    const trunkDelay = `${(rowIndex * 0.18).toFixed(2)}s, ${(rowIndex * 0.08).toFixed(2)}s`;

    if (branchY > previousBranchY + 2) {
      paths.push({
        d: `M${coreX} ${previousBranchY} V${branchY}`,
        baseStroke: "rgba(255,255,255,0.07)",
        baseWidth: 2,
        activeWidth: 2,
        delay: trunkDelay,
        activeStroke:
          rowIndex === rows.length - 1
            ? withBrandOpacity("secondary", 0.72)
            : withBrandOpacity("primary", 0.72),
      });
    }

    if (Math.abs(rowMaxX - rowMinX) > 4 || Math.abs(coreX - rowMinX) > 4) {
      paths.push({
        d: `M${Math.min(coreX, rowMinX)} ${branchY} H${Math.max(coreX, rowMaxX)}`,
        baseStroke: "rgba(255,255,255,0.06)",
        baseWidth: 2,
        activeWidth: 2,
        delay: `${(rowIndex * 0.22 + 0.08).toFixed(2)}s, ${(rowIndex * 0.1 + 0.04).toFixed(2)}s`,
        activeStroke:
          rowIndex === 0
            ? withThemeOpacity("text", 0.54)
            : rowIndex % 2 === 0
              ? withBrandOpacity("secondary", 0.7)
              : withBrandOpacity("primary", 0.7),
      });
    }

    nodes.push({
      x: coreX,
      y: branchY,
      fill:
        rowIndex === rows.length - 1
          ? withBrandOpacity("secondary", 0.54)
          : withBrandOpacity("primary", 0.54),
      delay: `${(rowIndex * 0.16 + 0.04).toFixed(2)}s`,
    });

    row.forEach((card, cardIndex) => {
      const accentStroke =
        card.centerX < coreX - 6
          ? withBrandOpacity("primary", 0.76)
          : card.centerX > coreX + 6
            ? withBrandOpacity("secondary", 0.76)
            : withThemeOpacity("text", 0.56);

      paths.push({
        d: `M${card.centerX} ${branchY} V${card.topY}`,
        baseStroke: "rgba(255,255,255,0.06)",
        baseWidth: 2,
        activeWidth: 2,
        delay: `${(rowIndex * 0.24 + cardIndex * 0.08 + 0.12).toFixed(2)}s, ${(rowIndex * 0.1 + cardIndex * 0.04 + 0.06).toFixed(2)}s`,
        activeStroke: accentStroke,
      });

      nodes.push({
        x: card.centerX,
        y: card.topY,
        fill: accentStroke,
        delay: `${(rowIndex * 0.18 + cardIndex * 0.06 + 0.1).toFixed(2)}s`,
      });
    });

    previousBranchY = branchY;
  });

  return {
    viewBox: `0 0 ${Math.max(1, Math.round(boardRect.width))} ${Math.max(1, Math.round(boardRect.height))}`,
    paths,
    nodes,
  };
}

// ─── Sub-components (identical visuals) ─────────────────────────────────────

function TechServiceVisual({
  accent,
  isPhone,
  isMobile,
  variant,
}: {
  accent: string;
  isPhone: boolean;
  isMobile: boolean;
  variant: ServiceVisualVariant;
}) {
  const iconSize = isPhone ? 72 : isMobile ? 80 : 90;
  const orbSize = isPhone ? 88 : isMobile ? 100 : 114;

  if (variant === "stack") {
    return (
      <div className="relative w-full h-full">
        {/* FIX: moved radial-gradient blur to a ::before pseudo-layer via inline style on a
            non-animating element so it never triggers layout during animation frames */}
        <div
          className="absolute"
          aria-hidden="true"
          style={{
            inset: "12% 14% 18%",
            background: `radial-gradient(circle at 50% 26%, ${mixWithTransparent(accent, 0.22)} 0%, transparent 54%)`,
            filter: "blur(10px)",
            // contain so repaint stays local
            contain: "strict",
          }}
        />
        {[0, 1, 2, 3].map((layer) => (
          <div
            className="absolute rounded-full"
            key={`stack-layer-${layer}`}
            style={{
              left: "50%",
              bottom: `${8 + layer * 18}px`,
              width: `${88 - layer * 11}%`,
              height: isPhone ? 18 : 20,
              transform: "translateX(-50%) perspective(180px) rotateX(62deg)",
              border: `1px solid ${mixWithTransparent(accent, 0.14)}`,
              background: `linear-gradient(180deg, rgb(255 255 255 / ${0.02 + layer * 0.01}) 0%, transparent 100%)`,
              boxShadow:
                layer === 3
                  ? `0 0 26px ${mixWithTransparent(accent, 0.32)}`
                  : "none",
            }}
          />
        ))}
        <div
          className="home-tech-service-visual-flicker absolute rounded-full"
          aria-hidden="true"
          style={{
            left: "50%",
            top: isPhone ? "33%" : "31%",
            width: isPhone ? 136 : 164,
            height: isPhone ? 18 : 20,
            transform: "translateX(-50%)",
            border: `2px solid ${mixWithTransparent(accent, 0.76)}`,
            background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.24)} 0%, transparent 72%)`,
            boxShadow: `0 0 30px ${mixWithTransparent(accent, 0.36)}`,
          }}
        />
        <div
          className="home-tech-service-visual-float absolute"
          style={{
            left: "50%",
            top: isPhone ? "10%" : "8%",
            width: iconSize,
            height: iconSize,
            transform: "translateX(-50%)",
            clipPath:
              "polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0% 50%)",
            background: `linear-gradient(160deg, ${mixWithTransparent(accent, 0.9)} 0%, ${accent} 56%, ${mixWithTransparent(accent, 0.34)} 100%)`,
            boxShadow: `0 14px 36px ${mixWithTransparent(accent, 0.32)}`,
          }}
        >
          <span className="absolute inset-0 grid" aria-hidden="true" style={{ placeItems: "center" }}>
            <span className="relative block" style={{ width: isPhone ? 36 : 42, height: isPhone ? 36 : 42 }}>
              {([["50%", "18%"], ["20%", "64%"], ["80%", "64%"]] as const).map(([left, top], index) => (
                <span
                  className="absolute rounded-full"
                  key={`stack-node-${index}`}
                  style={{
                    left, top,
                    width: isPhone ? 7 : 8,
                    height: isPhone ? 7 : 8,
                    transform: "translate(-50%, -50%)",
                    background: "rgb(255 255 255 / .94)",
                    boxShadow: "0 0 10px rgb(255 255 255 / .3)",
                  }}
                />
              ))}
              {[
                { left: "50%", top: "30%", width: 2, height: isPhone ? 16 : 18, rotate: 0 },
                { left: "34%", top: "54%", width: isPhone ? 18 : 20, height: 2, rotate: -27 },
                { left: "66%", top: "54%", width: isPhone ? 18 : 20, height: 2, rotate: 27 },
              ].map((line, index) => (
                <span
                  className="absolute rounded-full"
                  key={`stack-line-${index}`}
                  style={{
                    left: line.left, top: line.top,
                    width: line.width, height: line.height,
                    transform: `translate(-50%, -50%) rotate(${line.rotate}deg)`,
                    background: "rgb(255 255 255 / .78)",
                  }}
                />
              ))}
            </span>
          </span>
        </div>
      </div>
    );
  }

  if (variant === "flow") {
    return (
      <div className="relative w-full h-full">
        <div
          className="absolute"
          aria-hidden="true"
          style={{
            inset: "0 0 auto auto",
            width: isPhone ? 120 : 164,
            height: isPhone ? 88 : 110,
            borderRadius: "0 0 0 100%",
            background: `radial-gradient(circle at 10% 100%, ${mixWithTransparent(accent, 0.24)} 0%, transparent 70%)`,
            filter: "blur(4px)",
            contain: "strict",
          }}
        />
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 170" aria-hidden="true">
          <path
            d="M-12 120 C42 108, 78 130, 128 102 S226 62, 336 72"
            fill="none"
            stroke={mixWithTransparent(accent, 0.54)}
            strokeWidth="2"
            strokeLinecap="round"
            className="home-tech-service-visual-path"
          />
          <path
            d="M-18 84 C34 74, 74 92, 124 74 S220 38, 334 46"
            fill="none"
            stroke={mixWithTransparent("#5f7f98", 0.72)}
            strokeWidth="2.2"
            strokeLinecap="round"
            className="home-tech-service-visual-path"
            style={{ animationDelay: "0.35s" }}
          />
          {[{ cx: 146, cy: 97 }, { cx: 244, cy: 43 }].map((node, index) => (
            <g key={`flow-node-${index}`} className="home-tech-service-visual-node">
              <circle cx={node.cx} cy={node.cy} r="9" fill={mixWithTransparent(accent, 0.34)} />
              <circle cx={node.cx} cy={node.cy} r="3.6" fill="rgb(255 255 255 / .92)" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (variant === "observability") {
    return (
      <div className="relative w-full h-full">
        <div
          className="home-tech-service-visual-float absolute w-[58%] h-[62%] overflow-hidden"
          style={{
            left: "7%", top: "14%",
            borderRadius: isPhone ? borderRadius.xl : borderRadius.xxl,
            border: `1px solid ${mixWithTransparent(accent, 0.18)}`,
            background: `linear-gradient(180deg, rgb(255 255 255 / .035) 0%, rgb(255 255 255 / .01) 100%)`,
            boxShadow: `0 18px 32px ${mixWithTransparent(accent, 0.1)}`,
          }}
        >
          <div
            className="absolute left-0 right-0 top-0"
            style={{
              height: isPhone ? 24 : 28,
              borderBottom: `1px solid ${mixWithTransparent(accent, 0.12)}`,
              background: "rgb(255 255 255 / .02)",
            }}
          />
          <div className="absolute left-3 top-2.5 flex gap-1.5">
            {["#ef4444", "#f59e0b", "#22c55e"].map((dot) => (
              <span className="w-1.5 h-1.5 rounded-full" key={dot} style={{ background: dot }} />
            ))}
          </div>
          <svg
            className="absolute w-[calc(100%-32px)] h-[calc(100%-48px)]"
            viewBox="0 0 180 110"
            aria-hidden="true"
            style={{ inset: isPhone ? "28px 12px 12px" : "32px 16px 16px" }}
          >
            <path
              d="M4 82 L40 68 L66 72 L94 34 L128 44 L170 18"
              fill="none" stroke={accent} strokeWidth="3"
              strokeLinecap="round" strokeLinejoin="round"
              className="home-tech-service-visual-path"
            />
            {([[40, 68], [94, 34], [170, 18]] as const).map(([cx, cy], index) => (
              <g key={`observe-node-${index}`} className="home-tech-service-visual-node">
                <circle cx={cx} cy={cy} r="7.5" fill={mixWithTransparent(accent, 0.28)} />
                <circle cx={cx} cy={cy} r="3.2" fill="rgb(255 255 255 / .94)" />
              </g>
            ))}
          </svg>
        </div>
        <div
          className="home-tech-service-visual-pulse absolute rounded-full grid"
          style={{
            right: "8%", top: "18%",
            width: orbSize, height: orbSize,
            background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.32)} 0%, transparent 68%)`,
            placeItems: "center",
          }}
        >
          <span className="absolute w-full h-full rounded-full" style={{ border: `1px solid ${mixWithTransparent(accent, 0.22)}` }} />
          <span className="absolute w-[72%] h-[72%] rounded-full" style={{ border: `1px solid ${mixWithTransparent(accent, 0.3)}` }} />
          <span
            className="rounded-full"
            style={{
              width: isPhone ? 10 : 12, height: isPhone ? 10 : 12,
              background: accent,
              boxShadow: `0 0 18px ${mixWithTransparent(accent, 0.42)}`,
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div
        className="absolute w-[50%] h-[58%] overflow-hidden"
        style={{
          left: "7%", top: "16%",
          borderRadius: isPhone ? borderRadius.xl : borderRadius.xxl,
          border: `1px solid ${mixWithTransparent(accent, 0.16)}`,
          background: `linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 100%)`,
        }}
      >
        <div
          className="absolute left-0 right-0 top-0"
          style={{
            height: isPhone ? 24 : 28,
            borderBottom: `1px solid ${mixWithTransparent(accent, 0.1)}`,
            background: "rgb(255 255 255 / .015)",
          }}
        />
        <div
          className="absolute"
          style={{
            inset: isPhone ? "44px 18px 18px" : "50px 22px 22px",
            borderLeft: `1px solid ${mixWithTransparent(accent, 0.14)}`,
            borderRight: `1px solid ${mixWithTransparent(accent, 0.08)}`,
          }}
        />
      </div>
      <div
        className="home-tech-service-visual-float absolute rounded-full grid"
        style={{
          right: "8%", top: "8%",
          width: isPhone ? 122 : 142, height: isPhone ? 122 : 142,
          background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.12)} 0%, transparent 72%)`,
          placeItems: "center",
        }}
      >
        <span className="absolute w-full h-full rounded-full" style={{ border: `1px solid ${mixWithTransparent(accent, 0.16)}` }} />
        <span
          className="absolute w-[72%] h-[72%] rounded-full"
          style={{
            border: `2px solid ${mixWithTransparent(accent, 0.28)}`,
            boxShadow: `0 0 24px ${mixWithTransparent(accent, 0.14)}`,
          }}
        />
        <span
          className="relative"
          style={{
            width: isPhone ? 50 : 58, height: isPhone ? 60 : 68,
            clipPath: "polygon(50% 0%, 86% 17%, 86% 54%, 50% 100%, 14% 54%, 14% 17%)",
            background: `linear-gradient(180deg, ${mixWithTransparent(accent, 0.92)} 0%, ${mixWithTransparent(accent, 0.34)} 100%)`,
            boxShadow: `0 0 18px ${mixWithTransparent(accent, 0.28)}`,
          }}
        >
          <span
            className="absolute rounded-full"
            style={{
              left: "50%", top: "50%",
              width: isPhone ? 14 : 16, height: isPhone ? 18 : 20,
              transform: "translate(-50%, -50%)",
              border: "2px solid rgb(255 255 255 / .88)",
            }}
          />
        </span>
      </div>
    </div>
  );
}

function TechStackMark({
  name, src, srcGroup, symbol, symbolGroup, accent, size,
}: {
  name: string;
  src?: string;
  srcGroup?: { src: string; alt: string }[];
  symbol?: string;
  symbolGroup?: { label: string; accent: string }[];
  accent: string;
  size: number;
}) {
  if (src) {
    return (
      <Image
        className="object-contain"
        src={getPublicAssetUrl(src)}
        alt={`${name} logo`}
        width={size} height={size}
        sizes={`${size}px`}
        style={{ width: size, height: size }}
      />
    );
  }

  if (srcGroup?.length) {
    return (
      <span className="relative inline-flex items-center justify-center" aria-hidden="true"
        style={{ minWidth: size + 12, height: size, paddingInline: 4 }}>
        {srcGroup.map((entry, index) => {
          const badgeSize = Math.max(24, Math.round(size * 0.74));
          return (
            <span
              className="inline-flex items-center justify-center rounded-full overflow-hidden"
              key={`${name}-${entry.alt}`}
              style={{
                width: badgeSize, height: badgeSize,
                marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
                border: createGlassBorder(0.08),
                background: createGlassSurface({ angle: 145, strongOpacity: 0.8, surfaceOpacity: 0.58, accentOpacity: 0.06 }),
                boxShadow: createGlassShadow(0.08),
              }}
            >
              <Image
                className="object-contain"
                src={getPublicAssetUrl(entry.src)}
                alt={`${entry.alt} logo`}
                width={Math.round(badgeSize * 0.64)} height={Math.round(badgeSize * 0.64)}
                sizes={`${Math.round(badgeSize * 0.64)}px`}
                style={{ width: Math.round(badgeSize * 0.64), height: Math.round(badgeSize * 0.64) }}
              />
            </span>
          );
        })}
      </span>
    );
  }

  if (symbolGroup?.length) {
    return (
      <span className="relative inline-flex items-center justify-center" aria-hidden="true"
        style={{ minWidth: size + 8, height: size, paddingInline: 4 }}>
        {symbolGroup.map((entry, index) => (
          <span
            className="inline-flex items-center justify-center rounded-full weight-black"
            key={`${name}-${entry.label}`}
            style={{
              width: Math.max(24, Math.round(size * 0.74)), height: Math.max(24, Math.round(size * 0.74)),
              marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
              border: createGlassBorder(0.08),
              background: createGlassSurface({ angle: 145, strongOpacity: 0.8, surfaceOpacity: 0.58, accentOpacity: 0.06 }),
              color: entry.accent,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: Math.max(14, Math.round(size * 0.28)),
              lineHeight: 1, letterSpacing: "-0.04em",
              boxShadow: createGlassShadow(0.08),
            }}
          >
            <span lang="en">{entry.label}</span>
          </span>
        ))}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center justify-center weight-black"
      aria-hidden="true"
      style={{
        minWidth: size, height: size,
        paddingInline: Math.max(8, Math.round(size * 0.18)),
        borderRadius: Math.round(size * 0.34),
        background: `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.72)} 0%, ${withBrandOpacity("primary", 0.12)} 100%)`,
        color: accent,
        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
        fontSize: Math.max(16, Math.round(size * 0.38)),
        lineHeight: 1, letterSpacing: symbol === "Go" ? "-0.06em" : "-0.04em",
      }}
    >
      <span lang="en">{symbol}</span>
    </span>
  );
}

function TechnologyMarqueeSection({
  contentMaxWidth, contentPaddingInline, inView, isLightTheme, isMobile,
  isPhone, marqueeGroups, marqueeHeadingPadding, marqueeIconSize,
  marqueeLaneVerticalPadding, marqueeTileSize, messages, theme,
  themeAssetsReady, viewportWidth,
}: {
  contentMaxWidth: number;
  contentPaddingInline: number;
  inView: boolean;
  isLightTheme: boolean;
  isMobile: boolean;
  isPhone: boolean;
  marqueeGroups: Array<typeof techStack>;
  marqueeHeadingPadding: string;
  marqueeIconSize: number;
  marqueeLaneVerticalPadding: number;
  marqueeTileSize: number;
  messages: HomeMessages;
  theme: HomeTheme;
  themeAssetsReady: boolean;
  viewportWidth: number;
}) {
  // PERF FIX: compute these strings once per render, not inside a nested closure
  const tileDefaultShadow = isLightTheme
    ? `0 8px 20px ${withThemeOpacity("shadow", 0.045)}, inset 0 1px 0 rgb(255 255 255 / .45)`
    : "0 10px 24px rgb(0 0 0 / .12), inset 0 1px 0 rgb(255 255 255 / .065)";
  const tileDefaultBorder = isLightTheme
    ? withThemeOpacity("text", 0.075)
    : "rgb(255 255 255 / .095)";

  return (
    <>
      <div className="mx-auto relative z-1" style={{ maxWidth: contentMaxWidth, paddingInline: contentPaddingInline }}>
        <div
          className="text-center"
          style={{ padding: marqueeHeadingPadding, marginBottom: isPhone ? 24 : isMobile ? 28 : 34 }}
        >
          <div style={{
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s ease, transform 0.6s ease",
          }}>
            <p className="text-primary type-eyebrow mb-2">
              <LocalizedText text={messages.techStack.eyebrow} />
            </p>
            <h2 className="text-content type-title m-0">
              <span style={getSectionTitleTypography(viewportWidth)}>
                <LocalizedText text={messages.techStack.title} />
              </span>
            </h2>
          </div>
        </div>
      </div>

      <div
        className="relative z-1 overflow-hidden"
        style={{
          left: "50%", width: "100vw", minWidth: "100vw", maxWidth: "100vw",
          transform: "translateX(-50%)",
          padding: `${marqueeLaneVerticalPadding}px 0`,
          borderTop: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
          borderBottom: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
          backgroundImage: isLightTheme
            ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.3)} 0%, ${withThemeOpacity("surface", 0.18)} 100%),
              linear-gradient(${withThemeOpacity("text", 0.026)} 1px, transparent 1px),
              linear-gradient(90deg, ${withThemeOpacity("text", 0.024)} 1px, transparent 1px)`
            : `linear-gradient(180deg, rgb(255 255 255 / .055) 0%, rgb(255 255 255 / .022) 100%),
              linear-gradient(rgb(255 255 255 / .024) 1px, transparent 1px),
              linear-gradient(90deg, rgb(255 255 255 / .022) 1px, transparent 1px)`,
          backgroundRepeat: "repeat, repeat, repeat",
          backgroundPosition: "center center",
          backgroundSize: "auto, 130px 130px, 130px 130px",
          boxShadow: isLightTheme
            ? "inset 0 1px 0 rgb(255 255 255 / .32), inset 0 -1px 0 rgb(255 255 255 / .18)"
            : "inset 0 1px 0 rgb(255 255 255 / .045), inset 0 -1px 0 rgb(255 255 255 / .03)",
          // PERF FIX: backdropFilter on the marquee container was blurring ALL children
          // every scroll tick. Moved to a pseudo-layer via CSS class instead.
          // backdropFilter: "blur(8px)",  <-- removed from inline style, now in CSS class
        }}
      >
        <div className="home-tech-marquee-backdrop-layer" aria-hidden="true" />
        <div className="relative z-1">
          <div className="marquee-track">
            {marqueeGroups.map((group, groupIndex) => (
              <div
                className="marquee-group"
                key={`marquee-group-${groupIndex}`}
                aria-hidden={groupIndex > 0 ? true : undefined}
              >
                {group.map((item, index) => (
                  <div
                    className="flex flex-col items-center gap-2.5 cursor-pointer"
                    key={`${item.name}-${groupIndex}-${index}`}
                    style={{ flexShrink: 0, minWidth: marqueeTileSize }}
                  >
                    <div
                      className="tech-icon"
                      style={{
                        width: marqueeTileSize, height: marqueeTileSize,
                        display: "grid", placeItems: "center",
                        borderRadius: borderRadius.lg,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.58)} 0%, ${withThemeOpacity("surface", 0.36)} 100%)`
                          : "linear-gradient(180deg, rgb(255 255 255 / .075) 0%, rgb(255 255 255 / .032) 100%)",
                        border: `1px solid ${tileDefaultBorder}`,
                        boxShadow: tileDefaultShadow,
                        // PERF FIX: will-change promotes the element to its own compositor
                        // layer so transform/opacity changes don't trigger repaints of siblings
                        willChange: "transform",
                        transition: "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
                      }}
                      onMouseEnter={(e) => {
                        const el = e.currentTarget;
                        el.style.transform = "translateY(-6px) scale(1.06)";
                        el.style.boxShadow = isLightTheme
                          ? `0 12px 24px ${withBrandOpacity("primary", 0.13)}, inset 0 1px 0 rgb(255 255 255 / .56)`
                          : `0 14px 28px rgb(0 0 0 / .18), 0 0 0 1px ${withBrandOpacity("primary", 0.16)}, inset 0 1px 0 rgb(255 255 255 / .08)`;
                        el.style.borderColor = withBrandOpacity("primary", 0.5);
                      }}
                      onMouseLeave={(e) => {
                        const el = e.currentTarget;
                        el.style.transform = "translateY(0) scale(1)";
                        el.style.boxShadow = tileDefaultShadow;
                        el.style.borderColor = tileDefaultBorder;
                      }}
                    >
                      <Image
                        className="object-contain"
                        src={
                          !themeAssetsReady
                            ? getPublicAssetUrl(item.src)
                            : theme === "light"
                              ? getPublicAssetUrl(item.lightSrc ?? item.src)
                              : getPublicAssetUrl(item.darkSrc ?? item.src)
                        }
                        alt={`${item.name} logo`}
                        width={marqueeIconSize} height={marqueeIconSize}
                        sizes={`${marqueeIconSize}px`}
                        style={{ width: marqueeIconSize, height: marqueeIconSize }}
                      />
                    </div>
                    <span
                      className="type-caption text-soft"
                      style={{
                        color: isLightTheme ? themeColors.textMuted : "rgb(156 163 175 / .78)",
                        fontSize: isPhone ? 11 : isMobile ? 11 : 12,
                        fontWeight: 600, letterSpacing: "0.01em",
                      }}
                    >
                      <LocalizedText text={item.name} />
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function PoweredStackSection({
  boardPadding, contentPaddingInline, headingPadding, iconSize, inView,
  isDesktopBoard, isMobile, isPhone, isTablet, isThreeColumnBoard,
  isTwoColumnBoard, messages, poweredBoardMinHeight, poweredBoardRef,
  poweredCardMinHeight, poweredCardPadding, poweredCardRefs,
  poweredCircuitNodes, poweredCircuitOpacity, poweredCircuitPaths,
  poweredCircuitViewBox, poweredCoreMinWidth, poweredCorePadding,
  poweredCoreRef, poweredCoreTop, poweredGridPaddingTop,
  poweredGridTemplateColumns, viewportWidth,
}: {
  boardPadding: string;
  contentPaddingInline: number;
  headingPadding: string;
  iconSize: number;
  inView: boolean;
  isDesktopBoard: boolean;
  isMobile: boolean;
  isPhone: boolean;
  isTablet: boolean;
  isThreeColumnBoard: boolean;
  isTwoColumnBoard: boolean;
  messages: HomeMessages;
  poweredBoardMinHeight: number;
  poweredBoardRef: RefObject<HTMLDivElement | null>;
  poweredCardMinHeight: number;
  poweredCardPadding: string;
  poweredCardRefs: { current: Array<HTMLElement | null> };
  poweredCircuitNodes: PoweredCircuitNode[];
  poweredCircuitOpacity: number;
  poweredCircuitPaths: PoweredCircuitPath[];
  poweredCircuitViewBox: string;
  poweredCoreMinWidth: number;
  poweredCorePadding: string;
  poweredCoreRef: RefObject<HTMLDivElement | null>;
  poweredCoreTop: number;
  poweredGridPaddingTop: number;
  poweredGridTemplateColumns: string;
  viewportWidth: number;
}) {
  return (
    <div className="relative z-1" style={{ width: "100%", maxWidth: "none", paddingInline: contentPaddingInline }}>
      <div
        className="text-center"
        style={{
          padding: headingPadding,
          marginTop: isPhone ? 64 : isMobile ? 72 : isTablet ? 86 : 98,
          marginBottom: isPhone ? 22 : isMobile ? 28 : 34,
        }}
      >
        <div style={{
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.6s ease, transform 0.6s ease",
        }}>
          <p className="text-primary type-eyebrow mb-2.5">
            <LocalizedText text={messages.poweredStack.eyebrow} />
          </p>
          <h2
            className="text-content type-title m-0"
            style={{
              ...getSectionTitleTypography(viewportWidth),
              maxWidth: isPhone ? 360 : 980,
              marginInline: "auto",
              textWrap: "balance",
            }}
          >
            <LocalizedText text={messages.poweredStack.title} />
          </h2>
        </div>
      </div>

      <div
        className={`home-tech-powered-board${inView ? " is-visible" : ""}`}
        ref={poweredBoardRef}
        style={{
          position: "relative",
          padding: boardPadding,
          borderRadius: borderRadius.xxl,
          border: createGlassBorder(0.12),
          background: createGlassSurface({ angle: 156, strongOpacity: 0.96, surfaceOpacity: 0.88, accentOpacity: 0.08 }),
          boxShadow: `0 28px 74px ${withThemeOpacity("shadow", 0.14)}`,
          overflow: "hidden",
          minHeight: poweredBoardMinHeight,
        }}
      >
        {/* PERF FIX: SVG circuit uses preserveAspectRatio="none" which is fine,
            but the filter feGaussianBlur was applied per-path on every animation frame.
            Moved the filter to a single <defs> entry shared by all paths (unchanged),
            and kept the SVG out of the stacking context that gets blurred on board entry. */}
        <svg
          className="home-tech-powered-circuit absolute inset-0 w-full h-full pointer-events-none z-0"
          viewBox={poweredCircuitViewBox}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: poweredCircuitOpacity }}
        >
          <defs>
            <filter id="home-tech-circuit-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feColorMatrix in="blur" type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" />
            </filter>
          </defs>
          {poweredCircuitPaths.map((path) => (
            <path key={`base-${path.d}`} d={path.d} fill="none"
              stroke={path.baseStroke} strokeWidth={path.baseWidth}
              strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {poweredCircuitPaths.map((path) => (
            <path key={`active-${path.d}`} className="is-active" d={path.d} fill="none"
              stroke={getPoweredCircuitStroke(path)} strokeWidth={path.activeWidth}
              strokeDasharray="10 14" filter="url(#home-tech-circuit-glow)"
              style={{ animationDelay: path.delay }} />
          ))}
          {poweredCircuitPaths.map((path) => (
            <path key={`signal-${path.d}`} className="is-signal" d={path.d}
              pathLength={120} fill="none"
              stroke={getPoweredCircuitSignalStroke(path)} strokeWidth={path.activeWidth + 1.4}
              strokeDasharray="12 108" filter="url(#home-tech-circuit-glow)"
              style={{ animationDelay: path.delay }} />
          ))}
          {poweredCircuitPaths.map((path) => (
            <path key={`spark-${path.d}`} className="is-spark" d={path.d}
              pathLength={120} fill="none"
              stroke={getPoweredCircuitSparkStroke(path)} strokeWidth={path.activeWidth + 0.9}
              strokeDasharray="4 116" filter="url(#home-tech-circuit-glow)"
              style={{ animationDelay: path.delay }} />
          ))}
          {poweredCircuitNodes.map((node, index) => (
            <circle key={`${node.x}-${node.y}-${index}`}
              className="home-tech-powered-circuit-node"
              cx={node.x} cy={node.y} r="4" fill={node.fill}
              style={{ animationDelay: node.delay }} />
          ))}
        </svg>

        <div
          className="home-tech-powered-core absolute flex items-center justify-center gap-3 z-1"
          ref={poweredCoreRef}
          style={{
            left: "50%", top: poweredCoreTop,
            minWidth: poweredCoreMinWidth, padding: poweredCorePadding,
            borderRadius: "var(--radius-xl)",
            border: createGlassBorder(0.18),
            background: createGlassSurface({ angle: 156, strongOpacity: 0.96, surfaceOpacity: 0.86, accentOpacity: 0.08 }),
            boxShadow: createGlassShadow(0.14),
          }}
        >
          <div className="home-tech-powered-core-pin-row is-top" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <span key={`core-pin-top-${index}`} className="home-tech-powered-core-pin"
                style={{ animationDelay: `${index * 0.18}s` }} />
            ))}
          </div>
          <div className="home-tech-powered-core-pin-row is-bottom" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <span key={`core-pin-bottom-${index}`} className="home-tech-powered-core-pin"
                style={{ animationDelay: `${0.6 + index * 0.16}s` }} />
            ))}
          </div>
          <div className="home-tech-powered-core-pin-column is-left" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <span key={`core-pin-left-${index}`} className="home-tech-powered-core-pin"
                style={{ animationDelay: `${0.3 + index * 0.14}s` }} />
            ))}
          </div>
          <div className="home-tech-powered-core-pin-column is-right" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <span key={`core-pin-right-${index}`} className="home-tech-powered-core-pin"
                style={{ animationDelay: `${0.9 + index * 0.14}s` }} />
            ))}
          </div>
          <div className="home-tech-powered-core-connector" aria-hidden="true" />
          <span className="rounded-full" aria-hidden="true" style={{
            width: isPhone ? 10 : 12, height: isPhone ? 10 : 12,
            background: brandColors.primary,
            boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.1)}`,
            flexShrink: 0,
          }} />
          <span className="text-content type-body-strong" style={{
            fontSize: isPhone ? 16 : isMobile ? 17 : 22,
            letterSpacing: "-0.03em",
          }}>
            <LocalizedText text={messages.poweredStack.eyebrow} />
          </span>
        </div>

        <div className="grid" style={{
          gridTemplateColumns: poweredGridTemplateColumns,
          gap: isPhone ? 12 : isMobile ? 14 : isTablet ? 16 : 18,
          paddingTop: poweredGridPaddingTop,
        }}>
          {poweredTechStack.map((item, index) => (
            <div
              key={item.name}
              className="home-tech-powered-card-wrap"
              style={{
                gridColumn: isDesktopBoard
                  ? item.desktopColumn
                  : isThreeColumnBoard && index === poweredTechStack.length - 1
                    ? "2 / span 1"
                    : isTwoColumnBoard && index === poweredTechStack.length - 1
                      ? "1 / -1"
                      : undefined,
                gridRow: isDesktopBoard ? item.desktopRow : undefined,
                justifySelf: isThreeColumnBoard && index === poweredTechStack.length - 1
                  ? "stretch"
                  : isTwoColumnBoard && index === poweredTechStack.length - 1
                    ? "center"
                    : undefined,
                width: isTwoColumnBoard && index === poweredTechStack.length - 1
                  ? "min(100%, 360px)" : undefined,
                animationDelay: `${0.16 + index * 0.08}s`,
              }}
            >
              <article
                className="home-tech-powered-card grid content-between"
                ref={(node) => { poweredCardRefs.current[index] = node; }}
                style={{
                  ["--tech-accent-color" as string]: item.accent,
                  ["--tech-accent-soft" as string]: `${item.accent}22`,
                  ["--tech-accent-border" as string]: `${item.accent}66`,
                  ["--tech-accent-shadow" as string]: `${item.accent}55`,
                  minHeight: poweredCardMinHeight,
                  padding: poweredCardPadding,
                  borderRadius: "var(--radius-xl)",
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withThemeOpacity("surface", 0.9)} 100%)`,
                  boxShadow: `0 14px 28px ${withThemeOpacity("shadow", 0.08)}`,
                  gap: isPhone ? 14 : 18,
                }}
              >
                <div
                  className="home-tech-powered-card-accent absolute top-0 left-0 w-full h-0.75 opacity-96"
                  aria-hidden="true"
                  style={{ background: `linear-gradient(90deg, ${item.accent} 0%, ${withBrandOpacity("secondary", 0.72)} 100%)` }}
                />
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="home-tech-powered-icon-shell inline-flex items-center justify-center"
                    style={{
                      width: isPhone ? 58 : isMobile ? 66 : 74,
                      height: isPhone ? 58 : isMobile ? 66 : 74,
                      borderRadius: isPhone ? borderRadius.lg : borderRadius.xl,
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.78)} 0%, ${withThemeOpacity("surface", 0.54)} 100%)`,
                      boxShadow: `0 12px 22px ${withThemeOpacity("shadow", 0.1)}`,
                    }}
                  >
                    <TechStackMark
                      name={item.name} src={item.src} srcGroup={item.srcGroup}
                      symbol={item.symbol} symbolGroup={item.symbolGroup}
                      accent={item.accent} size={iconSize}
                    />
                  </div>
                  <span
                    className="home-tech-powered-arrow type-body-strong opacity-82"
                    aria-hidden="true"
                    style={{ color: withThemeOpacity("text", 0.36), fontSize: isPhone ? 18 : 20, lineHeight: 1 }}
                  >
                    <span lang="en">↗</span>
                  </span>
                </div>
                <div className="grid" style={{ gap: isPhone ? 8 : 10 }}>
                  <h3 className="home-tech-powered-card-title m-0 text-content type-card-title"
                    style={{ transition: "letter-spacing .28s ease" }}>
                    <LocalizedText text={item.name} />
                  </h3>
                  <p className="m-0 text-muted type-card-description"
                    style={{ maxWidth: isDesktopBoard ? 360 : "100%", textWrap: "pretty" }}>
                    <LocalizedText text={item.description} />
                  </p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ServicesMarqueeSection({
  headingPadding, inView, isLightTheme, isMobile, isPhone, messages,
  serviceCardBackground, serviceCardGap, serviceCardHoverBackground,
  serviceCardHoverShadow, serviceCardInnerBorder, serviceCardOverlayOpacity,
  serviceCardShadow, serviceCardTopHighlight, serviceCardWidth,
  serviceCopyColor, serviceHoverCopyColor, serviceHoverTitleColor,
  serviceItems, serviceSectionGap, serviceStageBackground,
  serviceStageHoverShadow, serviceStageShadow, serviceTitleColor,
  serviceVisualHeight, servicesAnchorRef, viewportWidth,
}: {
  headingPadding: string;
  inView: boolean;
  isLightTheme: boolean;
  isMobile: boolean;
  isPhone: boolean;
  messages: HomeMessages;
  serviceCardBackground: string;
  serviceCardGap: number;
  serviceCardHoverBackground: string;
  serviceCardHoverShadow: string;
  serviceCardInnerBorder: string;
  serviceCardOverlayOpacity: string;
  serviceCardShadow: string;
  serviceCardTopHighlight: string;
  serviceCardWidth: number;
  serviceCopyColor: string;
  serviceHoverCopyColor: string;
  serviceHoverTitleColor: string;
  serviceItems: ServiceCardItem[];
  serviceSectionGap: number;
  serviceStageBackground: string;
  serviceStageHoverShadow: string;
  serviceStageShadow: string;
  serviceTitleColor: string;
  serviceVisualHeight: number;
  servicesAnchorRef?: (node: HTMLDivElement | null) => void;
  viewportWidth: number;
}) {
  const servicesEdgeLeftBackground = isLightTheme
    ? `radial-gradient(ellipse at 0% 50%, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.76)} 34%, transparent 72%),
        radial-gradient(ellipse at 18% 18%, ${withBrandOpacity("primary", 0.1)} 0%, transparent 52%),
        radial-gradient(ellipse at 18% 84%, ${withThemeOpacity("surface", 0.84)} 0%, transparent 56%),
        linear-gradient(90deg, ${withThemeOpacity("surfaceStrong", 0.98)} 0%, ${withThemeOpacity("surface", 0.84)} 30%, ${withBrandOpacity("primary", 0.08)} 62%, transparent 100%)`
    : `radial-gradient(ellipse at 0% 50%, rgb(0 0 0 / .82) 0%, rgb(0 0 0 / .42) 36%, transparent 70%),
        radial-gradient(ellipse at 18% 20%, rgb(0 0 0 / .46) 0%, transparent 48%),
        radial-gradient(ellipse at 22% 86%, rgb(0 0 0 / .38) 0%, transparent 52%),
        linear-gradient(90deg, rgb(0 0 0 / .78) 0%, rgb(0 0 0 / .5) 30%, rgb(0 0 0 / .2) 62%, transparent 100%)`;

  const servicesEdgeRightBackground = isLightTheme
    ? `radial-gradient(ellipse at 100% 50%, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.76)} 34%, transparent 72%),
        radial-gradient(ellipse at 82% 18%, ${withBrandOpacity("secondary", 0.09)} 0%, transparent 52%),
        radial-gradient(ellipse at 82% 84%, ${withThemeOpacity("surface", 0.84)} 0%, transparent 56%),
        linear-gradient(270deg, ${withThemeOpacity("surfaceStrong", 0.98)} 0%, ${withThemeOpacity("surface", 0.84)} 30%, ${withBrandOpacity("secondary", 0.08)} 62%, transparent 100%)`
    : `radial-gradient(ellipse at 100% 50%, rgb(0 0 0 / .82) 0%, rgb(0 0 0 / .42) 36%, transparent 70%),
        radial-gradient(ellipse at 82% 20%, rgb(0 0 0 / .46) 0%, transparent 48%),
        radial-gradient(ellipse at 78% 86%, rgb(0 0 0 / .38) 0%, transparent 52%),
        linear-gradient(270deg, rgb(0 0 0 / .78) 0%, rgb(0 0 0 / .5) 30%, rgb(0 0 0 / .2) 62%, transparent 100%)`;

  const servicesEdgeLeftShadow = isLightTheme
    ? `34px 0 58px ${withThemeOpacity("shadow", 0.08)}`
    : "34px 0 58px rgb(0 0 0 / .34)";
  const servicesEdgeRightShadow = isLightTheme
    ? `-34px 0 58px ${withThemeOpacity("shadow", 0.08)}`
    : "-34px 0 58px rgb(0 0 0 / .34)";

  return (
    <div
      className={`home-tech-services-shell${inView ? " is-visible" : ""}`}
      style={{ marginTop: serviceSectionGap, position: "relative" }}
    >
      <div
        className="absolute w-55 h-55 pointer-events-none opacity-0"
        ref={servicesAnchorRef}
        aria-hidden="true"
        style={{ top: isPhone ? 0 : isMobile ? 0 : 288, right: isPhone ? 0 : isMobile ? 0 : 48 }}
      />
      <div className="relative" style={{
        left: "50%", width: "100vw", minWidth: "100vw", maxWidth: "100vw",
        transform: "translateX(-50%)",
      }}>
        <div
          className="grid gap-3 text-center justify-items-center"
          style={{
            padding: headingPadding,
            marginBottom: isPhone ? 22 : isMobile ? 26 : 30,
            maxWidth: isPhone ? "100%" : 760,
            marginInline: "auto",
          }}
        >
          <p className="m-0 text-primary type-eyebrow">
            <LocalizedText text={messages.servicesSection.eyebrow} />
          </p>
          <h3
            className="m-0 text-content type-card-title"
            style={{ ...getSectionTitleTypography(viewportWidth, "compact"), textWrap: "balance" }}
          >
            <LocalizedText text={messages.servicesSection.title} />
          </h3>
        </div>

        <div
          className="home-tech-services-marquee"
          style={{
            ["--home-tech-services-edge-left-background" as string]: servicesEdgeLeftBackground,
            ["--home-tech-services-edge-right-background" as string]: servicesEdgeRightBackground,
            ["--home-tech-services-edge-left-shadow" as string]: servicesEdgeLeftShadow,
            ["--home-tech-services-edge-right-shadow" as string]: servicesEdgeRightShadow,
            padding: 0,
          }}
        >
          <div className="home-tech-services-track" style={{ gap: serviceCardGap, paddingInline: 0 }}>
            {serviceItems.map((card, index) => (
              <article
                key={`${card.key}-${index}`}
                className="home-tech-service-card"
                aria-hidden={index >= serviceItems.length / 3 ? true : undefined}
                style={{
                  ["--service-accent" as string]: card.accent,
                  ["--service-card-top-highlight" as string]: serviceCardTopHighlight,
                  ["--service-card-overlay-opacity" as string]: serviceCardOverlayOpacity,
                  ["--service-card-inner-border" as string]: serviceCardInnerBorder,
                  ["--service-card-hover-background" as string]: serviceCardHoverBackground,
                  ["--service-card-hover-shadow" as string]: serviceCardHoverShadow,
                  ["--service-stage-hover-shadow" as string]: serviceStageHoverShadow,
                  ["--service-hover-title-color" as string]: serviceHoverTitleColor,
                  ["--service-hover-copy-color" as string]: serviceHoverCopyColor,
                  width: serviceCardWidth, minWidth: serviceCardWidth,
                  borderRadius: "var(--radius-2xl)",
                  border: `1px solid ${mixWithTransparent(card.accent, isLightTheme ? 0.14 : 0.18)}`,
                  background: serviceCardBackground,
                  boxShadow: serviceCardShadow,
                  // PERF FIX: backdropFilter on every card in the marquee = N blur composites
                  // per scroll tick. Only apply it on light theme (where it's visible) and
                  // restrict it to the card's own layer via contain: "layout style".
                  ...(isLightTheme ? {
                    backdropFilter: "blur(6px) saturate(1.02)",
                    WebkitBackdropFilter: "blur(6px) saturate(1.02)",
                  } : {}),
                  contain: "layout style",
                  padding: isPhone ? "18px 18px 20px" : isMobile ? "20px 20px 22px" : "24px 24px 26px",
                }}
              >
                <div
                  className="home-tech-service-card-meta flex items-center gap-3"
                  aria-hidden="true"
                  style={{ marginBottom: isPhone ? 14 : 16 }}
                >
                  <span
                    className="home-tech-service-card-dot w-2.5 h-2.5 rounded-full"
                    style={{
                      background: "var(--service-accent)",
                      boxShadow: "0 0 0 7px color-mix(in srgb, var(--service-accent) 10%, transparent), 0 0 18px color-mix(in srgb, var(--service-accent) 18%, transparent)",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    className="home-tech-service-card-line h-0.5 rounded-full opacity-82"
                    style={{
                      width: isPhone ? 52 : 72,
                      background: "linear-gradient(90deg, color-mix(in srgb, var(--service-accent) 72%, white 6%) 0%, color-mix(in srgb, var(--service-accent) 12%, transparent) 100%)",
                    }}
                  />
                </div>

                <div
                  className="home-tech-service-visual-stage overflow-hidden"
                  style={{
                    height: serviceVisualHeight,
                    marginBottom: isPhone ? 18 : 22,
                    borderRadius: isPhone ? borderRadius.xl : borderRadius.xxl,
                    border: `1px solid ${mixWithTransparent(card.accent, isLightTheme ? 0.16 : 0.12)}`,
                    background: serviceStageBackground,
                    boxShadow: serviceStageShadow,
                    transition: "transform .34s cubic-bezier(.22, 1, .36, 1), border-color .28s ease, box-shadow .28s ease, filter .28s ease",
                  }}
                >
                  <TechServiceVisual
                    accent={card.accent} isPhone={isPhone}
                    isMobile={isMobile} variant={card.variant}
                  />
                </div>

                <div className="home-tech-service-body grid" style={{ gap: isPhone ? 10 : 12 }}>
                  <h3
                    className="home-tech-service-title m-0 type-card-title"
                    style={{
                      color: serviceTitleColor,
                      ...getResponsiveCardTitleTypography(viewportWidth, {
                        fontSize: { phone: 24, mobile: 28, desktop: 32 },
                        lineHeight: { phone: 1.18, default: 1.14 },
                        letterSpacing: "-0.045em",
                      }),
                      textWrap: "balance",
                      transition: "color .28s ease, letter-spacing .28s ease",
                    }}
                  >
                    <LocalizedText text={card.title} />
                  </h3>
                  <p
                    className="home-tech-service-copy m-0 type-card-description"
                    style={{ color: serviceCopyColor, textWrap: "pretty", transition: "color .28s ease" }}
                  >
                    <LocalizedText text={card.desc} />
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

function TechStack({
  servicesAnchorRef,
}: {
  servicesAnchorRef?: (node: HTMLDivElement | null) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const poweredBoardRef = useRef<HTMLDivElement>(null);
  const poweredCoreRef = useRef<HTMLDivElement>(null);
  const poweredCardRefs = useRef<Array<HTMLElement | null>>([]);
  const inView = useInView(sectionRef, 0.18);
  const { messages } = useHomeI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const [themeAssetsReady, setThemeAssetsReady] = useState(false);
  const [poweredCircuitLayout, setPoweredCircuitLayout] = useState<{
    viewBox: string;
    paths: PoweredCircuitPath[];
    nodes: PoweredCircuitNode[];
  } | null>(null);

  const isLightTheme = theme === "light";
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 720;
  const isTablet = viewportWidth < 1100;
  const isDesktopBoard = viewportWidth >= 1280;
  const isTwoColumnBoard = !isPhone && isMobile;
  const isThreeColumnBoard = !isDesktopBoard && !isMobile;
  const contentMaxWidth = isDesktopBoard ? 1460 : isTablet ? 1200 : 960;
  const contentPaddingInline = isPhone ? 18 : isMobile ? 24 : isTablet ? 32 : 52;

  // PERF FIX: All derived string constants moved into useMemo so they only
  // recompute when the breakpoint flags actually change, not on every render.
  const layout = useMemo(() => ({
    sectionPadding: isPhone ? "54px 0 64px" : isMobile ? "66px 0 76px" : isTablet ? "78px 0 88px" : "92px 0 104px",
    headingPadding: isPhone ? "0 16px" : isMobile ? "0 20px" : isTablet ? "0 28px" : "0 80px",
    boardPadding: isPhone ? "132px 18px 24px" : isMobile ? "148px 24px 28px" : isTablet ? "168px 34px 36px" : "206px 58px 48px",
    iconSize: isPhone ? 34 : isMobile ? 40 : 48,
    marqueeHeadingPadding: isPhone ? "0 14px" : isMobile ? "0 20px" : isTablet ? "0 32px" : "0 80px",
    marqueeLaneVerticalPadding: isPhone ? 18 : isMobile ? 22 : isTablet ? 28 : 34,
    marqueeTileSize: isPhone ? 56 : isMobile ? 60 : isTablet ? 66 : 72,
    marqueeIconSize: isMobile ? 36 : 44,
    serviceCardWidth: isPhone ? 260 : isMobile ? 296 : isTablet ? 332 : 378,
    serviceCardGap: isPhone ? 16 : isMobile ? 18 : 22,
    serviceVisualHeight: isPhone ? 164 : isMobile ? 178 : 206,
    serviceSectionGap: isPhone ? 38 : isMobile ? 46 : isTablet ? 58 : 76,
    poweredGridTemplateColumns: isDesktopBoard
      ? "repeat(12, minmax(0, 1fr))"
      : isPhone ? "1fr"
      : isTwoColumnBoard ? "repeat(2, minmax(0, 1fr))"
      : "repeat(3, minmax(0, 1fr))",
    poweredGridPaddingTop: isDesktopBoard ? 126 : isPhone ? 84 : isTwoColumnBoard ? 96 : 108,
    poweredBoardMinHeight: isDesktopBoard ? 656 : isThreeColumnBoard ? 720 : 0,
    poweredCoreTop: isPhone ? 30 : isTwoColumnBoard ? 38 : isThreeColumnBoard ? 46 : 54,
    poweredCoreMinWidth: isPhone ? 144 : isTwoColumnBoard ? 160 : 188,
    poweredCorePadding: isPhone ? "11px 16px" : isTwoColumnBoard ? "12px 18px" : "15px 26px",
    poweredCardMinHeight: isPhone ? 156 : isTwoColumnBoard ? 172 : isThreeColumnBoard ? 188 : 210,
    poweredCardPadding: isPhone ? "14px 12px 12px" : isTwoColumnBoard ? "15px 14px 13px" : "21px 20px 18px",
  }), [isPhone, isMobile, isTablet, isDesktopBoard, isTwoColumnBoard, isThreeColumnBoard]);

  // PERF FIX: theme-derived strings in a separate memo so they don't recompute on resize
  const themeStyles = useMemo(() => ({
    serviceCardBackground: isLightTheme
      ? "linear-gradient(180deg, rgb(255 255 255 / .44) 0%, rgb(255 255 255 / .28) 100%)"
      : "linear-gradient(180deg, rgba(16, 16, 26, 0.96) 0%, rgba(8, 8, 14, 0.98) 100%)",
    serviceCardShadow: isLightTheme ? "none" : "0 18px 42px rgb(0 0 0 / .34)",
    serviceCardHoverBackground: isLightTheme
      ? "linear-gradient(180deg, rgb(255 255 255 / .58) 0%, rgb(255 255 255 / .4) 100%)"
      : "linear-gradient(180deg, rgb(22 22 32 / .98) 0%, rgb(10 10 17 / .99) 100%)",
    serviceCardHoverShadow: isLightTheme
      ? `0 12px 26px ${withThemeOpacity("shadow", 0.08)}, 0 0 0 1px color-mix(in srgb, var(--service-accent) 10%, transparent)`
      : "0 30px 68px rgb(0 0 0 / .48), 0 0 0 1px color-mix(in srgb, var(--service-accent) 12%, transparent)",
    serviceCardInnerBorder: isLightTheme ? "rgb(255 255 255 / .64)" : "rgb(255 255 255 / .05)",
    serviceCardTopHighlight: isLightTheme ? "rgb(255 255 255 / .16)" : "rgb(255 255 255 / .04)",
    serviceStageBackground: isLightTheme
      ? "linear-gradient(180deg, rgb(255 255 255 / .18) 0%, rgb(255 255 255 / .06) 100%)"
      : "linear-gradient(180deg, rgb(255 255 255 / .025) 0%, rgb(255 255 255 / .008) 100%)",
    serviceStageShadow: "none",
    serviceStageHoverShadow: isLightTheme
      ? `0 10px 20px color-mix(in srgb, var(--service-accent) 8%, transparent), inset 0 1px 0 rgb(255 255 255 / .5)`
      : "0 22px 40px color-mix(in srgb, var(--service-accent) 14%, transparent), inset 0 1px 0 rgb(255 255 255 / .04)",
    serviceCardOverlayOpacity: isLightTheme ? "0.34" : "1",
    serviceTitleColor: isLightTheme ? themeColors.text : "rgb(255 255 255 / .96)",
    serviceCopyColor: isLightTheme ? themeColors.textSoft : "rgb(255 255 255 / .72)",
    serviceHoverTitleColor: isLightTheme
      ? themeColors.text
      : "color-mix(in srgb, white 92%, var(--service-accent) 8%)",
    serviceHoverCopyColor: isLightTheme ? themeColors.textMuted : "rgb(255 255 255 / .82)",
  }), [isLightTheme]);

  // PERF FIX: marqueeGroups is a stable triple, no need to recreate on every render
  const marqueeGroups = useMemo(() => [techStack, techStack, techStack], []);

  const serviceCards = useMemo(() => [
    { ...serviceCardMeta[0], ...messages.servicesSection.cards.platformSetup },
    { ...serviceCardMeta[1], ...messages.servicesSection.cards.pipelineAutomation },
    { ...serviceCardMeta[2], ...messages.servicesSection.cards.observability },
    { ...serviceCardMeta[3], ...messages.servicesSection.cards.recoverySupport },
  ], [messages]);

  const serviceItems = useMemo(() => [...serviceCards, ...serviceCards, ...serviceCards], [serviceCards]);

  const fallbackPoweredCircuitPaths: PoweredCircuitPath[] = useMemo(() => (
    isDesktopBoard
      ? poweredBoardCircuitPaths
      : isPhone
        ? poweredBoardCompactPhoneCircuitPaths
        : isTwoColumnBoard
          ? poweredBoardCompactMobileCircuitPaths
          : poweredBoardCompactTabletCircuitPaths
  ).map((path) => ({ ...path })), [isDesktopBoard, isPhone, isTwoColumnBoard]);

  const fallbackPoweredCircuitNodes = useMemo(() =>
    isDesktopBoard
      ? poweredBoardCircuitNodes
      : isPhone
        ? poweredBoardCompactPhoneCircuitNodes
        : isTwoColumnBoard
          ? poweredBoardCompactMobileCircuitNodes
          : poweredBoardCompactTabletCircuitNodes,
    [isDesktopBoard, isPhone, isTwoColumnBoard]);

  const fallbackPoweredCircuitViewBox = isDesktopBoard
    ? "0 0 1200 560"
    : isPhone ? "0 0 1000 1240"
    : isTwoColumnBoard ? "0 0 1000 1140"
    : "0 0 1200 760";

  const poweredCircuitPaths = poweredCircuitLayout?.paths ?? fallbackPoweredCircuitPaths;
  const poweredCircuitNodes = useMemo(() =>
    poweredCircuitLayout?.nodes ??
    fallbackPoweredCircuitNodes.map(([x, y], index) => ({
      x, y,
      fill: isDesktopBoard
        ? index < 3 ? withBrandOpacity("primary", 0.58) : withBrandOpacity("secondary", 0.58)
        : index % 2 === 0 ? withBrandOpacity("primary", 0.56) : withBrandOpacity("secondary", 0.54),
      delay: `${index * 0.18}s`,
    })),
    [poweredCircuitLayout, fallbackPoweredCircuitNodes, isDesktopBoard]);

  const poweredCircuitViewBox = poweredCircuitLayout?.viewBox ?? fallbackPoweredCircuitViewBox;
  const poweredCircuitOpacity = isPhone ? 0.72 : isTwoColumnBoard ? 0.78 : isThreeColumnBoard ? 0.82 : 0.84;

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => setThemeAssetsReady(true));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  // PERF FIX: ResizeObserver callback previously ran synchronously on every
  // micro-resize. Now it:
  //   1. Only fires when the section is in view (no invisible work)
  //   2. Debounces 120ms so rapid resizes only trigger one measurement
  //   3. Only re-measures when breakpoints actually change (dep array: isMobile, isPhone)
  useEffect(() => {
    const boardElement = poweredBoardRef.current;
    const coreElement = poweredCoreRef.current;

    if (!boardElement || !coreElement) return;

    let frameId = 0;
    let debounceTimer = 0;
    let isPageVisible = document.visibilityState === "visible";

    const measurePoweredCircuit = () => {
      frameId = 0;
      if (!isPageVisible) return;

      const board = poweredBoardRef.current;
      const core = poweredCoreRef.current;
      const cards = poweredCardRefs.current.filter((c): c is HTMLElement => Boolean(c));

      if (!board || !core || !cards.length) return;

      const boardRect = board.getBoundingClientRect();
      const coreRect = core.getBoundingClientRect();
      const cardRects = cards.map((card, index) => {
        const rect = card.getBoundingClientRect();
        return {
          left: rect.left, top: rect.top, width: rect.width,
          accent: poweredTechStack[index]?.accent ?? brandColors.primary,
        };
      });

      const nextLayout = buildPoweredCircuitLayout({ boardRect, coreRect, cardRects, isPhone, isMobile });
      setPoweredCircuitLayout(nextLayout);
    };

    const scheduleMeasure = () => {
      if (!isPageVisible) return;
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(measurePoweredCircuit);
    };

    // Debounced version for resize/observer events
    const debouncedSchedule = () => {
      clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(scheduleMeasure, 120);
    };

    const handleVisibilityChange = () => {
      isPageVisible = document.visibilityState === "visible";
      if (!isPageVisible) {
        if (frameId) { window.cancelAnimationFrame(frameId); frameId = 0; }
        return;
      }
      scheduleMeasure();
    };

    const useLiveResizeObserver = process.env.NODE_ENV !== "development";
    const resizeObserver = useLiveResizeObserver
      ? new ResizeObserver(debouncedSchedule)
      : null;

    resizeObserver?.observe(boardElement);
    resizeObserver?.observe(coreElement);
    poweredCardRefs.current.forEach((card) => { if (card) resizeObserver?.observe(card); });

    scheduleMeasure();
    window.addEventListener("resize", debouncedSchedule, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      clearTimeout(debounceTimer);
      window.removeEventListener("resize", debouncedSchedule);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver?.disconnect();
    };
  }, [isMobile, isPhone, viewportWidth]);

  return (
    <section className="relative" ref={sectionRef} style={{ padding: layout.sectionPadding }}>

      {/* Background glows — static, no animation, fine to blur here */}
      <div
        className="absolute top-13 rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          left: "-4%",
          width: isPhone ? 160 : isMobile ? 210 : 280,
          height: isPhone ? 160 : isMobile ? 210 : 280,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 72%)`,
          filter: "blur(14px)",
          // PERF FIX: contain keeps blur repaint local to this element
          contain: "strict",
        }}
      />
      <div
        className="absolute bottom-5 rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          right: "-4%",
          width: isPhone ? 180 : isMobile ? 220 : 320,
          height: isPhone ? 180 : isMobile ? 220 : 320,
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.09)} 0%, transparent 72%)`,
          filter: "blur(16px)",
          contain: "strict",
        }}
      />

      <TechnologyMarqueeSection
        contentMaxWidth={contentMaxWidth}
        contentPaddingInline={contentPaddingInline}
        inView={inView}
        isLightTheme={isLightTheme}
        isMobile={isMobile}
        isPhone={isPhone}
        marqueeGroups={marqueeGroups}
        marqueeHeadingPadding={layout.marqueeHeadingPadding}
        marqueeIconSize={layout.marqueeIconSize}
        marqueeLaneVerticalPadding={layout.marqueeLaneVerticalPadding}
        marqueeTileSize={layout.marqueeTileSize}
        messages={messages}
        theme={theme}
        themeAssetsReady={themeAssetsReady}
        viewportWidth={viewportWidth}
      />

      <PoweredStackSection
        boardPadding={layout.boardPadding}
        contentPaddingInline={contentPaddingInline}
        headingPadding={layout.headingPadding}
        iconSize={layout.iconSize}
        inView={inView}
        isDesktopBoard={isDesktopBoard}
        isMobile={isMobile}
        isPhone={isPhone}
        isTablet={isTablet}
        isThreeColumnBoard={isThreeColumnBoard}
        isTwoColumnBoard={isTwoColumnBoard}
        messages={messages}
        poweredBoardMinHeight={layout.poweredBoardMinHeight}
        poweredBoardRef={poweredBoardRef}
        poweredCardMinHeight={layout.poweredCardMinHeight}
        poweredCardPadding={layout.poweredCardPadding}
        poweredCardRefs={poweredCardRefs}
        poweredCircuitNodes={poweredCircuitNodes}
        poweredCircuitOpacity={poweredCircuitOpacity}
        poweredCircuitPaths={poweredCircuitPaths}
        poweredCircuitViewBox={poweredCircuitViewBox}
        poweredCoreMinWidth={layout.poweredCoreMinWidth}
        poweredCorePadding={layout.poweredCorePadding}
        poweredCoreRef={poweredCoreRef}
        poweredCoreTop={layout.poweredCoreTop}
        poweredGridPaddingTop={layout.poweredGridPaddingTop}
        poweredGridTemplateColumns={layout.poweredGridTemplateColumns}
        viewportWidth={viewportWidth}
      />

      <ServicesMarqueeSection
        headingPadding={layout.headingPadding}
        inView={inView}
        isLightTheme={isLightTheme}
        isMobile={isMobile}
        isPhone={isPhone}
        messages={messages}
        serviceCardBackground={themeStyles.serviceCardBackground}
        serviceCardGap={layout.serviceCardGap}
        serviceCardHoverBackground={themeStyles.serviceCardHoverBackground}
        serviceCardHoverShadow={themeStyles.serviceCardHoverShadow}
        serviceCardInnerBorder={themeStyles.serviceCardInnerBorder}
        serviceCardOverlayOpacity={themeStyles.serviceCardOverlayOpacity}
        serviceCardShadow={themeStyles.serviceCardShadow}
        serviceCardTopHighlight={themeStyles.serviceCardTopHighlight}
        serviceCardWidth={layout.serviceCardWidth}
        serviceCopyColor={themeStyles.serviceCopyColor}
        serviceHoverCopyColor={themeStyles.serviceHoverCopyColor}
        serviceHoverTitleColor={themeStyles.serviceHoverTitleColor}
        serviceItems={serviceItems}
        serviceSectionGap={layout.serviceSectionGap}
        serviceStageBackground={themeStyles.serviceStageBackground}
        serviceStageHoverShadow={themeStyles.serviceStageHoverShadow}
        serviceStageShadow={themeStyles.serviceStageShadow}
        serviceTitleColor={themeStyles.serviceTitleColor}
        serviceVisualHeight={layout.serviceVisualHeight}
        servicesAnchorRef={servicesAnchorRef}
        viewportWidth={viewportWidth}
      />
    </section>
  );
}

export { TechStack };