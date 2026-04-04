"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { poweredTechStack, techStack } from "../../data/homeData";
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
import { fontWeights, typography } from "@/styles/typography";

type PoweredCircuitPath = {
  d: string;
  baseStroke: string;
  baseWidth: number;
  activeWidth: number;
  delay: string;
  activeStroke?: string;
  accent?: "primary" | "secondary" | "neutral";
};

type PoweredCircuitNode = {
  x: number;
  y: number;
  fill: string;
  delay: string;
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

const poweredBoardCircuitPaths = [
  {
    d: "M600 84 V126 H165 V196",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0s, 0s",
  },
  {
    d: "M600 84 V126 H600 V196",
    accent: "neutral",
    baseStroke: "rgba(255,255,255,0.09)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.24s, 0.12s",
  },
  {
    d: "M600 84 V126 H1035 V196",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.2,
    delay: "0.4s, 0.2s",
  },
  {
    d: "M600 84 V306 H140 V390",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.56s, 0.28s",
  },
  {
    d: "M600 84 V306 H430 V390",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.76s, 0.38s",
  },
  {
    d: "M600 84 V306 H725 V390",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.98s, 0.49s",
  },
  {
    d: "M600 84 V306 H1055 V390",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.18s, 0.59s",
  },
] as const;

const poweredBoardCircuitNodes = [
  [600, 84],
  [165, 196],
  [600, 196],
  [1035, 196],
  [140, 390],
  [430, 390],
  [725, 390],
  [1055, 390],
] as const;

const poweredBoardCompactTabletCircuitPaths = [
  {
    d: "M600 88 V204",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0s, 0s",
  },
  {
    d: "M600 204 H200 V330",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.07)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.18s, 0.08s",
  },
  {
    d: "M600 204 H600 V330",
    accent: "neutral",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.3s, 0.14s",
  },
  {
    d: "M600 204 H1000 V330",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.07)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0.42s, 0.2s",
  },
  {
    d: "M600 204 V534",
    accent: "neutral",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.56s, 0.28s",
  },
  {
    d: "M600 534 H200",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.72s, 0.36s",
  },
  {
    d: "M600 534 H600",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.86s, 0.42s",
  },
  {
    d: "M600 534 H1000",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1s, 0.5s",
  },
  {
    d: "M600 534 V710",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.14s, 0.56s",
  },
] as const;

const poweredBoardCompactTabletCircuitNodes = [
  [600, 88],
  [600, 204],
  [200, 330],
  [600, 330],
  [1000, 330],
  [600, 534],
  [200, 534],
  [600, 534],
  [1000, 534],
  [600, 710],
] as const;

const poweredBoardCompactMobileCircuitPaths = [
  {
    d: "M500 92 V216",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0s, 0s",
  },
  {
    d: "M500 216 H248 V352",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.07)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.16s, 0.08s",
  },
  {
    d: "M500 216 H752 V352",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.07)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0.3s, 0.14s",
  },
  {
    d: "M500 216 V560",
    accent: "neutral",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.46s, 0.22s",
  },
  {
    d: "M500 560 H248",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.62s, 0.3s",
  },
  {
    d: "M500 560 H752",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.78s, 0.38s",
  },
  {
    d: "M500 560 V902",
    accent: "neutral",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.96s, 0.48s",
  },
  {
    d: "M500 902 H248",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.12s, 0.56s",
  },
  {
    d: "M500 902 H752",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.26s, 0.62s",
  },
  {
    d: "M500 902 V1088",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.42s, 0.7s",
  },
] as const;

const poweredBoardCompactMobileCircuitNodes = [
  [500, 92],
  [500, 216],
  [248, 352],
  [752, 352],
  [500, 560],
  [248, 560],
  [752, 560],
  [500, 902],
  [248, 902],
  [752, 902],
  [500, 1088],
] as const;

const poweredBoardCompactPhoneCircuitPaths = [
  {
    d: "M500 88 V180 H210 V1200",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.08)",
    baseWidth: 2,
    activeWidth: 2.1,
    delay: "0s, 0s",
  },
  {
    d: "M210 248 H128",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.07)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.18s, 0.08s",
  },
  {
    d: "M210 396 H128",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.07)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.32s, 0.14s",
  },
  {
    d: "M210 544 H128",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.48s, 0.22s",
  },
  {
    d: "M210 692 H128",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.06)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.64s, 0.3s",
  },
  {
    d: "M210 840 H128",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.8s, 0.38s",
  },
  {
    d: "M210 988 H128",
    accent: "secondary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "0.96s, 0.46s",
  },
  {
    d: "M210 1136 H128",
    accent: "primary",
    baseStroke: "rgba(255,255,255,0.05)",
    baseWidth: 2,
    activeWidth: 2,
    delay: "1.12s, 0.54s",
  },
] as const;

const poweredBoardCompactPhoneCircuitNodes = [
  [500, 88],
  [210, 180],
  [210, 248],
  [210, 396],
  [210, 544],
  [210, 692],
  [210, 840],
  [210, 988],
  [210, 1136],
] as const;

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

  const coreX = roundCircuitPoint(coreRect.left - boardRect.left + coreRect.width / 2);
  const coreY = roundCircuitPoint(coreRect.top - boardRect.top + coreRect.height / 2);
  const rowTolerance = isPhone ? 72 : isMobile ? 64 : 56;
  const branchOffset = isPhone ? 34 : isMobile ? 40 : 46;
  const cardTargetOffset = isPhone ? 6 : isMobile ? 7 : 8;
  const sortedCards = [...cardRects]
    .map((card) => ({
      centerX: roundCircuitPoint(card.left - boardRect.left + card.width / 2),
      topY: roundCircuitPoint(card.top - boardRect.top + cardTargetOffset),
      accent: card.accent,
    }))
    .sort((a, b) => (a.topY === b.topY ? a.centerX - b.centerX : a.topY - b.topY));

  const rows = sortedCards.reduce<typeof sortedCards[]>((groups, card) => {
    const lastGroup = groups.at(-1);

    if (!lastGroup) {
      groups.push([card]);
      return groups;
    }

    const lastAverageTop =
      lastGroup.reduce((sum, rowCard) => sum + rowCard.topY, 0) / lastGroup.length;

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
    const branchY = roundCircuitPoint(Math.max(previousBranchY + 28, rowTop - rowBranchOffset));
    const rowMinX = roundCircuitPoint(Math.min(...row.map((card) => card.centerX)));
    const rowMaxX = roundCircuitPoint(Math.max(...row.map((card) => card.centerX)));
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

type ServiceVisualVariant = "stack" | "flow" | "observability" | "shield";

const serviceCardMeta = [
  {
    key: "platformSetup",
    accent: "#7c8cff",
    variant: "stack",
  },
  {
    key: "pipelineAutomation",
    accent: brandColors.primary,
    variant: "flow",
  },
  {
    key: "observability",
    accent: "#60a5fa",
    variant: "observability",
  },
  {
    key: "recoverySupport",
    accent: "#a78bfa",
    variant: "shield",
  },
] as const satisfies readonly {
  key: "platformSetup" | "pipelineAutomation" | "observability" | "recoverySupport";
  accent: string;
  variant: ServiceVisualVariant;
}[];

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
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "12% 14% 18%",
            background: `radial-gradient(circle at 50% 26%, ${mixWithTransparent(accent, 0.22)} 0%, transparent 54%)`,
            filter: "blur(10px)",
          }}
        />
        {[0, 1, 2, 3].map((layer) => (
          <div
            key={`stack-layer-${layer}`}
            style={{
              position: "absolute",
              left: "50%",
              bottom: `${8 + layer * 18}px`,
              width: `${88 - layer * 11}%`,
              height: isPhone ? 18 : 20,
              transform: "translateX(-50%) perspective(180px) rotateX(62deg)",
              borderRadius: 999,
              border: `1px solid ${mixWithTransparent(accent, 0.14)}`,
              background: `linear-gradient(180deg, rgb(255 255 255 / ${0.02 + layer * 0.01}) 0%, transparent 100%)`,
              boxShadow: layer === 3 ? `0 0 26px ${mixWithTransparent(accent, 0.32)}` : "none",
            }}
          />
        ))}
        <div
          className="home-tech-service-visual-flicker"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "50%",
            top: isPhone ? "33%" : "31%",
            width: isPhone ? 136 : 164,
            height: isPhone ? 18 : 20,
            transform: "translateX(-50%)",
            borderRadius: 999,
            border: `2px solid ${mixWithTransparent(accent, 0.76)}`,
            background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.24)} 0%, transparent 72%)`,
            boxShadow: `0 0 30px ${mixWithTransparent(accent, 0.36)}`,
          }}
        />
        <div
          className="home-tech-service-visual-float"
          style={{
            position: "absolute",
            left: "50%",
            top: isPhone ? "10%" : "8%",
            width: iconSize,
            height: iconSize,
            transform: "translateX(-50%)",
            clipPath: "polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0% 50%)",
            background: `linear-gradient(160deg, ${mixWithTransparent(accent, 0.9)} 0%, ${accent} 56%, ${mixWithTransparent(accent, 0.34)} 100%)`,
            boxShadow: `0 14px 36px ${mixWithTransparent(accent, 0.32)}`,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
            }}
          >
            <span
              style={{
                position: "relative",
                display: "block",
                width: isPhone ? 36 : 42,
                height: isPhone ? 36 : 42,
              }}
            >
              {[["50%", "18%"], ["20%", "64%"], ["80%", "64%"]].map(([left, top], index) => (
                <span
                  key={`stack-node-${index}`}
                  style={{
                    position: "absolute",
                    left,
                    top,
                    width: isPhone ? 7 : 8,
                    height: isPhone ? 7 : 8,
                    transform: "translate(-50%, -50%)",
                    borderRadius: "50%",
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
                  key={`stack-line-${index}`}
                  style={{
                    position: "absolute",
                    left: line.left,
                    top: line.top,
                    width: line.width,
                    height: line.height,
                    transform: `translate(-50%, -50%) rotate(${line.rotate}deg)`,
                    borderRadius: 999,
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
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0 0 auto auto",
            width: isPhone ? 120 : 164,
            height: isPhone ? 88 : 110,
            borderRadius: "0 0 0 100%",
            background: `radial-gradient(circle at 10% 100%, ${mixWithTransparent(accent, 0.24)} 0%, transparent 70%)`,
            filter: "blur(4px)",
          }}
        />
        <svg
          viewBox="0 0 320 170"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
          }}
        >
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
            stroke={mixWithTransparent("#8b5cf6", 0.72)}
            strokeWidth="2.2"
            strokeLinecap="round"
            className="home-tech-service-visual-path"
            style={{ animationDelay: "0.35s" }}
          />
          {[
            { cx: 146, cy: 97 },
            { cx: 244, cy: 43 },
          ].map((node, index) => (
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
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        <div
          className="home-tech-service-visual-float"
          style={{
            position: "absolute",
            left: "7%",
            top: "14%",
            width: "58%",
            height: "62%",
            borderRadius: isPhone ? 22 : 26,
            border: `1px solid ${mixWithTransparent(accent, 0.18)}`,
            background: `linear-gradient(180deg, rgb(255 255 255 / .035) 0%, rgb(255 255 255 / .01) 100%)`,
            boxShadow: `0 18px 32px ${mixWithTransparent(accent, 0.1)}`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              height: isPhone ? 24 : 28,
              borderBottom: `1px solid ${mixWithTransparent(accent, 0.12)}`,
              background: "rgb(255 255 255 / .02)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 12,
              top: 10,
              display: "flex",
              gap: 6,
            }}
          >
            {["#ef4444", "#f59e0b", "#22c55e"].map((dot) => (
              <span
                key={dot}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: dot,
                }}
              />
            ))}
          </div>
          <svg
            viewBox="0 0 180 110"
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: isPhone ? "28px 12px 12px" : "32px 16px 16px",
              width: "calc(100% - 32px)",
              height: "calc(100% - 48px)",
            }}
          >
            <path
              d="M4 82 L40 68 L66 72 L94 34 L128 44 L170 18"
              fill="none"
              stroke={accent}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="home-tech-service-visual-path"
            />
            {[
              [40, 68],
              [94, 34],
              [170, 18],
            ].map(([cx, cy], index) => (
              <g key={`observe-node-${index}`} className="home-tech-service-visual-node">
                <circle cx={cx} cy={cy} r="7.5" fill={mixWithTransparent(accent, 0.28)} />
                <circle cx={cx} cy={cy} r="3.2" fill="rgb(255 255 255 / .94)" />
              </g>
            ))}
          </svg>
        </div>
        <div
          className="home-tech-service-visual-pulse"
          style={{
            position: "absolute",
            right: "8%",
            top: "18%",
            width: orbSize,
            height: orbSize,
            borderRadius: "50%",
            background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.32)} 0%, transparent 68%)`,
            display: "grid",
            placeItems: "center",
          }}
        >
          <span
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              border: `1px solid ${mixWithTransparent(accent, 0.22)}`,
            }}
          />
          <span
            style={{
              position: "absolute",
              width: "72%",
              height: "72%",
              borderRadius: "50%",
              border: `1px solid ${mixWithTransparent(accent, 0.3)}`,
            }}
          />
          <span
            style={{
              width: isPhone ? 10 : 12,
              height: isPhone ? 10 : 12,
              borderRadius: "50%",
              background: accent,
              boxShadow: `0 0 18px ${mixWithTransparent(accent, 0.42)}`,
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div
        style={{
          position: "absolute",
          left: "7%",
          top: "16%",
          width: "50%",
          height: "58%",
          borderRadius: isPhone ? 24 : 28,
          border: `1px solid ${mixWithTransparent(accent, 0.16)}`,
          background: `linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 100%)`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: isPhone ? 24 : 28,
            borderBottom: `1px solid ${mixWithTransparent(accent, 0.1)}`,
            background: "rgb(255 255 255 / .015)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: isPhone ? "44px 18px 18px" : "50px 22px 22px",
            borderLeft: `1px solid ${mixWithTransparent(accent, 0.14)}`,
            borderRight: `1px solid ${mixWithTransparent(accent, 0.08)}`,
          }}
        />
      </div>
      <div
        className="home-tech-service-visual-float"
        style={{
          position: "absolute",
          right: "8%",
          top: "8%",
          width: isPhone ? 122 : 142,
          height: isPhone ? 122 : 142,
          borderRadius: "50%",
          background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.12)} 0%, transparent 72%)`,
          display: "grid",
          placeItems: "center",
        }}
      >
        <span
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            border: `1px solid ${mixWithTransparent(accent, 0.16)}`,
          }}
        />
        <span
          style={{
            position: "absolute",
            width: "72%",
            height: "72%",
            borderRadius: "50%",
            border: `2px solid ${mixWithTransparent(accent, 0.28)}`,
            boxShadow: `0 0 24px ${mixWithTransparent(accent, 0.14)}`,
          }}
        />
        <span
          style={{
            position: "relative",
            width: isPhone ? 50 : 58,
            height: isPhone ? 60 : 68,
            clipPath: "polygon(50% 0%, 86% 17%, 86% 54%, 50% 100%, 14% 54%, 14% 17%)",
            background: `linear-gradient(180deg, ${mixWithTransparent(accent, 0.92)} 0%, ${mixWithTransparent(accent, 0.34)} 100%)`,
            boxShadow: `0 0 18px ${mixWithTransparent(accent, 0.28)}`,
          }}
        >
          <span
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: isPhone ? 14 : 16,
              height: isPhone ? 18 : 20,
              transform: "translate(-50%, -50%)",
              borderRadius: 999,
              border: "2px solid rgb(255 255 255 / .88)",
            }}
          />
        </span>
      </div>
    </div>
  );
}

function TechStackMark({
  name,
  src,
  srcGroup,
  symbol,
  symbolGroup,
  accent,
  size,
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
        src={getPublicAssetUrl(src)}
        alt={`${name} logo`}
        width={size}
        height={size}
        sizes={`${size}px`}
        style={{
          width: size,
          height: size,
          objectFit: "contain",
        }}
      />
    );
  }

  if (srcGroup?.length) {
    return (
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: size + 12,
          height: size,
          paddingInline: 4,
        }}
      >
        {srcGroup.map((entry, index) => {
          const badgeSize = Math.max(24, Math.round(size * 0.74));

          return (
            <span
              key={`${name}-${entry.alt}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: badgeSize,
                height: badgeSize,
                marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
                borderRadius: "50%",
                border: createGlassBorder(0.08),
                background: createGlassSurface({
                  angle: 145,
                  strongOpacity: 0.8,
                  surfaceOpacity: 0.58,
                  accentOpacity: 0.06,
                }),
                boxShadow: createGlassShadow(0.08),
                overflow: "hidden",
              }}
            >
              <Image
                src={getPublicAssetUrl(entry.src)}
                alt={`${entry.alt} logo`}
                width={Math.round(badgeSize * 0.64)}
                height={Math.round(badgeSize * 0.64)}
                sizes={`${Math.round(badgeSize * 0.64)}px`}
                style={{
                  width: Math.round(badgeSize * 0.64),
                  height: Math.round(badgeSize * 0.64),
                  objectFit: "contain",
                }}
              />
            </span>
          );
        })}
      </span>
    );
  }

  if (symbolGroup?.length) {
    return (
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: size + 8,
          height: size,
          paddingInline: 4,
        }}
      >
        {symbolGroup.map((entry, index) => (
          <span
            key={`${name}-${entry.label}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: Math.max(24, Math.round(size * 0.74)),
              height: Math.max(24, Math.round(size * 0.74)),
              marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
              borderRadius: "50%",
              border: createGlassBorder(0.08),
              background: createGlassSurface({
                angle: 145,
                strongOpacity: 0.8,
                surfaceOpacity: 0.58,
                accentOpacity: 0.06,
              }),
              color: entry.accent,
              fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: Math.max(14, Math.round(size * 0.28)),
              lineHeight: 1,
              fontWeight: fontWeights.black,
              letterSpacing: "-0.04em",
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
      aria-hidden="true"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: size,
        height: size,
        paddingInline: Math.max(8, Math.round(size * 0.18)),
        borderRadius: Math.round(size * 0.34),
        background: `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.72)} 0%, ${withBrandOpacity("primary", 0.12)} 100%)`,
        color: accent,
        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
        fontSize: Math.max(16, Math.round(size * 0.38)),
        lineHeight: 1,
        fontWeight: fontWeights.black,
        letterSpacing: symbol === "Go" ? "-0.06em" : "-0.04em",
      }}
    >
      <span lang="en">{symbol}</span>
    </span>
  );
}

export function TechStack({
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
  const items = [...techStack, ...techStack, ...techStack];
  const isLightTheme = theme === "light";
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 720;
  const isTablet = viewportWidth < 1100;
  const isDesktopBoard = viewportWidth >= 1280;
  const isTwoColumnBoard = !isPhone && isMobile;
  const isThreeColumnBoard = !isDesktopBoard && !isMobile;

  const sectionPadding = isPhone
    ? "54px 0 64px"
    : isMobile
      ? "66px 0 76px"
      : isTablet
        ? "78px 0 88px"
        : "92px 0 104px";
  const headingPadding = isPhone
    ? "0 16px"
    : isMobile
      ? "0 20px"
      : isTablet
        ? "0 28px"
        : "0 80px";
  const boardPadding = isPhone
    ? "132px 18px 24px"
    : isMobile
      ? "148px 24px 28px"
      : isTablet
        ? "168px 34px 36px"
        : "206px 58px 48px";
  const iconSize = isPhone ? 34 : isMobile ? 40 : 48;
  const marqueeHeadingPadding = isPhone
    ? "0 14px"
    : isMobile
      ? "0 20px"
      : isTablet
        ? "0 32px"
        : "0 80px";
  const marqueeLanePadding = isPhone
    ? 14
    : isMobile
      ? 22
      : isTablet
        ? 42
        : 86;
  const marqueeLaneVerticalPadding = isPhone ? 18 : isMobile ? 22 : isTablet ? 28 : 34;
  const edgeFadeWidth = isPhone ? 72 : isMobile ? 96 : isTablet ? 160 : 260;
  const marqueeIconPadding = isMobile ? 10 : 14;
  const marqueeIconSize = isMobile ? 36 : 44;
  const serviceCardWidth = isPhone ? 260 : isMobile ? 296 : isTablet ? 332 : 378;
  const serviceCardGap = isPhone ? 16 : isMobile ? 18 : 22;
  const serviceVisualHeight = isPhone ? 164 : isMobile ? 178 : 206;
  const serviceSectionGap = isPhone ? 38 : isMobile ? 46 : isTablet ? 58 : 76;
  const serviceCardBackground = isLightTheme
    ? "linear-gradient(180deg, rgb(255 255 255 / .44) 0%, rgb(255 255 255 / .28) 100%)"
    : "linear-gradient(180deg, rgba(16, 16, 26, 0.96) 0%, rgba(8, 8, 14, 0.98) 100%)";
  const serviceCardShadow = isLightTheme
    ? "none"
    : "0 18px 42px rgb(0 0 0 / .34)";
  const serviceCardHoverBackground = isLightTheme
    ? "linear-gradient(180deg, rgb(255 255 255 / .58) 0%, rgb(255 255 255 / .4) 100%)"
    : "linear-gradient(180deg, rgb(22 22 32 / .98) 0%, rgb(10 10 17 / .99) 100%)";
  const serviceCardHoverShadow = isLightTheme
    ? `0 12px 26px ${withThemeOpacity("shadow", 0.08)}, 0 0 0 1px color-mix(in srgb, var(--service-accent) 10%, transparent)`
    : "0 30px 68px rgb(0 0 0 / .48), 0 0 0 1px color-mix(in srgb, var(--service-accent) 12%, transparent)";
  const serviceCardInnerBorder = isLightTheme
    ? "rgb(255 255 255 / .64)"
    : "rgb(255 255 255 / .05)";
  const serviceCardTopHighlight = isLightTheme
    ? "rgb(255 255 255 / .16)"
    : "rgb(255 255 255 / .04)";
  const serviceStageBackground = isLightTheme
    ? "linear-gradient(180deg, rgb(255 255 255 / .18) 0%, rgb(255 255 255 / .06) 100%)"
    : "linear-gradient(180deg, rgb(255 255 255 / .025) 0%, rgb(255 255 255 / .008) 100%)";
  const serviceStageShadow = isLightTheme
    ? "none"
    : "none";
  const serviceStageHoverShadow = isLightTheme
    ? `0 10px 20px color-mix(in srgb, var(--service-accent) 8%, transparent), inset 0 1px 0 rgb(255 255 255 / .5)`
    : "0 22px 40px color-mix(in srgb, var(--service-accent) 14%, transparent), inset 0 1px 0 rgb(255 255 255 / .04)";
  const serviceCardOverlayOpacity = isLightTheme ? "0.34" : "1";
  const serviceTitleColor = isLightTheme ? themeColors.text : "rgb(255 255 255 / .96)";
  const serviceCopyColor = isLightTheme ? themeColors.textSoft : "rgb(255 255 255 / .72)";
  const serviceHoverTitleColor = isLightTheme
    ? themeColors.text
    : "color-mix(in srgb, white 92%, var(--service-accent) 8%)";
  const serviceHoverCopyColor = isLightTheme
    ? themeColors.textMuted
    : "rgb(255 255 255 / .82)";
  const serviceCards = [
    {
      ...serviceCardMeta[0],
      ...messages.servicesSection.cards.platformSetup,
    },
    {
      ...serviceCardMeta[1],
      ...messages.servicesSection.cards.pipelineAutomation,
    },
    {
      ...serviceCardMeta[2],
      ...messages.servicesSection.cards.observability,
    },
    {
      ...serviceCardMeta[3],
      ...messages.servicesSection.cards.recoverySupport,
    },
  ];
  const serviceItems = [...serviceCards, ...serviceCards, ...serviceCards];
  const fallbackPoweredCircuitPaths: PoweredCircuitPath[] = (
    isDesktopBoard
      ? poweredBoardCircuitPaths
      : isPhone
        ? poweredBoardCompactPhoneCircuitPaths
        : isTwoColumnBoard
          ? poweredBoardCompactMobileCircuitPaths
          : poweredBoardCompactTabletCircuitPaths
  ).map((path) => ({ ...path }));
  const fallbackPoweredCircuitNodes = isDesktopBoard
    ? poweredBoardCircuitNodes
    : isPhone
      ? poweredBoardCompactPhoneCircuitNodes
      : isTwoColumnBoard
        ? poweredBoardCompactMobileCircuitNodes
        : poweredBoardCompactTabletCircuitNodes;
  const fallbackPoweredCircuitViewBox = isDesktopBoard
    ? "0 0 1200 560"
    : isPhone
      ? "0 0 1000 1240"
      : isTwoColumnBoard
        ? "0 0 1000 1140"
        : "0 0 1200 760";
  const poweredCircuitPaths = poweredCircuitLayout?.paths ?? fallbackPoweredCircuitPaths;
  const poweredCircuitNodes = poweredCircuitLayout?.nodes ?? fallbackPoweredCircuitNodes.map(
    ([x, y], index) => ({
      x,
      y,
      fill: isDesktopBoard
        ? index < 3
          ? withBrandOpacity("primary", 0.58)
          : withBrandOpacity("secondary", 0.58)
        : index % 2 === 0
          ? withBrandOpacity("primary", 0.56)
          : withBrandOpacity("secondary", 0.54),
      delay: `${index * 0.18}s`,
    }),
  );
  const poweredCircuitViewBox = poweredCircuitLayout?.viewBox ?? fallbackPoweredCircuitViewBox;
  const poweredCircuitOpacity = isPhone ? 0.72 : isTwoColumnBoard ? 0.78 : isThreeColumnBoard ? 0.82 : 0.84;
  const poweredGridTemplateColumns = isDesktopBoard
    ? "repeat(12, minmax(0, 1fr))"
    : isPhone
      ? "1fr"
      : isTwoColumnBoard
        ? "repeat(2, minmax(0, 1fr))"
        : "repeat(3, minmax(0, 1fr))";
  const poweredGridPaddingTop = isDesktopBoard ? 126 : isPhone ? 84 : isTwoColumnBoard ? 96 : 108;
  const poweredBoardMinHeight = isDesktopBoard ? 656 : isThreeColumnBoard ? 720 : 0;
  const poweredCoreTop = isPhone ? 30 : isTwoColumnBoard ? 38 : isThreeColumnBoard ? 46 : 54;
  const poweredCoreMinWidth = isPhone ? 144 : isTwoColumnBoard ? 160 : 188;
  const poweredCorePadding = isPhone ? "11px 16px" : isTwoColumnBoard ? "12px 18px" : "15px 26px";
  const poweredCardMinHeight = isPhone ? 156 : isTwoColumnBoard ? 172 : isThreeColumnBoard ? 188 : 210;
  const poweredCardPadding = isPhone ? "14px 12px 12px" : isTwoColumnBoard ? "15px 14px 13px" : "21px 20px 18px";

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setThemeAssetsReady(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    const boardElement = poweredBoardRef.current;
    const coreElement = poweredCoreRef.current;

    if (!boardElement || !coreElement) {
      return;
    }

    let frameId = 0;

    const measurePoweredCircuit = () => {
      frameId = 0;

      const board = poweredBoardRef.current;
      const core = poweredCoreRef.current;
      const cards = poweredCardRefs.current.filter(
        (card): card is HTMLElement => Boolean(card),
      );

      if (!board || !core || !cards.length) {
        return;
      }

      const boardRect = board.getBoundingClientRect();
      const coreRect = core.getBoundingClientRect();
      const cardRects = cards.map((card, index) => {
        const rect = card.getBoundingClientRect();
        return {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          accent: poweredTechStack[index]?.accent ?? brandColors.primary,
        };
      });

      const nextLayout = buildPoweredCircuitLayout({
        boardRect,
        coreRect,
        cardRects,
        isPhone,
        isMobile,
      });

      setPoweredCircuitLayout(nextLayout);
    };

    const scheduleMeasure = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      frameId = window.requestAnimationFrame(measurePoweredCircuit);
    };

    const resizeObserver = new ResizeObserver(() => {
      scheduleMeasure();
    });

    resizeObserver.observe(boardElement);
    resizeObserver.observe(coreElement);
    poweredCardRefs.current.forEach((card) => {
      if (card) {
        resizeObserver.observe(card);
      }
    });

    scheduleMeasure();
    window.addEventListener("resize", scheduleMeasure);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      window.removeEventListener("resize", scheduleMeasure);
      resizeObserver.disconnect();
    };
  }, [isMobile, isPhone, viewportWidth]);

  return (
    <section
      ref={sectionRef}
      style={{
        padding: sectionPadding,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes home-tech-core-pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgb(var(--brand-primary-rgb) / .12), 0 18px 34px rgb(var(--app-shadow-rgb) / .14);
          }
          50% {
            box-shadow: 0 0 0 14px rgb(var(--brand-primary-rgb) / .04), 0 20px 36px rgb(var(--app-shadow-rgb) / .16);
          }
        }

        @keyframes home-tech-core-float {
          0%, 100% {
            transform: translateX(-50%) translateY(0);
          }
          50% {
            transform: translateX(-50%) translateY(-4px);
          }
        }

        @keyframes home-tech-circuit-flow {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -28;
          }
        }

        @keyframes home-tech-circuit-flicker {
          0%, 100% {
            opacity: .32;
            filter: brightness(.92);
          }
          50% {
            opacity: .94;
            filter: brightness(1.16);
          }
        }

        @keyframes home-tech-circuit-signal-run {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -120;
          }
        }

        @keyframes home-tech-circuit-signal-flicker {
          0%, 100% {
            opacity: .18;
            filter: brightness(.9) saturate(1);
          }
          45% {
            opacity: .96;
            filter: brightness(1.18) saturate(1.12);
          }
          70% {
            opacity: .62;
            filter: brightness(1.08) saturate(1.06);
          }
        }

        @keyframes home-tech-circuit-spark-run {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -120;
          }
        }

        @keyframes home-tech-circuit-spark-flicker {
          0%, 10%, 22%, 52%, 78%, 100% {
            opacity: 0;
            filter: brightness(.94) saturate(1);
          }
          12% {
            opacity: .92;
            filter: brightness(1.34) saturate(1.12);
          }
          18% {
            opacity: .56;
            filter: brightness(1.18) saturate(1.08);
          }
          28% {
            opacity: 1;
            filter: brightness(1.48) saturate(1.18);
          }
          34% {
            opacity: .38;
            filter: brightness(1.1) saturate(1.04);
          }
          58% {
            opacity: .88;
            filter: brightness(1.3) saturate(1.1);
          }
          66% {
            opacity: .28;
            filter: brightness(1.06) saturate(1.02);
          }
          84% {
            opacity: .94;
            filter: brightness(1.4) saturate(1.12);
          }
        }

        @keyframes home-tech-node-pulse {
          0%, 100% {
            opacity: .4;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.28);
          }
        }

        @keyframes home-tech-card-rise {
          0% {
            opacity: 0;
            transform: translate3d(0, 30px, 0) scale(.96);
            filter: blur(10px);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes home-tech-pin-flicker {
          0%, 100% {
            opacity: .42;
          }
          50% {
            opacity: .92;
          }
        }

        @keyframes home-tech-service-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-6px);
          }
        }

        @keyframes home-tech-service-pulse {
          0%, 100% {
            opacity: .56;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.04);
          }
        }

        @keyframes home-tech-service-flicker {
          0%, 100% {
            opacity: .52;
            filter: brightness(.94);
          }
          50% {
            opacity: 1;
            filter: brightness(1.14);
          }
        }

        @keyframes home-tech-service-path-shift {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -36;
          }
        }

        @keyframes home-tech-services-marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }

        .home-tech-services-shell {
          opacity: 0;
          transform: translate3d(0, 24px, 0) scale(.988);
          filter: blur(10px);
          transition:
            opacity .68s cubic-bezier(.22, 1, .36, 1),
            transform .68s cubic-bezier(.22, 1, .36, 1),
            filter .68s cubic-bezier(.22, 1, .36, 1);
        }

        .home-tech-services-shell.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }

        .home-tech-services-marquee {
          position: relative;
          overflow: hidden;
        }

        .home-tech-services-track {
          display: flex;
          align-items: stretch;
          gap: 22px;
          width: max-content;
          animation: home-tech-services-marquee 34s linear infinite;
        }

        .home-tech-services-marquee:hover .home-tech-services-track {
          animation-play-state: paused;
        }

        .home-tech-services-marquee::before,
        .home-tech-services-marquee::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          width: 48px;
          z-index: 2;
          pointer-events: none;
        }

        .home-tech-services-marquee::before {
          left: 0;
          background: linear-gradient(90deg, ${withThemeOpacity("background", 0.96)} 0%, transparent 100%);
        }

        .home-tech-services-marquee::after {
          right: 0;
          background: linear-gradient(270deg, ${withThemeOpacity("background", 0.96)} 0%, transparent 100%);
        }

        .home-tech-service-card {
          position: relative;
          flex: 0 0 auto;
          scroll-snap-align: start;
          scroll-snap-stop: always;
          overflow: hidden;
          isolation: isolate;
          opacity: 0;
          transform: translate3d(0, 24px, 0) scale(.975);
          transition:
            opacity .58s cubic-bezier(.22, 1, .36, 1),
            transform .58s cubic-bezier(.22, 1, .36, 1),
            border-color .3s ease,
            box-shadow .3s ease,
            background .34s ease;
        }

        .home-tech-services-shell.is-visible .home-tech-service-card {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }

        .home-tech-services-shell.is-visible .home-tech-service-card:nth-child(1) {
          transition-delay: .08s;
        }

        .home-tech-services-shell.is-visible .home-tech-service-card:nth-child(2) {
          transition-delay: .14s;
        }

        .home-tech-services-shell.is-visible .home-tech-service-card:nth-child(3) {
          transition-delay: .2s;
        }

        .home-tech-services-shell.is-visible .home-tech-service-card:nth-child(4) {
          transition-delay: .26s;
        }

        .home-tech-service-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background:
            radial-gradient(circle at 84% 0%, color-mix(in srgb, var(--service-accent) 22%, transparent) 0%, transparent 42%),
            radial-gradient(circle at 12% 100%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 34%),
            linear-gradient(180deg, var(--service-card-top-highlight) 0%, transparent 24%, transparent 100%);
          opacity: var(--service-card-overlay-opacity);
          pointer-events: none;
          z-index: 0;
          transition:
            transform .44s cubic-bezier(.22, 1, .36, 1),
            opacity .32s ease,
            filter .32s ease;
        }

        .home-tech-service-card::after {
          content: "";
          position: absolute;
          inset: 1px;
          border-radius: calc(var(--radius-2xl) - 1px);
          border: 1px solid var(--service-card-inner-border);
          pointer-events: none;
          z-index: 0;
          opacity: .84;
          transition:
            inset .34s cubic-bezier(.22, 1, .36, 1),
            border-color .28s ease,
            opacity .28s ease;
        }

        .home-tech-service-card > * {
          position: relative;
          z-index: 1;
        }

        .home-tech-service-card-meta,
        .home-tech-service-card-dot,
        .home-tech-service-card-line,
        .home-tech-service-body {
          transition:
            transform .34s cubic-bezier(.22, 1, .36, 1),
            opacity .28s ease,
            box-shadow .28s ease,
            background .28s ease,
            color .28s ease;
        }

        .home-tech-service-visual-float {
          animation: home-tech-service-float 4.8s ease-in-out infinite;
        }

        .home-tech-service-visual-pulse,
        .home-tech-service-visual-node {
          animation: home-tech-service-pulse 3.4s ease-in-out infinite;
          transform-origin: center;
        }

        .home-tech-service-visual-flicker {
          animation: home-tech-service-flicker 3.8s ease-in-out infinite;
        }

        .home-tech-service-visual-path {
          stroke-dasharray: 10 14;
          animation:
            home-tech-service-path-shift 5.2s linear infinite,
            home-tech-service-flicker 3.8s ease-in-out infinite;
        }

        @media (hover: hover) and (pointer: fine) {
          .home-tech-service-card:hover {
            transform: translateY(-10px) scale(1.012);
            border-color: color-mix(in srgb, var(--service-accent) 36%, transparent) !important;
            background: var(--service-card-hover-background) !important;
            box-shadow: var(--service-card-hover-shadow);
          }

          .home-tech-service-card:hover::before {
            transform: scale(1.04);
            opacity: .98;
            filter: saturate(1.08) brightness(1.08);
          }

          .home-tech-service-card:hover::after {
            inset: 8px;
            border-color: color-mix(in srgb, var(--service-accent) 18%, rgb(255 255 255 / .08));
            opacity: 1;
          }

          .home-tech-service-card:hover .home-tech-service-card-meta {
            transform: translateX(2px);
          }

          .home-tech-service-card:hover .home-tech-service-card-dot {
            transform: scale(1.12);
            box-shadow:
              0 0 0 9px color-mix(in srgb, var(--service-accent) 12%, transparent),
              0 0 24px color-mix(in srgb, var(--service-accent) 28%, transparent);
          }

          .home-tech-service-card:hover .home-tech-service-card-line {
            transform: scaleX(1.14);
            transform-origin: left center;
            opacity: 1;
          }

          .home-tech-service-card:hover .home-tech-service-visual-stage {
            transform: translateY(-6px) scale(1.022);
            border-color: color-mix(in srgb, var(--service-accent) 26%, transparent);
            box-shadow: var(--service-stage-hover-shadow);
            filter: saturate(1.08) brightness(1.04);
          }

          .home-tech-service-card:hover .home-tech-service-title {
            color: var(--service-hover-title-color);
            letter-spacing: -0.05em;
          }

          .home-tech-service-card:hover .home-tech-service-copy {
            color: var(--service-hover-copy-color);
          }

          .home-tech-service-card:hover .home-tech-service-body {
            transform: translateY(-2px);
          }
        }

        .home-tech-powered-board {
          opacity: 0;
          transform: translate3d(0, 28px, 0) scale(.985);
          filter: blur(12px);
          transition:
            opacity .76s cubic-bezier(.22, 1, .36, 1),
            transform .76s cubic-bezier(.22, 1, .36, 1),
            filter .76s cubic-bezier(.22, 1, .36, 1);
        }

        .home-tech-powered-board.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }

        .home-tech-powered-board::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background:
            radial-gradient(circle at 12% 18%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 24%),
            radial-gradient(circle at 86% 78%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 24%),
            linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 24%, transparent 100%),
            linear-gradient(90deg, rgb(255 255 255 / .016) 1px, transparent 1px),
            linear-gradient(180deg, rgb(255 255 255 / .012) 1px, transparent 1px);
          background-size: auto, auto, auto, 88px 88px, 88px 88px;
          pointer-events: none;
          z-index: 0;
        }

        .home-tech-powered-board::after {
          content: "";
          position: absolute;
          inset: 14px;
          border-radius: calc(var(--radius-2xl) - 10px);
          border: 1px solid rgb(var(--app-text-rgb) / .05);
          pointer-events: none;
          z-index: 0;
        }

        .home-tech-powered-core {
          animation:
            home-tech-core-pulse 3.6s ease-in-out infinite,
            home-tech-core-float 4.8s ease-in-out infinite;
        }

        .home-tech-powered-core-pin-row,
        .home-tech-powered-core-pin-column {
          position: absolute;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          pointer-events: none;
        }

        .home-tech-powered-core-pin-row.is-top {
          top: -12px;
          left: 50%;
          transform: translateX(-50%);
        }

        .home-tech-powered-core-pin-row.is-bottom {
          bottom: -12px;
          left: 50%;
          transform: translateX(-50%);
        }

        .home-tech-powered-core-pin-column {
          flex-direction: column;
          gap: 7px;
        }

        .home-tech-powered-core-pin-column.is-left {
          left: -12px;
          top: 50%;
          transform: translateY(-50%);
        }

        .home-tech-powered-core-pin-column.is-right {
          right: -12px;
          top: 50%;
          transform: translateY(-50%);
        }

        .home-tech-powered-core-pin {
          width: 8px;
          height: 18px;
          border-radius: 999px;
          border: 1px solid rgb(255 255 255 / .08);
          background: linear-gradient(180deg, rgb(255 255 255 / .7) 0%, rgb(255 255 255 / .18) 100%);
          box-shadow: 0 0 10px rgb(var(--brand-primary-rgb) / .12);
          animation: home-tech-pin-flicker 2.8s ease-in-out infinite;
        }

        .home-tech-powered-core-pin-column .home-tech-powered-core-pin {
          width: 18px;
          height: 8px;
        }

        .home-tech-powered-core-connector {
          position: absolute;
          left: 50%;
          top: calc(100% - 2px);
          width: 22px;
          height: 118px;
          transform: translateX(-50%);
          pointer-events: none;
          z-index: -1;
        }

        .home-tech-powered-core-connector::before {
          content: "";
          position: absolute;
          left: 50%;
          top: 0;
          width: 2px;
          height: 94px;
          transform: translateX(-50%);
          background: linear-gradient(
            180deg,
            rgb(var(--brand-primary-rgb) / .68) 0%,
            rgb(var(--brand-secondary-rgb) / .52) 48%,
            rgb(255 255 255 / .08) 100%
          );
          box-shadow: 0 0 12px rgb(var(--brand-primary-rgb) / .24);
        }

        .home-tech-powered-core-connector::after {
          content: "";
          position: absolute;
          left: 50%;
          top: 84px;
          width: 16px;
          height: 16px;
          transform: translateX(-50%);
          border-radius: 999px;
          background: linear-gradient(
            180deg,
            rgb(var(--brand-primary-rgb) / .82) 0%,
            rgb(var(--brand-secondary-rgb) / .7) 100%
          );
          box-shadow:
            0 0 0 4px rgb(var(--brand-primary-rgb) / .08),
            0 0 16px rgb(var(--brand-primary-rgb) / .24);
        }

        .home-tech-powered-circuit path.is-active {
          animation:
            home-tech-circuit-flow 2.8s linear infinite,
            home-tech-circuit-flicker 2.1s ease-in-out infinite;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .home-tech-powered-circuit path.is-signal {
          animation:
            home-tech-circuit-signal-run 3.4s linear infinite,
            home-tech-circuit-signal-flicker 2.2s ease-in-out infinite;
          stroke-linecap: round;
          stroke-linejoin: round;
          mix-blend-mode: screen;
        }

        .home-tech-powered-circuit path.is-spark {
          animation:
            home-tech-circuit-spark-run 2.16s linear infinite,
            home-tech-circuit-spark-flicker 1.2s steps(1, end) infinite;
          stroke-linecap: round;
          stroke-linejoin: round;
          mix-blend-mode: screen;
        }

        .home-tech-powered-circuit-node {
          animation: home-tech-node-pulse 2.6s ease-in-out infinite;
          transform-origin: center;
        }

        .home-tech-powered-card-wrap {
          opacity: 0;
        }

        .home-tech-powered-board.is-visible .home-tech-powered-card-wrap {
          animation: home-tech-card-rise .72s cubic-bezier(.22, 1, .36, 1) forwards;
        }

        .home-tech-powered-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          transition:
            transform .36s cubic-bezier(.22, 1, .36, 1),
            border-color .28s ease,
            background .28s ease,
            box-shadow .28s ease;
        }

        .home-tech-powered-card::before {
          content: "";
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 84% 16%, var(--tech-accent-soft, rgb(var(--brand-primary-rgb) / .12)) 0%, transparent 28%),
            linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 28%, transparent 100%);
          pointer-events: none;
          z-index: 0;
        }

        .home-tech-powered-card::after {
          content: "";
          position: absolute;
          inset: -26% -18%;
          background: linear-gradient(112deg, transparent 30%, rgb(255 255 255 / .1) 48%, transparent 64%);
          opacity: .22;
          transform: translate3d(-112%, 0, 0) rotate(10deg);
          pointer-events: none;
          z-index: 0;
          mix-blend-mode: screen;
          transition:
            transform .74s cubic-bezier(.22, 1, .36, 1),
            opacity .28s ease;
        }

        .home-tech-powered-card > * {
          position: relative;
          z-index: 1;
        }

        .home-tech-powered-icon-shell,
        .home-tech-powered-card-accent,
        .home-tech-powered-arrow {
          transition:
            transform .34s cubic-bezier(.22, 1, .36, 1),
            border-color .28s ease,
            background .28s ease,
            box-shadow .28s ease,
            opacity .28s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .home-tech-powered-card:hover {
            transform: translateY(-8px);
            border-color: var(--tech-accent-border, rgb(var(--brand-primary-rgb) / .28)) !important;
            box-shadow: 0 22px 42px rgb(var(--app-shadow-rgb) / .14);
            background: linear-gradient(180deg, rgb(var(--app-surface-strong-rgb) / .98) 0%, rgb(var(--app-surface-rgb) / .96) 100%) !important;
          }

          .home-tech-powered-card:hover::after {
            opacity: .56;
            transform: translate3d(92%, 0, 0) rotate(10deg);
          }

          .home-tech-powered-card:hover .home-tech-powered-icon-shell {
            transform: translateY(-2px) scale(1.04);
            border-color: var(--tech-accent-border, rgb(var(--brand-primary-rgb) / .24));
            box-shadow: 0 16px 28px rgb(var(--app-shadow-rgb) / .14);
          }

          .home-tech-powered-card:hover .home-tech-powered-card-accent {
            transform: scaleX(1.04);
            box-shadow: 0 0 18px var(--tech-accent-shadow, rgb(var(--brand-primary-rgb) / .3));
          }

          .home-tech-powered-card:hover .home-tech-powered-arrow {
            transform: translate3d(2px, -2px, 0);
            color: var(--tech-accent-color, var(--primary)) !important;
            opacity: .96;
          }

          .home-tech-powered-card:hover .home-tech-powered-card-title {
            letter-spacing: -0.05em;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .home-tech-services-shell,
          .home-tech-services-track,
          .home-tech-service-card,
          .home-tech-service-visual-float,
          .home-tech-service-visual-pulse,
          .home-tech-service-visual-node,
          .home-tech-service-visual-flicker,
          .home-tech-service-visual-path,
          .home-tech-powered-board,
          .home-tech-powered-card-wrap,
          .home-tech-powered-card,
          .home-tech-powered-card::after,
          .home-tech-powered-icon-shell,
          .home-tech-powered-card-accent,
          .home-tech-powered-arrow,
          .home-tech-powered-core,
          .home-tech-powered-core-connector,
          .home-tech-powered-core-pin,
          .home-tech-powered-circuit path.is-active,
          .home-tech-powered-circuit path.is-signal,
          .home-tech-powered-circuit path.is-spark {
            animation: none !important;
            transition: none !important;
            transform: none !important;
            filter: none !important;
          }
        }

        @media (pointer: coarse), (max-width: 1024px) {
          .home-tech-service-visual-float,
          .home-tech-service-visual-pulse,
          .home-tech-service-visual-node,
          .home-tech-service-visual-flicker,
          .home-tech-service-visual-path {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 52,
          left: "-4%",
          width: isPhone ? 160 : isMobile ? 210 : 280,
          height: isPhone ? 160 : isMobile ? 210 : 280,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 72%)`,
          filter: "blur(14px)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: "-4%",
          bottom: 20,
          width: isPhone ? 180 : isMobile ? 220 : 320,
          height: isPhone ? 180 : isMobile ? 220 : 320,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.09)} 0%, transparent 72%)`,
          filter: "blur(16px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          maxWidth: isDesktopBoard ? 1460 : isTablet ? 1200 : 960,
          margin: "0 auto",
          paddingInline: isPhone ? 18 : isMobile ? 24 : isTablet ? 32 : 52,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            padding: marqueeHeadingPadding,
            marginBottom: isPhone ? 24 : isMobile ? 28 : 34,
            textAlign: "center",
          }}
        >
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
            <p
              style={{
                color: brandColors.primary,
                ...typography.eyebrow,
                marginBottom: 8,
              }}
            >
              <LocalizedText text={messages.techStack.eyebrow} />
            </p>
            <h2
              style={{
                color: themeColors.text,
                ...typography.title,
                margin: 0,
              }}
            >
              <LocalizedText text={messages.techStack.title} />
            </h2>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            marginLeft: "calc(50% - 50vw)",
            marginRight: "calc(50% - 50vw)",
            width: "100vw",
            overflow: "hidden",
            padding: `${marqueeLaneVerticalPadding}px 0`,
            borderTop: `1px solid ${withThemeOpacity("text", 0.05)}`,
            borderBottom: `1px solid ${withThemeOpacity("text", 0.05)}`,
            background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.2)} 0%, ${withThemeOpacity("surface", 0.44)} 14%, ${withThemeOpacity("background", 0.82)} 50%, ${withThemeOpacity("surface", 0.44)} 86%, ${withThemeOpacity("surfaceStrong", 0.2)} 100%)`,
            boxShadow: `inset 0 46px 110px ${withThemeOpacity("background", 0.72)}, inset 0 -46px 110px ${withThemeOpacity("background", 0.72)}`,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.07)} 0%, transparent 18%, transparent 82%, ${withBrandOpacity("secondary", 0.07)} 100%), linear-gradient(180deg, ${withThemeOpacity("text", 0.015)} 1px, transparent 1px), linear-gradient(90deg, ${withThemeOpacity("text", 0.015)} 1px, transparent 1px)`,
              backgroundSize: "auto, 100% 42px, 92px 100%",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: edgeFadeWidth,
              zIndex: 2,
              background: `linear-gradient(90deg, ${withThemeOpacity("background", 0.98)} 0%, ${withThemeOpacity("background", 0.86)} 36%, ${withThemeOpacity("background", 0.42)} 68%, transparent 100%)`,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: edgeFadeWidth,
              zIndex: 2,
              background: `linear-gradient(270deg, ${withThemeOpacity("background", 0.98)} 0%, ${withThemeOpacity("background", 0.86)} 36%, ${withThemeOpacity("background", 0.42)} 68%, transparent 100%)`,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "relative",
              zIndex: 1,
              paddingInline: marqueeLanePadding,
            }}
          >
            <div className="marquee-track">
              {items.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <div
                    className="tech-icon"
                    style={{
                      padding: marqueeIconPadding,
                      borderRadius: "var(--radius-md)",
                      background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.42)} 0%, ${withThemeOpacity("surface", 0.26)} 100%)`,
                      border: `1px solid ${themeColors.border}`,
                      transition:
                        "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
                    }}
                    onMouseEnter={(event) => {
                      event.currentTarget.style.transform =
                        "translateY(-8px) scale(1.1)";
                      event.currentTarget.style.boxShadow =
                        `0 8px 18px ${withBrandOpacity("primary", 0.16)}`;
                      event.currentTarget.style.borderColor =
                        withBrandOpacity("primary", 0.5);
                    }}
                    onMouseLeave={(event) => {
                      event.currentTarget.style.transform =
                        "translateY(0) scale(1)";
                      event.currentTarget.style.boxShadow = "none";
                      event.currentTarget.style.borderColor = themeColors.border;
                    }}
                  >
                    <Image
                      src={
                        !themeAssetsReady
                          ? getPublicAssetUrl(item.src)
                          : theme === "light"
                            ? getPublicAssetUrl(item.lightSrc ?? item.src)
                            : getPublicAssetUrl(item.darkSrc ?? item.src)
                      }
                      alt={`${item.name} logo`}
                      width={marqueeIconSize}
                      height={marqueeIconSize}
                      sizes={`${marqueeIconSize}px`}
                      style={{
                        width: marqueeIconSize,
                        height: marqueeIconSize,
                        objectFit: "contain",
                      }}
                    />
                  </div>
                  <span
                    style={{
                      ...typography.caption,
                      fontSize: isMobile ? 11 : 12,
                      color: themeColors.textSoft,
                    }}
                  >
                    <LocalizedText text={item.name} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: headingPadding,
            marginTop: isPhone ? 64 : isMobile ? 72 : isTablet ? 86 : 98,
            marginBottom: isPhone ? 22 : isMobile ? 28 : 34,
            textAlign: "center",
          }}
        >
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
            <p
              style={{
                color: brandColors.primary,
                ...typography.eyebrow,
                marginBottom: 10,
              }}
            >
              <LocalizedText text={messages.poweredStack.eyebrow} />
            </p>
            <h2
              style={{
                color: themeColors.text,
                ...typography.title,
                margin: 0,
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
            borderRadius: isPhone ? "28px" : isMobile ? "32px" : "var(--radius-2xl)",
            border: createGlassBorder(0.12),
            background: createGlassSurface({
              angle: 156,
              strongOpacity: 0.96,
              surfaceOpacity: 0.88,
              accentOpacity: 0.08,
            }),
            boxShadow: `0 28px 74px ${withThemeOpacity("shadow", 0.14)}`,
            overflow: "hidden",
            minHeight: poweredBoardMinHeight,
          }}
        >
          <svg
            className="home-tech-powered-circuit"
            viewBox={poweredCircuitViewBox}
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              opacity: poweredCircuitOpacity,
              zIndex: 0,
            }}
          >
            <defs>
              <filter id="home-tech-circuit-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feColorMatrix
                  in="blur"
                  type="matrix"
                  values="1 0 0 0 0
                          0 1 0 0 0
                          0 0 1 0 0
                          0 0 0 1 0"
                />
              </filter>
            </defs>
            {poweredCircuitPaths.map((path) => (
              <path
                key={`base-${path.d}`}
                d={path.d}
                fill="none"
                stroke={path.baseStroke}
                strokeWidth={path.baseWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {poweredCircuitPaths.map((path) => (
              <path
                key={`active-${path.d}`}
                className="is-active"
                d={path.d}
                fill="none"
                stroke={getPoweredCircuitStroke(path)}
                strokeWidth={path.activeWidth}
                strokeDasharray="10 14"
                filter="url(#home-tech-circuit-glow)"
                style={{
                  animationDelay: path.delay,
                }}
              />
            ))}
            {poweredCircuitPaths.map((path) => (
              <path
                key={`signal-${path.d}`}
                className="is-signal"
                d={path.d}
                pathLength={120}
                fill="none"
                stroke={getPoweredCircuitSignalStroke(path)}
                strokeWidth={path.activeWidth + 1.4}
                strokeDasharray="12 108"
                filter="url(#home-tech-circuit-glow)"
                style={{
                  animationDelay: path.delay,
                }}
              />
            ))}
            {poweredCircuitPaths.map((path) => (
              <path
                key={`spark-${path.d}`}
                className="is-spark"
                d={path.d}
                pathLength={120}
                fill="none"
                stroke={getPoweredCircuitSparkStroke(path)}
                strokeWidth={path.activeWidth + 0.9}
                strokeDasharray="4 116"
                filter="url(#home-tech-circuit-glow)"
                style={{
                  animationDelay: path.delay,
                }}
              />
            ))}
            {poweredCircuitNodes.map((node, index) => (
              <circle
                key={`${node.x}-${node.y}-${index}`}
                className="home-tech-powered-circuit-node"
                cx={node.x}
                cy={node.y}
                r="4"
                fill={node.fill}
                style={{ animationDelay: node.delay }}
              />
            ))}
          </svg>

          <div
            className="home-tech-powered-core"
            ref={poweredCoreRef}
            style={{
              position: "absolute",
              left: "50%",
              top: poweredCoreTop,
              minWidth: poweredCoreMinWidth,
              padding: poweredCorePadding,
              borderRadius: "var(--radius-xl)",
              border: createGlassBorder(0.18),
              background: createGlassSurface({
                angle: 156,
                strongOpacity: 0.96,
                surfaceOpacity: 0.86,
                accentOpacity: 0.08,
              }),
              boxShadow: createGlassShadow(0.14),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              zIndex: 1,
            }}
          >
            <div className="home-tech-powered-core-pin-row is-top" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <span
                  key={`core-pin-top-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${index * 0.18}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-pin-row is-bottom" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <span
                  key={`core-pin-bottom-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${0.6 + index * 0.16}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-pin-column is-left" aria-hidden="true">
              {Array.from({ length: 3 }).map((_, index) => (
                <span
                  key={`core-pin-left-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${0.3 + index * 0.14}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-pin-column is-right" aria-hidden="true">
              {Array.from({ length: 3 }).map((_, index) => (
                <span
                  key={`core-pin-right-${index}`}
                  className="home-tech-powered-core-pin"
                  style={{ animationDelay: `${0.9 + index * 0.14}s` }}
                />
              ))}
            </div>
            <div className="home-tech-powered-core-connector" aria-hidden="true" />
            <span
              aria-hidden="true"
              style={{
                width: isPhone ? 10 : 12,
                height: isPhone ? 10 : 12,
                borderRadius: "50%",
                background: brandColors.primary,
                boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.1)}`,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                color: themeColors.text,
                ...typography.bodyStrong,
                fontSize: isPhone ? 16 : isMobile ? 17 : 22,
                letterSpacing: "-0.03em",
              }}
            >
              <LocalizedText text={messages.poweredStack.eyebrow} />
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: poweredGridTemplateColumns,
              gap: isPhone ? 12 : isMobile ? 14 : isTablet ? 16 : 18,
              paddingTop: poweredGridPaddingTop,
            }}
          >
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
                  justifySelf:
                    isThreeColumnBoard && index === poweredTechStack.length - 1
                      ? "stretch"
                      : isTwoColumnBoard && index === poweredTechStack.length - 1
                        ? "center"
                        : undefined,
                  width:
                    isTwoColumnBoard && index === poweredTechStack.length - 1
                      ? "min(100%, 360px)"
                      : undefined,
                  animationDelay: `${0.16 + index * 0.08}s`,
                }}
              >
                <article
                  className="home-tech-powered-card"
                  ref={(node) => {
                    poweredCardRefs.current[index] = node;
                  }}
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
                    display: "grid",
                    alignContent: "space-between",
                    gap: isPhone ? 14 : 18,
                  }}
                >
                  <div
                    className="home-tech-powered-card-accent"
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: 3,
                      background: `linear-gradient(90deg, ${item.accent} 0%, ${withBrandOpacity("secondary", 0.72)} 100%)`,
                      opacity: 0.96,
                    }}
                  />

                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div
                      className="home-tech-powered-icon-shell"
                      style={{
                        width: isPhone ? 58 : isMobile ? 66 : 74,
                        height: isPhone ? 58 : isMobile ? 66 : 74,
                        borderRadius: isPhone ? 18 : 22,
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.78)} 0%, ${withThemeOpacity("surface", 0.54)} 100%)`,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: `0 12px 22px ${withThemeOpacity("shadow", 0.1)}`,
                      }}
                    >
                    <TechStackMark
                      name={item.name}
                      src={item.src}
                      srcGroup={item.srcGroup}
                      symbol={item.symbol}
                      symbolGroup={item.symbolGroup}
                      accent={item.accent}
                        size={iconSize}
                      />
                    </div>

                    <span
                      className="home-tech-powered-arrow"
                      aria-hidden="true"
                      style={{
                        color: withThemeOpacity("text", 0.36),
                        ...typography.bodyStrong,
                        fontSize: isPhone ? 18 : 20,
                        lineHeight: 1,
                        opacity: 0.82,
                      }}
                    >
                      <span lang="en">↗</span>
                    </span>
                  </div>

                  <div style={{ display: "grid", gap: isPhone ? 8 : 10 }}>
                    <h3
                      className="home-tech-powered-card-title"
                      style={{
                        margin: 0,
                        color: themeColors.text,
                        ...typography.cardTitle,
                        transition: "letter-spacing .28s ease",
                      }}
                    >
                      <LocalizedText text={item.name} />
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        color: themeColors.textMuted,
                        ...typography.caption,
                        maxWidth: isDesktopBoard ? 360 : "100%",
                        textWrap: "pretty",
                      }}
                    >
                      <LocalizedText text={item.description} />
                    </p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`home-tech-services-shell${inView ? " is-visible" : ""}`}
          style={{
            marginTop: serviceSectionGap,
            position: "relative",
          }}
        >
          <div
            ref={servicesAnchorRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              top: isPhone ? 0 : isMobile ? 0 : 288,
              right: isPhone ? 0 : isMobile ? 0 : 48,
              width: 220,
              height: 220,
              pointerEvents: "none",
              opacity: 0,
            }}
          />
          <div
            style={{
              padding: headingPadding,
              marginBottom: isPhone ? 22 : isMobile ? 26 : 30,
              display: "grid",
              gap: 12,
              maxWidth: isPhone ? "100%" : 760,
              marginInline: "auto",
              textAlign: "center",
              justifyItems: "center",
            }}
          >
            <p
              style={{
                margin: 0,
                color: brandColors.primary,
                ...typography.eyebrow,
              }}
            >
              <LocalizedText text={messages.servicesSection.eyebrow} />
            </p>
            <h3
              style={{
                margin: 0,
                color: themeColors.text,
                ...typography.cardTitle,
                fontSize: isPhone ? 26 : isMobile ? 30 : 38,
                lineHeight: isPhone ? 1.18 : 1.12,
                letterSpacing: "-0.04em",
                textWrap: "balance",
              }}
            >
              <LocalizedText text={messages.servicesSection.title} />
            </h3>
          </div>

          <div
            className="home-tech-services-marquee"
            style={{
              padding: "8px 0",
            }}
          >
            <div
              className="home-tech-services-track"
              style={{
                gap: serviceCardGap,
                paddingInline: isPhone ? 6 : 10,
              }}
            >
              {serviceItems.map((card, index) => (
              <article
                key={`${card.key}-${index}`}
                className="home-tech-service-card"
                aria-hidden={index >= serviceCards.length ? true : undefined}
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
                  width: serviceCardWidth,
                  minWidth: serviceCardWidth,
                  borderRadius: "var(--radius-2xl)",
                  border: `1px solid ${mixWithTransparent(card.accent, isLightTheme ? 0.14 : 0.18)}`,
                  background: serviceCardBackground,
                  boxShadow: serviceCardShadow,
                  backdropFilter: isLightTheme ? "blur(10px) saturate(1.02)" : undefined,
                  WebkitBackdropFilter: isLightTheme ? "blur(10px) saturate(1.02)" : undefined,
                  padding: isPhone ? "18px 18px 20px" : isMobile ? "20px 20px 22px" : "24px 24px 26px",
                }}
              >
                <div
                  className="home-tech-service-card-meta"
                  aria-hidden="true"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: isPhone ? 14 : 16,
                  }}
                >
                  <span
                    className="home-tech-service-card-dot"
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: "var(--service-accent)",
                      boxShadow:
                        "0 0 0 7px color-mix(in srgb, var(--service-accent) 10%, transparent), 0 0 18px color-mix(in srgb, var(--service-accent) 18%, transparent)",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    className="home-tech-service-card-line"
                    style={{
                      width: isPhone ? 52 : 72,
                      height: 2,
                      borderRadius: 999,
                      background:
                        "linear-gradient(90deg, color-mix(in srgb, var(--service-accent) 72%, white 6%) 0%, color-mix(in srgb, var(--service-accent) 12%, transparent) 100%)",
                      opacity: 0.82,
                    }}
                  />
                </div>

                <div
                  className="home-tech-service-visual-stage"
                  style={{
                    height: serviceVisualHeight,
                    marginBottom: isPhone ? 18 : 22,
                    borderRadius: isPhone ? 22 : 26,
                    border: `1px solid ${mixWithTransparent(card.accent, isLightTheme ? 0.16 : 0.12)}`,
                    background: serviceStageBackground,
                    overflow: "hidden",
                    boxShadow: serviceStageShadow,
                    transition:
                      "transform .34s cubic-bezier(.22, 1, .36, 1), border-color .28s ease, box-shadow .28s ease, filter .28s ease",
                  }}
                >
                  <TechServiceVisual
                    accent={card.accent}
                    isPhone={isPhone}
                    isMobile={isMobile}
                    variant={card.variant}
                  />
                </div>

                <div
                  className="home-tech-service-body"
                  style={{ display: "grid", gap: isPhone ? 10 : 12 }}
                >
                  <h3
                    className="home-tech-service-title"
                    style={{
                      margin: 0,
                      color: serviceTitleColor,
                      ...typography.cardTitle,
                      fontSize: isPhone ? 24 : isMobile ? 28 : 32,
                      lineHeight: isPhone ? 1.18 : 1.14,
                      letterSpacing: "-0.045em",
                      textWrap: "balance",
                      transition: "color .28s ease, letter-spacing .28s ease",
                    }}
                  >
                    <LocalizedText text={card.title} />
                  </h3>
                  <p
                    className="home-tech-service-copy"
                    style={{
                      margin: 0,
                      color: serviceCopyColor,
                      ...typography.body,
                      fontSize: isPhone ? 15 : undefined,
                      textWrap: "pretty",
                      transition: "color .28s ease",
                    }}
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
    </section>
  );
}
