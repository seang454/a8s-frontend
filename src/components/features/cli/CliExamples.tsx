"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  withThemeOpacity,
  withBrandOpacity,
  createGlassBorder,
  createGlassShadow,
} from "@/styles/colors";
import {
  getFeaturePanelRadius,
} from "@/styles/border";
import type { CliFeaturePageCopy } from "@/types/cliFeature";

import { TerminalLine, WindowDots, CliSectionHeading } from "./CliShared";
import { themeColors as themeColorsConstant } from "@/styles/colors";


export interface CliExamplesProps {
  cliFeature: CliFeaturePageCopy;
  examplesInView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  isTablet: boolean;
  panelSurface: string;
  terminalPanelBackground: string;
  terminalPanelShadow: string;
  terminalHeaderBorder: string;
  TerminalLine: typeof TerminalLine;
  WindowDots: typeof WindowDots;
  CliSectionHeading: typeof CliSectionHeading;
  examplesRef: React.RefObject<HTMLElement | null>;
  sectionGap: number;
  themeColors: typeof themeColorsConstant;

}

export function CliExamples({
  cliFeature,
  examplesInView,
  viewportWidth,
  isPhone,
  isTablet,
  panelSurface,
  terminalPanelBackground,
  terminalPanelShadow,
  terminalHeaderBorder,
  TerminalLine,
  WindowDots,
  CliSectionHeading,
  examplesRef,
  sectionGap,
  themeColors,
}: CliExamplesProps) {
  return (
    <section
      ref={examplesRef}
      style={{
        marginTop: sectionGap,
      }}
    >
      <div
        className={
          examplesInView
            ? "cli-feature-reveal is-visible"
            : "cli-feature-reveal"
        }
        style={{
          ["--cli-feature-delay" as string]: "40ms",
        }}
      >
        <CliSectionHeading
          titleLineOne={cliFeature.examples.titleLineOne}
          titleLineTwo={cliFeature.examples.titleLineTwo}
          description={cliFeature.examples.description}
          viewportWidth={viewportWidth}
          themeText={themeColors.text}
          themeTextMuted={themeColors.textMuted}
        />
      </div>

      <div
        className="grid"
        style={{
          marginTop: isPhone ? 28 : 38,
          gap: isPhone ? 18 : 22,
        }}
      >
        <div
          className={`${examplesInView ? "cli-feature-reveal is-visible" : "cli-feature-reveal"} flex flex-wrap justify-center gap-3`}
          style={{
            ["--cli-feature-delay" as string]: "120ms",
          }}
        >
          {cliFeature.examples.chips.map((chip: string, index: number) => (
            <div
              key={chip}
              className="cli-feature-command-chip inline-flex items-center gap-2.5 rounded-full text-muted type-caption weight-semibold"
              style={{
                padding: "10px 14px",
                border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                background: withThemeOpacity("surface", 0.5),
              }}
            >
              <span
                className="w-6 h-6 rounded-full grid text-primary weight-bold"
                style={{
                  placeItems: "center",
                  background: withBrandOpacity("primary", 0.12),
                  fontSize: 16,
                }}
              >
                {index + 1}
              </span>
              <LocalizedText text={chip} />
            </div>
          ))}
        </div>

        <div
          className={
            examplesInView
              ? "cli-feature-reveal is-visible"
              : "cli-feature-reveal"
          }
          style={{
            ["--cli-feature-delay" as string]: "180ms",
            animationDelay: ".9s",
          }}
        >
          <div
            className="cli-feature-command-detail-card cli-feature-floating"
            style={{
              borderRadius: getFeaturePanelRadius(viewportWidth),
              border: createGlassBorder(0.14),
              background: panelSurface,
              boxShadow: createGlassShadow(0.12),
              padding: isPhone ? "18px" : isTablet ? "22px" : "24px 26px",
              animationDelay: "1.1s",
            }}
          >
            <div
              className="mb-4.5 text-muted type-body"
              style={{
                fontSize: isPhone ? 14.5 : 15.5,
                lineHeight: 1.66,
              }}
            >
              <LocalizedText text={cliFeature.examples.helperText} />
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
                    <LocalizedText
                      text={cliFeature.examples.terminalTitle}
                    />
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
                  a8s cli
                </span>
              </div>

              <div
                className="grid gap-1.25"
                lang="en"
                style={{
                  padding: isPhone ? "16px" : "18px 20px",
                }}
              >
                {cliFeature.examples.lines.map((line: string, index: number) => (
                  <TerminalLine
                    key={`${line}-${index}`}
                    line={line}
                    isPhone={isPhone}
                    showCursor={
                      index === cliFeature.examples.lines.length - 1
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
