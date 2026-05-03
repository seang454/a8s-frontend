"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
        <div
          className="absolute"
          aria-hidden="true"
          style={{
            inset: "12% 14% 18%",
            background: `radial-gradient(circle at 50% 26%, ${mixWithTransparent(accent, 0.22)} 0%, transparent 54%)`,
            filter: "blur(10px)",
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
          <span
            className="absolute inset-0 grid"
            aria-hidden="true"
            style={{
              placeItems: "center",
            }}
          >
            <span
              className="relative block"
              style={{
                width: isPhone ? 36 : 42,
                height: isPhone ? 36 : 42,
              }}
            >
              {[
                ["50%", "18%"],
                ["20%", "64%"],
                ["80%", "64%"],
              ].map(([left, top], index) => (
                <span
                  className="absolute rounded-full"
                  key={`stack-node-${index}`}
                  style={{
                    left,
                    top,
                    width: isPhone ? 7 : 8,
                    height: isPhone ? 7 : 8,
                    transform: "translate(-50%, -50%)",
                    background: "rgb(255 255 255 / .94)",
                    boxShadow: "0 0 10px rgb(255 255 255 / .3)",
                  }}
                />
              ))}
              {[
                {
                  left: "50%",
                  top: "30%",
                  width: 2,
                  height: isPhone ? 16 : 18,
                  rotate: 0,
                },
                {
                  left: "34%",
                  top: "54%",
                  width: isPhone ? 18 : 20,
                  height: 2,
                  rotate: -27,
                },
                {
                  left: "66%",
                  top: "54%",
                  width: isPhone ? 18 : 20,
                  height: 2,
                  rotate: 27,
                },
              ].map((line, index) => (
                <span
                  className="absolute rounded-full"
                  key={`stack-line-${index}`}
                  style={{
                    left: line.left,
                    top: line.top,
                    width: line.width,
                    height: line.height,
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
          }}
        />
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 320 170"
          aria-hidden="true"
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
            <g
              key={`flow-node-${index}`}
              className="home-tech-service-visual-node"
            >
              <circle
                cx={node.cx}
                cy={node.cy}
                r="9"
                fill={mixWithTransparent(accent, 0.34)}
              />
              <circle
                cx={node.cx}
                cy={node.cy}
                r="3.6"
                fill="rgb(255 255 255 / .92)"
              />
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
            left: "7%",
            top: "14%",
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
              <span
                className="w-1.5 h-1.5 rounded-full"
                key={dot}
                style={{
                  background: dot,
                }}
              />
            ))}
          </div>
          <svg
            className="absolute w-[calc(100%_-_32px)] h-[calc(100%_-_48px)]"
            viewBox="0 0 180 110"
            aria-hidden="true"
            style={{
              inset: isPhone ? "28px 12px 12px" : "32px 16px 16px",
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
              <g
                key={`observe-node-${index}`}
                className="home-tech-service-visual-node"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r="7.5"
                  fill={mixWithTransparent(accent, 0.28)}
                />
                <circle cx={cx} cy={cy} r="3.2" fill="rgb(255 255 255 / .94)" />
              </g>
            ))}
          </svg>
        </div>
        <div
          className="home-tech-service-visual-pulse absolute rounded-full grid"
          style={{
            right: "8%",
            top: "18%",
            width: orbSize,
            height: orbSize,
            background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.32)} 0%, transparent 68%)`,
            placeItems: "center",
          }}
        >
          <span
            className="absolute w-full h-full rounded-full"
            style={{
              border: `1px solid ${mixWithTransparent(accent, 0.22)}`,
            }}
          />
          <span
            className="absolute w-[72%] h-[72%] rounded-full"
            style={{
              border: `1px solid ${mixWithTransparent(accent, 0.3)}`,
            }}
          />
          <span
            className="rounded-full"
            style={{
              width: isPhone ? 10 : 12,
              height: isPhone ? 10 : 12,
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
          left: "7%",
          top: "16%",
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
          right: "8%",
          top: "8%",
          width: isPhone ? 122 : 142,
          height: isPhone ? 122 : 142,
          background: `radial-gradient(circle at 50% 50%, ${mixWithTransparent(accent, 0.12)} 0%, transparent 72%)`,
          placeItems: "center",
        }}
      >
        <span
          className="absolute w-full h-full rounded-full"
          style={{
            border: `1px solid ${mixWithTransparent(accent, 0.16)}`,
          }}
        />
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
            width: isPhone ? 50 : 58,
            height: isPhone ? 60 : 68,
            clipPath:
              "polygon(50% 0%, 86% 17%, 86% 54%, 50% 100%, 14% 54%, 14% 17%)",
            background: `linear-gradient(180deg, ${mixWithTransparent(accent, 0.92)} 0%, ${mixWithTransparent(accent, 0.34)} 100%)`,
            boxShadow: `0 0 18px ${mixWithTransparent(accent, 0.28)}`,
          }}
        >
          <span
            className="absolute rounded-full"
            style={{
              left: "50%",
              top: "50%",
              width: isPhone ? 14 : 16,
              height: isPhone ? 18 : 20,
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
        className="object-contain"
        src={getPublicAssetUrl(src)}
        alt={`${name} logo`}
        width={size}
        height={size}
        sizes={`${size}px`}
        style={{
          width: size,
          height: size,
        }}
      />
    );
  }

  if (srcGroup?.length) {
    return (
      <span
        className="relative inline-flex items-center justify-center"
        aria-hidden="true"
        style={{
          minWidth: size + 12,
          height: size,
          paddingInline: 4,
        }}
      >
        {srcGroup.map((entry, index) => {
          const badgeSize = Math.max(24, Math.round(size * 0.74));

          return (
            <span
              className="inline-flex items-center justify-center rounded-full overflow-hidden"
              key={`${name}-${entry.alt}`}
              style={{
                width: badgeSize,
                height: badgeSize,
                marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
                border: createGlassBorder(0.08),
                background: createGlassSurface({
                  angle: 145,
                  strongOpacity: 0.8,
                  surfaceOpacity: 0.58,
                  accentOpacity: 0.06,
                }),
                boxShadow: createGlassShadow(0.08),
              }}
            >
              <Image
                className="object-contain"
                src={getPublicAssetUrl(entry.src)}
                alt={`${entry.alt} logo`}
                width={Math.round(badgeSize * 0.64)}
                height={Math.round(badgeSize * 0.64)}
                sizes={`${Math.round(badgeSize * 0.64)}px`}
                style={{
                  width: Math.round(badgeSize * 0.64),
                  height: Math.round(badgeSize * 0.64),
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
        className="relative inline-flex items-center justify-center"
        aria-hidden="true"
        style={{
          minWidth: size + 8,
          height: size,
          paddingInline: 4,
        }}
      >
        {symbolGroup.map((entry, index) => (
          <span
            className="inline-flex items-center justify-center rounded-full weight-black"
            key={`${name}-${entry.label}`}
            style={{
              width: Math.max(24, Math.round(size * 0.74)),
              height: Math.max(24, Math.round(size * 0.74)),
              marginLeft: index === 0 ? 0 : -Math.round(size * 0.18),
              border: createGlassBorder(0.08),
              background: createGlassSurface({
                angle: 145,
                strongOpacity: 0.8,
                surfaceOpacity: 0.58,
                accentOpacity: 0.06,
              }),
              color: entry.accent,
              fontFamily:
                "var(--font-body-latin), Arial, Helvetica, sans-serif",
              fontSize: Math.max(14, Math.round(size * 0.28)),
              lineHeight: 1,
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
      className="inline-flex items-center justify-center weight-black"
      aria-hidden="true"
      style={{
        minWidth: size,
        height: size,
        paddingInline: Math.max(8, Math.round(size * 0.18)),
        borderRadius: Math.round(size * 0.34),
        background: `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.72)} 0%, ${withBrandOpacity("primary", 0.12)} 100%)`,
        color: accent,
        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
        fontSize: Math.max(16, Math.round(size * 0.38)),
        lineHeight: 1,
        letterSpacing: symbol === "Go" ? "-0.06em" : "-0.04em",
      }}
    >
      <span lang="en">{symbol}</span>
    </span>
  );
}

function TechnologyMarqueeSection({
  contentMaxWidth,
  contentPaddingInline,
  inView,
  isLightTheme,
  isMobile,
  isPhone,
  marqueeGroups,
  marqueeHeadingPadding,
  marqueeIconSize,
  marqueeLaneVerticalPadding,
  marqueeTileSize,
  messages,
  theme,
  themeAssetsReady,
  viewportWidth,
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
  return (
    <>
      <div
        className="mx-auto relative z-1"
        style={{
          maxWidth: contentMaxWidth,
          paddingInline: contentPaddingInline,
        }}
      >
        <div
          className="text-center"
          style={{
            padding: marqueeHeadingPadding,
            marginBottom: isPhone ? 24 : isMobile ? 28 : 34,
          }}
        >
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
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
          left: "50%",
          width: "100vw",
          minWidth: "100vw",
          maxWidth: "100vw",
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
          backdropFilter: "blur(8px)",
        }}
      >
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
                    style={{
                      flexShrink: 0,
                      minWidth: marqueeTileSize,
                    }}
                  >
                    <div
                      className="tech-icon"
                      style={{
                        width: marqueeTileSize,
                        height: marqueeTileSize,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: borderRadius.lg,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.58)} 0%, ${withThemeOpacity("surface", 0.36)} 100%)`
                          : "linear-gradient(180deg, rgb(255 255 255 / .075) 0%, rgb(255 255 255 / .032) 100%)",
                        border: `1px solid ${isLightTheme ? withThemeOpacity("text", 0.075) : "rgb(255 255 255 / .095)"}`,
                        boxShadow: isLightTheme
                          ? `0 8px 20px ${withThemeOpacity("shadow", 0.045)}, inset 0 1px 0 rgb(255 255 255 / .45)`
                          : "0 10px 24px rgb(0 0 0 / .12), inset 0 1px 0 rgb(255 255 255 / .065)",
                        transition:
                          "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
                      }}
                      onMouseEnter={(event) => {
                        event.currentTarget.style.transform =
                          "translateY(-6px) scale(1.06)";
                        event.currentTarget.style.boxShadow = isLightTheme
                          ? `0 12px 24px ${withBrandOpacity("primary", 0.13)}, inset 0 1px 0 rgb(255 255 255 / .56)`
                          : `0 14px 28px rgb(0 0 0 / .18), 0 0 0 1px ${withBrandOpacity("primary", 0.16)}, inset 0 1px 0 rgb(255 255 255 / .08)`;
                        event.currentTarget.style.borderColor =
                          withBrandOpacity("primary", 0.5);
                      }}
                      onMouseLeave={(event) => {
                        event.currentTarget.style.transform =
                          "translateY(0) scale(1)";
                        event.currentTarget.style.boxShadow = isLightTheme
                          ? `0 8px 20px ${withThemeOpacity("shadow", 0.045)}, inset 0 1px 0 rgb(255 255 255 / .45)`
                          : "0 10px 24px rgb(0 0 0 / .12), inset 0 1px 0 rgb(255 255 255 / .065)";
                        event.currentTarget.style.borderColor = isLightTheme
                          ? withThemeOpacity("text", 0.075)
                          : "rgb(255 255 255 / .095)";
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
                        width={marqueeIconSize}
                        height={marqueeIconSize}
                        sizes={`${marqueeIconSize}px`}
                        style={{
                          width: marqueeIconSize,
                          height: marqueeIconSize,
                        }}
                      />
                    </div>
                    <span
                      className="type-caption text-soft"
                      style={{
                        color: isLightTheme
                          ? themeColors.textMuted
                          : "rgb(156 163 175 / .78)",
                        fontSize: isPhone ? 11 : isMobile ? 11 : 12,
                        fontWeight: 600,
                        letterSpacing: "0.01em",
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
  boardPadding,
  contentPaddingInline,
  headingPadding,
  iconSize,
  inView,
  isDesktopBoard,
  isMobile,
  isPhone,
  isTablet,
  isThreeColumnBoard,
  isTwoColumnBoard,
  messages,
  poweredBoardMinHeight,
  poweredBoardRef,
  poweredCardMinHeight,
  poweredCardPadding,
  poweredCardRefs,
  poweredCircuitNodes,
  poweredCircuitOpacity,
  poweredCircuitPaths,
  poweredCircuitViewBox,
  poweredCoreMinWidth,
  poweredCorePadding,
  poweredCoreRef,
  poweredCoreTop,
  poweredGridPaddingTop,
  poweredGridTemplateColumns,
  viewportWidth,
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
    <div
      className="relative z-1"
      style={{
        width: "100%",
        maxWidth: "none",
        paddingInline: contentPaddingInline,
      }}
    >
        <div
          className="text-center"
          style={{
            padding: headingPadding,
            marginTop: isPhone ? 64 : isMobile ? 72 : isTablet ? 86 : 98,
            marginBottom: isPhone ? 22 : isMobile ? 28 : 34,
          }}
        >
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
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
          className="home-tech-powered-circuit absolute inset-0 w-full h-full pointer-events-none z-0"
          viewBox={poweredCircuitViewBox}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            opacity: poweredCircuitOpacity,
          }}
        >
          <defs>
            <filter
              id="home-tech-circuit-glow"
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
            >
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
          className="home-tech-powered-core absolute flex items-center justify-center gap-3 z-1"
          ref={poweredCoreRef}
          style={{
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
          }}
        >
          <div
            className="home-tech-powered-core-pin-row is-top"
            aria-hidden="true"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <span
                key={`core-pin-top-${index}`}
                className="home-tech-powered-core-pin"
                style={{ animationDelay: `${index * 0.18}s` }}
              />
            ))}
          </div>
          <div
            className="home-tech-powered-core-pin-row is-bottom"
            aria-hidden="true"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <span
                key={`core-pin-bottom-${index}`}
                className="home-tech-powered-core-pin"
                style={{ animationDelay: `${0.6 + index * 0.16}s` }}
              />
            ))}
          </div>
          <div
            className="home-tech-powered-core-pin-column is-left"
            aria-hidden="true"
          >
            {Array.from({ length: 3 }).map((_, index) => (
              <span
                key={`core-pin-left-${index}`}
                className="home-tech-powered-core-pin"
                style={{ animationDelay: `${0.3 + index * 0.14}s` }}
              />
            ))}
          </div>
          <div
            className="home-tech-powered-core-pin-column is-right"
            aria-hidden="true"
          >
            {Array.from({ length: 3 }).map((_, index) => (
              <span
                key={`core-pin-right-${index}`}
                className="home-tech-powered-core-pin"
                style={{ animationDelay: `${0.9 + index * 0.14}s` }}
              />
            ))}
          </div>
          <div
            className="home-tech-powered-core-connector"
            aria-hidden="true"
          />
          <span
            className="rounded-full"
            aria-hidden="true"
            style={{
              width: isPhone ? 10 : 12,
              height: isPhone ? 10 : 12,
              background: brandColors.primary,
              boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.1)}`,
              flexShrink: 0,
            }}
          />
          <span
            className="text-content type-body-strong"
            style={{
              fontSize: isPhone ? 16 : isMobile ? 17 : 22,
              letterSpacing: "-0.03em",
            }}
          >
            <LocalizedText text={messages.poweredStack.eyebrow} />
          </span>
        </div>

        <div
          className="grid"
          style={{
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
                  : isThreeColumnBoard &&
                      index === poweredTechStack.length - 1
                    ? "2 / span 1"
                    : isTwoColumnBoard &&
                        index === poweredTechStack.length - 1
                      ? "1 / -1"
                      : undefined,
                gridRow: isDesktopBoard ? item.desktopRow : undefined,
                justifySelf:
                  isThreeColumnBoard && index === poweredTechStack.length - 1
                    ? "stretch"
                    : isTwoColumnBoard &&
                        index === poweredTechStack.length - 1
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
                className="home-tech-powered-card grid content-between"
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
                  gap: isPhone ? 14 : 18,
                }}
              >
                <div
                  className="home-tech-powered-card-accent absolute top-0 left-0 w-full h-0.75 opacity-96"
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(90deg, ${item.accent} 0%, ${withBrandOpacity("secondary", 0.72)} 100%)`,
                  }}
                />

                <div className="flex items-start justify-between gap-3">
                  <div
                    className="home-tech-powered-icon-shell inline-flex items-center justify-center"
                    style={{
                      width: isPhone ? 58 : isMobile ? 66 : 74,
                      height: isPhone ? 58 : isMobile ? 66 : 74,
                      borderRadius: isPhone
                        ? borderRadius.lg
                        : borderRadius.xl,
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.78)} 0%, ${withThemeOpacity("surface", 0.54)} 100%)`,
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
                    className="home-tech-powered-arrow type-body-strong opacity-82"
                    aria-hidden="true"
                    style={{
                      color: withThemeOpacity("text", 0.36),
                      fontSize: isPhone ? 18 : 20,
                      lineHeight: 1,
                    }}
                  >
                    <span lang="en">↗</span>
                  </span>
                </div>

                <div
                  className="grid"
                  style={{
                    gap: isPhone ? 8 : 10,
                  }}
                >
                  <h3
                    className="home-tech-powered-card-title m-0 text-content type-card-title"
                    style={{
                      transition: "letter-spacing .28s ease",
                    }}
                  >
                    <LocalizedText text={item.name} />
                  </h3>
                  <p
                    className="m-0 text-muted type-card-description"
                    style={{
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
    </div>
  );
}

function ServicesMarqueeSection({
  headingPadding,
  inView,
  isLightTheme,
  isMobile,
  isPhone,
  messages,
  serviceCardBackground,
  serviceCardGap,
  serviceCardHoverBackground,
  serviceCardHoverShadow,
  serviceCardInnerBorder,
  serviceCardOverlayOpacity,
  serviceCardShadow,
  serviceCardTopHighlight,
  serviceCardWidth,
  serviceCopyColor,
  serviceHoverCopyColor,
  serviceHoverTitleColor,
  serviceItems,
  serviceSectionGap,
  serviceStageBackground,
  serviceStageHoverShadow,
  serviceStageShadow,
  serviceTitleColor,
  serviceVisualHeight,
  servicesAnchorRef,
  viewportWidth,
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
      style={{
        marginTop: serviceSectionGap,
        position: "relative",
      }}
    >
      <div
        className="absolute w-55 h-55 pointer-events-none opacity-0"
        ref={servicesAnchorRef}
        aria-hidden="true"
        style={{
          top: isPhone ? 0 : isMobile ? 0 : 288,
          right: isPhone ? 0 : isMobile ? 0 : 48,
        }}
      />
      <div
        className="relative"
        style={{
          left: "50%",
          width: "100vw",
          minWidth: "100vw",
          maxWidth: "100vw",
          transform: "translateX(-50%)",
        }}
      >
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
            style={{
              ...getSectionTitleTypography(viewportWidth, "compact"),
              textWrap: "balance",
            }}
          >
            <LocalizedText text={messages.servicesSection.title} />
          </h3>
        </div>

        <div
          className="home-tech-services-marquee"
          style={{
            ["--home-tech-services-edge-left-background" as string]:
              servicesEdgeLeftBackground,
            ["--home-tech-services-edge-right-background" as string]:
              servicesEdgeRightBackground,
            ["--home-tech-services-edge-left-shadow" as string]:
              servicesEdgeLeftShadow,
            ["--home-tech-services-edge-right-shadow" as string]:
              servicesEdgeRightShadow,
            padding: 0,
          }}
        >
          <div
            className="home-tech-services-track"
            style={{
              gap: serviceCardGap,
              paddingInline: 0,
            }}
          >
            {serviceItems.map((card, index) => (
              <article
                key={`${card.key}-${index}`}
                className="home-tech-service-card"
                aria-hidden={index >= serviceItems.length / 3 ? true : undefined}
                style={{
                  ["--service-accent" as string]: card.accent,
                  ["--service-card-top-highlight" as string]:
                    serviceCardTopHighlight,
                  ["--service-card-overlay-opacity" as string]:
                    serviceCardOverlayOpacity,
                  ["--service-card-inner-border" as string]:
                    serviceCardInnerBorder,
                  ["--service-card-hover-background" as string]:
                    serviceCardHoverBackground,
                  ["--service-card-hover-shadow" as string]:
                    serviceCardHoverShadow,
                  ["--service-stage-hover-shadow" as string]:
                    serviceStageHoverShadow,
                  ["--service-hover-title-color" as string]:
                    serviceHoverTitleColor,
                  ["--service-hover-copy-color" as string]:
                    serviceHoverCopyColor,
                  width: serviceCardWidth,
                  minWidth: serviceCardWidth,
                  borderRadius: "var(--radius-2xl)",
                  border: `1px solid ${mixWithTransparent(card.accent, isLightTheme ? 0.14 : 0.18)}`,
                  background: serviceCardBackground,
                  boxShadow: serviceCardShadow,
                  backdropFilter: isLightTheme
                    ? "blur(6px) saturate(1.02)"
                    : undefined,
                  WebkitBackdropFilter: isLightTheme
                    ? "blur(6px) saturate(1.02)"
                    : undefined,
                  padding: isPhone
                    ? "18px 18px 20px"
                    : isMobile
                      ? "20px 20px 22px"
                      : "24px 24px 26px",
                }}
              >
                <div
                  className="home-tech-service-card-meta flex items-center gap-3"
                  aria-hidden="true"
                  style={{
                    marginBottom: isPhone ? 14 : 16,
                  }}
                >
                  <span
                    className="home-tech-service-card-dot w-2.5 h-2.5 rounded-full"
                    style={{
                      background: "var(--service-accent)",
                      boxShadow:
                        "0 0 0 7px color-mix(in srgb, var(--service-accent) 10%, transparent), 0 0 18px color-mix(in srgb, var(--service-accent) 18%, transparent)",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    className="home-tech-service-card-line h-0.5 rounded-full opacity-82"
                    style={{
                      width: isPhone ? 52 : 72,
                      background:
                        "linear-gradient(90deg, color-mix(in srgb, var(--service-accent) 72%, white 6%) 0%, color-mix(in srgb, var(--service-accent) 12%, transparent) 100%)",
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
                  className="home-tech-service-body grid"
                  style={{
                    gap: isPhone ? 10 : 12,
                  }}
                >
                  <h3
                    className="home-tech-service-title m-0 type-card-title"
                    style={{
                      color: serviceTitleColor,
                      ...getResponsiveCardTitleTypography(viewportWidth, {
                        fontSize: {
                          phone: 24,
                          mobile: 28,
                          desktop: 32,
                        },
                        lineHeight: {
                          phone: 1.18,
                          default: 1.14,
                        },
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
                    style={{
                      color: serviceCopyColor,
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
  );
}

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
  const marqueeGroups = [techStack, techStack, techStack];
  const isLightTheme = theme === "light";
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 720;
  const isTablet = viewportWidth < 1100;
  const isDesktopBoard = viewportWidth >= 1280;
  const isTwoColumnBoard = !isPhone && isMobile;
  const isThreeColumnBoard = !isDesktopBoard && !isMobile;
  const contentMaxWidth = isDesktopBoard ? 1460 : isTablet ? 1200 : 960;
  const contentPaddingInline = isPhone ? 18 : isMobile ? 24 : isTablet ? 32 : 52;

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
  const marqueeLaneVerticalPadding = isPhone
    ? 18
    : isMobile
      ? 22
      : isTablet
        ? 28
        : 34;
  const marqueeTileSize = isPhone ? 56 : isMobile ? 60 : isTablet ? 66 : 72;
  const marqueeIconSize = isMobile ? 36 : 44;
  const serviceCardWidth = isPhone
    ? 260
    : isMobile
      ? 296
      : isTablet
        ? 332
        : 378;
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
  const serviceStageShadow = isLightTheme ? "none" : "none";
  const serviceStageHoverShadow = isLightTheme
    ? `0 10px 20px color-mix(in srgb, var(--service-accent) 8%, transparent), inset 0 1px 0 rgb(255 255 255 / .5)`
    : "0 22px 40px color-mix(in srgb, var(--service-accent) 14%, transparent), inset 0 1px 0 rgb(255 255 255 / .04)";
  const serviceCardOverlayOpacity = isLightTheme ? "0.34" : "1";
  const serviceTitleColor = isLightTheme
    ? themeColors.text
    : "rgb(255 255 255 / .96)";
  const serviceCopyColor = isLightTheme
    ? themeColors.textSoft
    : "rgb(255 255 255 / .72)";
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
  const poweredCircuitPaths =
    poweredCircuitLayout?.paths ?? fallbackPoweredCircuitPaths;
  const poweredCircuitNodes =
    poweredCircuitLayout?.nodes ??
    fallbackPoweredCircuitNodes.map(([x, y], index) => ({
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
    }));
  const poweredCircuitViewBox =
    poweredCircuitLayout?.viewBox ?? fallbackPoweredCircuitViewBox;
  const poweredCircuitOpacity = isPhone
    ? 0.72
    : isTwoColumnBoard
      ? 0.78
      : isThreeColumnBoard
        ? 0.82
        : 0.84;
  const poweredGridTemplateColumns = isDesktopBoard
    ? "repeat(12, minmax(0, 1fr))"
    : isPhone
      ? "1fr"
      : isTwoColumnBoard
        ? "repeat(2, minmax(0, 1fr))"
        : "repeat(3, minmax(0, 1fr))";
  const poweredGridPaddingTop = isDesktopBoard
    ? 126
    : isPhone
      ? 84
      : isTwoColumnBoard
        ? 96
        : 108;
  const poweredBoardMinHeight = isDesktopBoard
    ? 656
    : isThreeColumnBoard
      ? 720
      : 0;
  const poweredCoreTop = isPhone
    ? 30
    : isTwoColumnBoard
      ? 38
      : isThreeColumnBoard
        ? 46
        : 54;
  const poweredCoreMinWidth = isPhone ? 144 : isTwoColumnBoard ? 160 : 188;
  const poweredCorePadding = isPhone
    ? "11px 16px"
    : isTwoColumnBoard
      ? "12px 18px"
      : "15px 26px";
  const poweredCardMinHeight = isPhone
    ? 156
    : isTwoColumnBoard
      ? 172
      : isThreeColumnBoard
        ? 188
        : 210;
  const poweredCardPadding = isPhone
    ? "14px 12px 12px"
    : isTwoColumnBoard
      ? "15px 14px 13px"
      : "21px 20px 18px";

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setThemeAssetsReady(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    const boardElement = poweredBoardRef.current;
    const coreElement = poweredCoreRef.current;
    const useLiveResizeObserver = process.env.NODE_ENV !== "development";

    if (!boardElement || !coreElement) {
      return;
    }

    let frameId = 0;
    let isPageVisible = document.visibilityState === "visible";

    const measurePoweredCircuit = () => {
      frameId = 0;

      if (!isPageVisible) {
        return;
      }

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
      if (!isPageVisible) {
        return;
      }

      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      frameId = window.requestAnimationFrame(measurePoweredCircuit);
    };

    const handleVisibilityChange = () => {
      isPageVisible = document.visibilityState === "visible";

      if (!isPageVisible) {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
        return;
      }

      scheduleMeasure();
    };

    const resizeObserver = useLiveResizeObserver
      ? new ResizeObserver(() => {
        scheduleMeasure();
      })
      : null;

    resizeObserver?.observe(boardElement);
    resizeObserver?.observe(coreElement);
    poweredCardRefs.current.forEach((card) => {
      if (card) {
        resizeObserver?.observe(card);
      }
    });

    scheduleMeasure();
    window.addEventListener("resize", scheduleMeasure);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      window.removeEventListener("resize", scheduleMeasure);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver?.disconnect();
    };
  }, [isMobile, isPhone, viewportWidth]);

  return (
    <section
      className="relative"
      ref={sectionRef}
      style={{
        padding: sectionPadding,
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

        .home-tech-services-marquee::before,
        .home-tech-services-marquee::after {
          content: "";
          position: absolute;
          top: -28px;
          bottom: -28px;
          width: clamp(120px, 15vw, 260px);
          pointer-events: none;
          z-index: 2;
          opacity: .96;
          backdrop-filter: blur(10px) saturate(.92);
          -webkit-backdrop-filter: blur(10px) saturate(.92);
        }

        .home-tech-services-marquee::before {
          left: 0;
          background: var(--home-tech-services-edge-left-background);
          box-shadow: var(--home-tech-services-edge-left-shadow);
          -webkit-mask-image: linear-gradient(90deg, black 0%, black 38%, rgb(0 0 0 / .7) 66%, transparent 100%);
          mask-image: linear-gradient(90deg, black 0%, black 38%, rgb(0 0 0 / .7) 66%, transparent 100%);
        }

        .home-tech-services-marquee::after {
          right: 0;
          background: var(--home-tech-services-edge-right-background);
          box-shadow: var(--home-tech-services-edge-right-shadow);
          -webkit-mask-image: linear-gradient(270deg, black 0%, black 38%, rgb(0 0 0 / .7) 66%, transparent 100%);
          mask-image: linear-gradient(270deg, black 0%, black 38%, rgb(0 0 0 / .7) 66%, transparent 100%);
        }

        .home-tech-services-track {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: stretch;
          gap: 22px;
          width: max-content;
          animation: home-tech-services-marquee 34s linear infinite;
        }

        .home-tech-services-marquee:hover .home-tech-services-track {
          animation-play-state: paused;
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
        className="absolute top-13 rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          left: "-4%",
          width: isPhone ? 160 : isMobile ? 210 : 280,
          height: isPhone ? 160 : isMobile ? 210 : 280,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, transparent 72%)`,
          filter: "blur(14px)",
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
        marqueeHeadingPadding={marqueeHeadingPadding}
        marqueeIconSize={marqueeIconSize}
        marqueeLaneVerticalPadding={marqueeLaneVerticalPadding}
        marqueeTileSize={marqueeTileSize}
        messages={messages}
        theme={theme}
        themeAssetsReady={themeAssetsReady}
        viewportWidth={viewportWidth}
      />


      <PoweredStackSection
        boardPadding={boardPadding}
        contentPaddingInline={contentPaddingInline}
        headingPadding={headingPadding}
        iconSize={iconSize}
        inView={inView}
        isDesktopBoard={isDesktopBoard}
        isMobile={isMobile}
        isPhone={isPhone}
        isTablet={isTablet}
        isThreeColumnBoard={isThreeColumnBoard}
        isTwoColumnBoard={isTwoColumnBoard}
        messages={messages}
        poweredBoardMinHeight={poweredBoardMinHeight}
        poweredBoardRef={poweredBoardRef}
        poweredCardMinHeight={poweredCardMinHeight}
        poweredCardPadding={poweredCardPadding}
        poweredCardRefs={poweredCardRefs}
        poweredCircuitNodes={poweredCircuitNodes}
        poweredCircuitOpacity={poweredCircuitOpacity}
        poweredCircuitPaths={poweredCircuitPaths}
        poweredCircuitViewBox={poweredCircuitViewBox}
        poweredCoreMinWidth={poweredCoreMinWidth}
        poweredCorePadding={poweredCorePadding}
        poweredCoreRef={poweredCoreRef}
        poweredCoreTop={poweredCoreTop}
        poweredGridPaddingTop={poweredGridPaddingTop}
        poweredGridTemplateColumns={poweredGridTemplateColumns}
        viewportWidth={viewportWidth}
      />

      <ServicesMarqueeSection
        headingPadding={headingPadding}
        inView={inView}
        isLightTheme={isLightTheme}
        isMobile={isMobile}
        isPhone={isPhone}
        messages={messages}
        serviceCardBackground={serviceCardBackground}
        serviceCardGap={serviceCardGap}
        serviceCardHoverBackground={serviceCardHoverBackground}
        serviceCardHoverShadow={serviceCardHoverShadow}
        serviceCardInnerBorder={serviceCardInnerBorder}
        serviceCardOverlayOpacity={serviceCardOverlayOpacity}
        serviceCardShadow={serviceCardShadow}
        serviceCardTopHighlight={serviceCardTopHighlight}
        serviceCardWidth={serviceCardWidth}
        serviceCopyColor={serviceCopyColor}
        serviceHoverCopyColor={serviceHoverCopyColor}
        serviceHoverTitleColor={serviceHoverTitleColor}
        serviceItems={serviceItems}
        serviceSectionGap={serviceSectionGap}
        serviceStageBackground={serviceStageBackground}
        serviceStageHoverShadow={serviceStageHoverShadow}
        serviceStageShadow={serviceStageShadow}
        serviceTitleColor={serviceTitleColor}
        serviceVisualHeight={serviceVisualHeight}
        servicesAnchorRef={servicesAnchorRef}
        viewportWidth={viewportWidth}
      />
    </section>
  );
}

export { TechStack };
