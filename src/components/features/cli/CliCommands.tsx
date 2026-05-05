"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  withThemeOpacity,
  themeColors,
  createGlassBorder,
  createGlassShadow,
} from "@/styles/colors";
import {
  borderRadius,
  getFeatureIconRadius,
  getFeaturePanelRadius,
} from "@/styles/border";
import {
  getSectionSubtitleTypography,
  getSectionTitleTypography,
  getResponsiveTitleTypography,
} from "@/styles/typography";
import type {
  CliFeaturePageCopy,
  CliFeatureCommandItemCopy,
} from "@/types/cliFeature";

import { TerminalLine, WindowDots } from "./CliShared";


export interface CliCommandsProps {
  cliFeature: CliFeaturePageCopy;
  commandItems: CliFeatureCommandItemCopy[];
  activeCommand: CliFeatureCommandItemCopy;

  setActiveCommandIndex: (index: number) => void;
  commandsInView: boolean;
  setCommandsPaused: (paused: boolean) => void;
  viewportWidth: number;
  isPhone: boolean;
  isTablet: boolean;
  isLightTheme: boolean;
  useStackedCommands: boolean;
  commandPanelColumns: string;
  panelSurface: string;
  softPanelSurface: string;
  terminalPanelBackground: string;
  terminalPanelShadow: string;
  terminalHeaderBorder: string;
  commandIconMap: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>>;
  TerminalLine: typeof TerminalLine;
  WindowDots: typeof WindowDots;
  commandsRef: React.RefObject<HTMLElement | null>;

  sectionGap: number;
}

export function CliCommands({
  cliFeature,
  commandItems,
  activeCommand: activeCommandProp,
  setActiveCommandIndex,
  commandsInView,
  setCommandsPaused,
  viewportWidth,
  isPhone,
  isTablet,
  isLightTheme,
  useStackedCommands,
  commandPanelColumns,
  panelSurface,
  softPanelSurface,
  terminalPanelBackground,
  terminalPanelShadow,
  terminalHeaderBorder,
  commandIconMap,
  TerminalLine,
  WindowDots,
  commandsRef,
  sectionGap,
}: CliCommandsProps) {
  const activeCommand = activeCommandProp ?? commandItems[0];

  if (!activeCommand) {
    return null;
  }

  return (
    <section
      ref={commandsRef}
      style={{
        marginTop: sectionGap,
      }}
    >
      <div
        className={`${commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} text-center max-w-190 mx-auto`}
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
        <h2
          className="m-0 text-content type-title weight-black"
          style={{
            ...getSectionTitleTypography(viewportWidth),
          }}
        >
          <span className="block">
            <LocalizedText text={cliFeature.commands.titleLineOne} />
          </span>
          <span
            className="block bg-brand-gradient"
            style={{
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            <LocalizedText text={cliFeature.commands.titleLineTwo} />
          </span>
        </h2>

        <p
          className="max-w-160 text-muted type-subtitle"
          style={{
            ...getSectionSubtitleTypography(viewportWidth),
            margin: "16px auto 0",
          }}
        >
          <LocalizedText text={cliFeature.commands.description} />
        </p>
      </div>

      <div
        className="grid items-stretch"
        style={{
          marginTop: isPhone ? 28 : 38,
          gridTemplateColumns: commandPanelColumns,
          gap: isPhone ? 18 : isTablet ? 22 : 28,
        }}
        onMouseEnter={() => {
          setCommandsPaused(true);
        }}
        onMouseLeave={() => {
          setCommandsPaused(false);
        }}
      >
        <div
          className={`${commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} h-full`}
          style={{
            ["--cli-feature-delay" as string]: "120ms",
          }}
        >
          <div
            className="relative h-full grid gap-2.5 content-start"
            style={{
              borderRadius: getFeaturePanelRadius(viewportWidth),
              border: createGlassBorder(0.14),
              background: softPanelSurface,
              boxShadow: createGlassShadow(0.08),
              padding: isPhone ? "14px" : "16px",
            }}
          >
            {!useStackedCommands ? (
              <span
                className="absolute left-7 top-5.5 bottom-5.5 w-px rounded-full"
                aria-hidden="true"
                style={{
                  background: withThemeOpacity("text", 0.12),
                }}
              />
            ) : null}
            {commandItems.map((item) => {
              const Icon = commandIconMap[item.key];
              const isActive = activeCommand?.key === item.key;

              return (
                <button
                  key={item.key}
                  type="button"
                  className={`cli-feature-command-nav-item${isActive ? " is-active" : ""}`}
                  onClick={() => {
                    setActiveCommandIndex(
                      commandItems.findIndex(
                        (entry) => entry.key === item.key,
                      ),
                    );
                  }}
                  style={{
                    position: "relative",
                    width: "100%",
                    display: "grid",
                    gridTemplateColumns: "auto minmax(0, 1fr)",
                    alignItems: "center",
                    gap: isPhone ? 12 : 14,
                    padding: isPhone ? "12px 14px" : "14px 16px",
                    paddingLeft: useStackedCommands
                      ? isPhone
                        ? 14
                        : 16
                      : 24,
                    textAlign: "left",
                    borderRadius: borderRadius.lg,
                    border: `1px solid ${isActive ? withThemeOpacity("text", 0.08) : "transparent"}`,
                    background: isActive
                      ? isLightTheme
                        ? "linear-gradient(180deg, rgb(255 255 255 / .94) 0%, rgb(248 245 239 / .9) 100%)"
                        : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`
                      : "transparent",
                    color: themeColors.text,
                    boxShadow: isActive
                      ? `0 14px 24px ${withThemeOpacity("shadow", 0.08)}`
                      : "none",
                    cursor: "pointer",
                    overflow: "hidden",
                  }}
                >
                  {!useStackedCommands ? (
                    <span
                      className="absolute left-6.75 w-0.75 rounded-full"
                      aria-hidden="true"
                      style={{
                        top: "50%",
                        height: isActive ? 34 : 0,
                        background: item.accent,
                        boxShadow: isActive
                          ? `0 0 0 5px ${item.accent}12`
                          : "none",
                        transform: "translate(-50%, -50%)",
                        transition:
                          "height .24s cubic-bezier(.22, 1, .36, 1), box-shadow .24s ease, background .24s ease",
                      }}
                    />
                  ) : null}
                  <span
                    className="w-10.5 h-10.5 rounded-3.5 grid"
                    style={{
                      borderRadius: getFeatureIconRadius(viewportWidth),
                      flexShrink: 0,
                      placeItems: "center",
                      background: isActive
                        ? `${item.accent}12`
                        : "transparent",
                      border: `1px solid ${item.accent}70`,
                      color: item.accent,
                    }}
                  >
                    <Icon size={17} strokeWidth={2.1} />
                  </span>
                  <span className="min-w-0 grid gap-0.5">
                    <span
                      className="text-content type-body-strong weight-bold lowercase"
                      style={{
                        fontSize: isPhone ? 14 : 15,
                        lineHeight: 1.25,
                      }}
                    >
                      <LocalizedText text={item.label} />
                    </span>
                    <span
                      className="text-muted type-body-sm overflow-hidden"
                      style={{
                        fontSize: isPhone ? 12.5 : 13,
                        lineHeight: 1.35,
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <LocalizedText text={item.navSummary} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`${commandsInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} h-full`}
          style={{
            ["--cli-feature-delay" as string]: "180ms",
          }}
        >
          <div
            className="cli-feature-command-detail-card h-full"
            style={{
              borderRadius: getFeaturePanelRadius(viewportWidth),
              border: createGlassBorder(0.14),
              background: panelSurface,
              boxShadow: createGlassShadow(0.12),
              padding: isPhone ? "18px" : isTablet ? "22px" : "24px 26px",
            }}
          >
            <div
              key={activeCommand.key}
              className="cli-feature-command-content-swap relative z-1 grid gap-4.5"
            >
              <div
                className="flex items-start justify-between gap-3.5"
                style={{
                  flexWrap: isPhone ? "wrap" : "nowrap",
                }}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className="rounded-4.5 grid"
                    style={{
                      width: isPhone ? 48 : 54,
                      height: isPhone ? 48 : 54,
                      borderRadius: getFeatureIconRadius(viewportWidth),
                      placeItems: "center",
                      background: `${activeCommand.accent}18`,
                      border: `1px solid ${activeCommand.accent}30`,
                      color: activeCommand.accent,
                      flexShrink: 0,
                    }}
                  >
                    {(() => {
                      const Icon = commandIconMap[activeCommand.key];
                      return (
                        <Icon
                          size={isPhone ? 20 : 22}
                          strokeWidth={2.1}
                        />
                      );
                    })()}
                  </span>
                  <div className="min-w-0">
                    <div
                      className="text-content type-title weight-black"
                      style={{
                        ...getResponsiveTitleTypography(viewportWidth, {
                          fontSize: {
                            phone: 28,
                            tablet: 32,
                            desktop: 38,
                          },
                          lineHeight: {
                            default: 1.08,
                          },
                          letterSpacing: "-0.04em",
                        }),
                        textWrap: "balance",
                      }}
                    >
                      <LocalizedText text={activeCommand.title} />
                    </div>
                    <p
                      className="max-w-155 text-muted type-card-description"
                      style={{
                        margin: "12px 0 0",
                        lineHeight: 1.66,
                      }}
                    >
                      <LocalizedText text={activeCommand.description} />
                    </p>
                  </div>
                </div>

                <div
                  className="rounded-full type-caption weight-bold max-w-full overflow-hidden"
                  style={{
                    padding: "7px 11px",
                    border: `1px solid ${activeCommand.accent}24`,
                    background: `${activeCommand.accent}10`,
                    color: activeCommand.accent,
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  <LocalizedText text={activeCommand.command} />
                </div>
              </div>

              <div
                className="cli-feature-shell-window rounded-6 overflow-hidden"
                style={{
                  borderRadius: getFeaturePanelRadius(viewportWidth),
                  border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                  background: terminalPanelBackground,
                  boxShadow: terminalPanelShadow,
                }}
              >
                <div
                  className="cli-feature-shell-window-head flex items-center justify-between gap-3"
                  style={{
                    padding: isPhone ? "14px 16px" : "16px 20px",
                    borderBottom: terminalHeaderBorder,
                  }}
                >
                  <div className="flex items-center gap-3">
                    <WindowDots />
                    <span
                      lang="en"
                      className="cli-feature-shell-window-title type-body weight-semibold"
                      style={{
                        color: "rgb(255 255 255 / .84)",
                        fontSize: isPhone ? 12 : 13,
                      }}
                    >
                      <LocalizedText text={activeCommand.terminalLabel} />
                    </span>
                  </div>
                  <span
                    className="cli-feature-shell-window-meta type-caption"
                    style={{
                      color: "rgb(255 255 255 / .56)",
                      fontFamily:
                        "var(--font-body-latin), Arial, Helvetica, sans-serif",
                    }}
                  >
                    <LocalizedText text={activeCommand.command} />
                  </span>
                </div>

                <div
                  className="grid gap-1.25"
                  lang="en"
                  style={{
                    padding: isPhone ? "16px" : "18px 20px",
                  }}
                >
                  {activeCommand.terminalLines.map((line: string, index: number) => (
                    <TerminalLine
                      key={`${activeCommand.key}-${line}-${index}`}
                      line={line}
                      isPhone={isPhone}
                      showCursor={
                        index === activeCommand.terminalLines.length - 1
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                {activeCommand.tags.map((tag: string) => (
                  <span
                    key={`${activeCommand.key}-${tag}`}
                    className="cli-feature-command-chip rounded-full text-muted type-caption weight-medium"
                    style={{
                      padding: "6px 10px",
                      border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: withThemeOpacity("surface", 0.32),
                    }}
                  >
                    <LocalizedText text={tag} />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
