"use client";

import { useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  withThemeOpacity,
} from "@/styles/colors";
import {
  getFeatureCardRadius,
  getFeatureIconRadius,
} from "@/styles/border";
import {
  getResponsiveCardTitleTypography,
} from "@/styles/typography";
import type {
  CliFeaturePageCopy,
  CliFeatureSetupItem,
  CliSectionHeadingComponent,
  IconMap,
  SectionRef,
  ThemeColors,
} from "@/components/features/FeatureComponentTypes";

export interface CliSetupProps {
  cliFeature: CliFeaturePageCopy;
  setupItems: Array<CliFeatureSetupItem & { key: string }>
  setupInView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  isTablet: boolean;
  useStackedSetup: boolean;
  panelSurface: string;
  softPanelSurface: string;
  createGlassShadow: (opacity: number) => string;
  CliSectionHeading: CliSectionHeadingComponent;
  setupIconMap: IconMap<CliFeatureSetupItem["key"]>;
  setupRef: SectionRef;
  sectionGap: number;
  themeColors: ThemeColors;
}

function WindowDots() {
  return (
    <div className="inline-flex gap-2 items-center" aria-hidden="true">
      {["#ff5f57", "#febc2e", "#28c840"].map((color, index) => (
        <span
          className="cli-feature-window-dot w-3 h-3 rounded-full inline-block"
          key={color}
          style={{
            ["--cli-feature-dot-delay" as string]: `${index * 160}ms`,
            background: color,
            boxShadow: "inset 0 1px 0 rgb(255 255 255 / .16)",
          }}
        />
      ))}
    </div>
  );
}

function TerminalCommandBlock({
  command,
  accent,
  isPhone,
  animationDelay = 0,
}: {
  command: string;
  accent: string;
  isPhone: boolean;
  animationDelay?: number;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const firstLine = command.split("\n")[0];
    navigator.clipboard.writeText(firstLine).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const lines = command.split("\n");

  return (
    <div
      className="cli-setup-terminal-block animate-tui-pop"
      style={{
        background: "#14110f",
        border: "1px solid #2e2620",
        borderRadius: 10,
        overflow: "hidden",
        animationDelay: `${animationDelay}ms`,
        boxShadow: "0 8px 32px rgba(0,0,0,0.36), 0 0 0 1px rgba(255,255,255,0.03) inset",
      }}
    >
      {/* Terminal header bar */}
      <div
        style={{
          background: "#1a1512",
          borderBottom: "1px solid #2e2620",
          padding: "8px 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <WindowDots />
          <span
            style={{
              fontFamily: "var(--font-geist-mono), monospace",
              fontSize: isPhone ? 10 : 11,
              color: "#6b5e54",
              letterSpacing: "0.04em",
            }}
          >
            terminal
          </span>
        </div>
        <button
          onClick={handleCopy}
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            fontSize: isPhone ? 10 : 11,
            color: copied ? "#4ade80" : "#6b5e54",
            fontFamily: "var(--font-geist-mono), monospace",
            padding: "2px 6px",
            borderRadius: 9999,
            transition: "color 0.2s ease",
            letterSpacing: "0.02em",
          }}
          aria-label="Copy command"
        >
          {copied ? "✔ copied" : "copy"}
        </button>
      </div>

      {/* Command lines */}
      <div
        style={{
          padding: isPhone ? "12px 14px" : "14px 16px",
          fontFamily: "var(--font-geist-mono), monospace",
          fontSize: isPhone ? 11.5 : 13,
          lineHeight: 1.7,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        {lines.map((line, idx) => {
          const isComment =
            line.startsWith("Or ") || line.startsWith("Run it");
          const isCmd = line.startsWith("$") || line.startsWith("npx") || line.startsWith("pnpm") || line.startsWith("yarn") || line.startsWith("bun") || line.startsWith("brew") || line.startsWith("go") || line.startsWith("a8s");
          return (
            <div
              key={idx}
              style={{
                color: isComment
                  ? "#6b5e54"
                  : isCmd
                    ? "#f6efe8"
                    : "#a4968c",
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}
            >
              {isCmd && !isComment && (
                <span style={{ color: accent, flexShrink: 0, fontWeight: 600 }}>$</span>
              )}
              <span
                style={{
                  color: isComment ? "#6b5e54" : isCmd ? "#f6efe8" : "#a4968c",
                }}
              >
                {isCmd ? line.replace(/^\$\s*/, "") : line}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CliSetup({
  cliFeature,
  setupItems,
  setupInView,
  viewportWidth,
  isPhone,
  isTablet,
  useStackedSetup,
  panelSurface,
  softPanelSurface,
  createGlassShadow,
  CliSectionHeading,
  setupIconMap,
  setupRef,
  sectionGap,
  themeColors,
}: CliSetupProps) {
  const [activeKey, setActiveKey] = useState(setupItems[0]?.key ?? "npm");
  const activeItem = setupItems.find((item) => item.key === activeKey) ?? setupItems[0];

  return (
    <section
      ref={setupRef}
      style={{
        marginTop: sectionGap,
      }}
    >
      {/* Section heading */}
      <div
        className={
          setupInView
            ? "cli-feature-reveal is-visible"
            : "cli-feature-reveal"
        }
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
        <CliSectionHeading
          titleLineOne={cliFeature.setup.titleLineOne}
          titleLineTwo={cliFeature.setup.titleLineTwo}
          description={cliFeature.setup.description}
          viewportWidth={viewportWidth}
          themeText={themeColors.text}
          themeTextMuted={themeColors.textMuted}
        />
      </div>

      {/* Main content grid */}
      <div
        className={
          setupInView
            ? "cli-feature-reveal is-visible"
            : "cli-feature-reveal"
        }
        style={{
          ["--cli-feature-delay" as string]: "120ms",
          marginTop: isPhone ? 32 : 44,
          display: "grid",
          gridTemplateColumns: useStackedSetup
            ? "1fr"
            : "minmax(0, 300px) minmax(0, 1fr)",
          gap: isPhone ? 20 : isTablet ? 22 : 28,
          alignItems: "start",
        }}
      >
        {/* Left panel: Flow rail */}
        <div
          style={{
            borderRadius: getFeatureCardRadius(viewportWidth),
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            background: panelSurface,
            boxShadow: createGlassShadow(0.1),
            padding: isPhone ? "20px" : "24px",
            display: "grid",
            gap: 20,
          }}
        >
          {/* Label */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#ff5c2f",
                boxShadow: "0 0 8px rgb(255 92 47 / 0.5)",
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-geist-mono), monospace",
                fontSize: isPhone ? 10 : 11,
                fontWeight: 700,
                color: "#ff5c2f",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
              }}
            >
              {cliFeature.setup.flowLabel}
            </span>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: isPhone ? 13.5 : 14.5,
              lineHeight: 1.68,
              color: themeColors.textMuted,
            }}
          >
            <LocalizedText text={cliFeature.setup.flowDescription} />
          </p>

          {/* Timeline steps */}
          <div style={{ position: "relative", paddingLeft: 20 }}>
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 5,
                top: 6,
                bottom: 6,
                width: 2,
                borderRadius: 999,
                background: withThemeOpacity("text", 0.1),
              }}
            />
            <div style={{ display: "grid", gap: 16 }}>
              {setupItems.map((item) => {
                const isActive = item.key === activeKey;
                return (
                  <button
                    key={`rail-${item.key}`}
                    onClick={() => setActiveKey(item.key)}
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      textAlign: "left",
                      position: "relative",
                    }}
                    aria-pressed={isActive}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: -18,
                        top: 5,
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: isActive ? item.accent : withThemeOpacity("text", 0.18),
                        boxShadow: isActive
                          ? `0 0 0 5px ${item.accent}22, 0 0 12px ${item.accent}50`
                          : "none",
                        transition: "background 0.2s ease, box-shadow 0.2s ease",
                      }}
                    />
                    <div
                      style={{
                        fontSize: isPhone ? 12 : 13,
                        fontWeight: 700,
                        color: isActive ? themeColors.text : themeColors.textMuted,
                        lineHeight: 1.3,
                        transition: "color 0.2s ease",
                      }}
                    >
                      <LocalizedText text={item.title} />
                    </div>
                    <div
                      style={{
                        fontSize: isPhone ? 11 : 12,
                        color: isActive ? item.accent : themeColors.textMuted,
                        marginTop: 2,
                        opacity: isActive ? 1 : 0.65,
                        transition: "color 0.2s ease, opacity 0.2s ease",
                      }}
                    >
                      <LocalizedText text={item.eyebrow} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right panel: Active package manager detail */}
        <div style={{ display: "grid", gap: isPhone ? 16 : 20 }}>
          {/* Tab bar */}
          <div
            style={{
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
            }}
          >
            {setupItems.map((item) => {
              const Icon = setupIconMap[item.key];
              const isActive = item.key === activeKey;
              return (
                <button
                  key={`tab-${item.key}`}
                  onClick={() => setActiveKey(item.key)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: isPhone ? "7px 12px" : "8px 14px",
                    borderRadius: 8,
                    border: isActive
                      ? `1px solid ${item.accent}55`
                      : `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: isActive
                      ? `${item.accent}12`
                      : withThemeOpacity("surface", 0.4),
                    color: isActive ? item.accent : themeColors.textMuted,
                    fontSize: isPhone ? 11.5 : 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    letterSpacing: "0.02em",
                  }}
                  aria-pressed={isActive}
                >
                  <Icon size={14} strokeWidth={2.2} />
                  <span style={{ textTransform: "capitalize" }}>{item.key}</span>
                </button>
              );
            })}
          </div>

          {/* Active item detail card */}
          {activeItem && (() => {
            const Icon = setupIconMap[activeItem.key];
            return (
              <article
                key={activeItem.key}
                style={{
                  borderRadius: getFeatureCardRadius(viewportWidth),
                  border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  background: softPanelSurface,
                  boxShadow: createGlassShadow(0.08),
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                {/* Subtle brand glow overlay */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: `radial-gradient(ellipse at 90% 0%, ${activeItem.accent}0a 0%, transparent 60%)`,
                    pointerEvents: "none",
                    zIndex: 0,
                  }}
                />

                <div
                  style={{
                    padding: isPhone ? "20px" : "24px 26px",
                    display: "grid",
                    gap: 20,
                    position: "relative",
                    zIndex: 1,
                  }}
                >
                  {/* Card header */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 14,
                    }}
                  >
                    <span
                      style={{
                        width: isPhone ? 40 : 46,
                        height: isPhone ? 40 : 46,
                        borderRadius: getFeatureIconRadius(viewportWidth),
                        display: "grid",
                        placeItems: "center",
                        background: `${activeItem.accent}18`,
                        border: `1px solid ${activeItem.accent}32`,
                        color: activeItem.accent,
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={isPhone ? 18 : 20} strokeWidth={2.1} />
                    </span>
                    <div>
                      <div
                        style={{
                          fontSize: isPhone ? 10.5 : 11.5,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                          color: activeItem.accent,
                          marginBottom: 4,
                        }}
                      >
                        <LocalizedText text={activeItem.eyebrow} />
                      </div>
                      <h3
                        style={{
                          margin: 0,
                          ...getResponsiveCardTitleTypography(viewportWidth, {
                            fontSize: { phone: 20, desktop: 22 },
                            lineHeight: { default: 1.15 },
                            letterSpacing: "-0.03em",
                          }),
                          color: themeColors.text,
                          fontWeight: 800,
                        }}
                      >
                        <LocalizedText text={activeItem.title} />
                      </h3>
                    </div>
                  </div>

                  {/* Description */}
                  <p
                    style={{
                      margin: 0,
                      fontSize: isPhone ? 13.5 : 14.5,
                      lineHeight: 1.68,
                      color: themeColors.textMuted,
                    }}
                  >
                    <LocalizedText text={activeItem.description} />
                  </p>

                  {/* Terminal command block */}
                  <TerminalCommandBlock
                    command={activeItem.command}
                    accent={activeItem.accent}
                    isPhone={isPhone}
                    animationDelay={0}
                  />

                  {/* Quick tip footer */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      paddingTop: 4,
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: `${activeItem.accent}18`,
                        border: `1px solid ${activeItem.accent}30`,
                        color: activeItem.accent,
                        fontSize: 16,
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      i
                    </span>
                    <span
                      style={{
                        fontSize: isPhone ? 11.5 : 12.5,
                        color: themeColors.textMuted,
                        lineHeight: 1.5,
                        opacity: 0.75,
                      }}
                    >
                      Run the command above to get started instantly — no additional setup required.
                    </span>
                  </div>
                </div>
              </article>
            );
          })()}
        </div>
      </div>
    </section>
  );
}
