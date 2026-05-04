"use client";

import { LocalizedText } from "@/components/LocalizedText";
import {
  brandColors,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  withBrandOpacity,
} from "@/styles/colors";
import {
  borderRadius,
  getFeatureCardRadius,
  getFeatureIconRadius,
} from "@/styles/border";
import {
  getResponsiveTitleTypography,
} from "@/styles/typography";
import { WindowDots } from "./MonitorShared";
import type {
  MonitorFeaturePageCopy,
  SectionRef,
  SectionTypography,
} from "@/components/features/FeatureComponentTypes";

export interface MonitorLogsProps {
  monitorFeature: MonitorFeaturePageCopy;
  monitorFeatureLogLines: readonly string[] | string[];
  logsInView: boolean;
  visibleLogCount: number;
  viewportWidth: number;
  isDarkTheme: boolean;
  isPhone: boolean;
  heroSectionMaxWidth: string;
  sectionSeparation: number;
  sectionTitleTypography: SectionTypography;
  sectionSubtitleTypography: SectionTypography;
  logStreamRef: SectionRef<HTMLPreElement>;
  logsRef: SectionRef<HTMLDivElement>;
}

function MonitorLogWindow({
  logStreamRef,
  visibleLogCount,
  title,
  streamLabel,
  isDarkTheme,
  className,
  revealDelay,
  monitorFeatureLogLines,
}: {
  logStreamRef: SectionRef<HTMLPreElement>;
  visibleLogCount: number;
  title: string;
  streamLabel: string;
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
  monitorFeatureLogLines: readonly string[] | string[];
}) {
  return (
    <div
      className={`monitor-log-window${className ? ` ${className}` : ""}`}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        borderRadius: borderRadius.xxl,
        border: createGlassBorder(isDarkTheme ? 0.16 : 0.12),
        background:
          "linear-gradient(180deg, rgba(16, 16, 19, 0.98) 0%, rgba(10, 10, 13, 0.94) 100%)",
        boxShadow: isDarkTheme
          ? "0 20px 48px rgba(0,0,0,0.14)"
          : "0 20px 48px rgba(94, 64, 33, 0.12)",
        padding: "18px 18px 16px",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-3">
          <WindowDots />
          <span
            className="type-body weight-semibold"
            style={{
              color: "#ffffff",
              fontSize: 13,
            }}
          >
            <LocalizedText text={title} />
          </span>
        </div>
        <span
          className="rounded-full type-body weight-semibold"
          style={{
            padding: "5px 10px",
            background: "rgba(255,106,34,0.14)",
            border: "1px solid rgba(255,106,34,0.24)",
            color: "#fdba74",
            fontSize: 11.5,
          }}
        >
          <LocalizedText text={streamLabel} />
        </span>
      </div>

      <pre
        ref={logStreamRef}
        className="monitor-log-stream m-0 min-h-0 overflow-y-auto overflow-x-auto"
        style={{
          borderRadius: borderRadius.xl,
          flex: 1,
          padding: "14px 14px 16px",
          border: isDarkTheme
            ? "1px solid rgba(255,255,255,0.08)"
            : "1px solid rgba(255,106,34,0.08)",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)",
          fontFamily: "var(--font-geist-mono), var(--font-mono), monospace",
          fontSize: 12,
          lineHeight: 1.7,
          whiteSpace: "pre-wrap",
        }}
      >
        <code>
          {monitorFeatureLogLines
            .slice(0, visibleLogCount)
            .map((line: string, index: number, visibleLines: string[]) => (
              <span
                key={`${line}-${index}`}
                className={
                  index === visibleLines.length - 1
                    ? "monitor-log-line monitor-log-line-latest"
                    : "monitor-log-line"
                }
                style={{
                  color: line.includes("level=warn")
                    ? "#fdba74"
                    : line.includes("alertmanager")
                      ? "#fda4af"
                      : line.includes("component=query")
                        ? "#c4b5fd"
                        : line.includes("scrape_pool")
                          ? "#93c5fd"
                          : line.includes("server ready") ||
                              line.includes("target healthy")
                            ? "#4ade80"
                            : "rgba(255,255,255,0.78)",
                }}
              >
                {line}
                {index === visibleLines.length - 1 ? (
                  <span className="monitor-log-caret" aria-hidden="true">
                    ▍
                  </span>
                ) : null}
                {index < visibleLines.length - 1 ? "\n" : ""}
              </span>
            ))}
        </code>
      </pre>
    </div>
  );
}

export function MonitorLogs({
  monitorFeature,
  monitorFeatureLogLines,
  logsInView,
  visibleLogCount,
  viewportWidth,
  isDarkTheme,
  isPhone,
  heroSectionMaxWidth,
  sectionSeparation,
  sectionTitleTypography,
  sectionSubtitleTypography,
  logStreamRef,
  logsRef,
}: MonitorLogsProps) {
  return (
    <section
      ref={logsRef}
      className={`${logsInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"} relative mx-auto`}
      style={{
        ["--monitor-reveal-delay" as string]: "90ms",
        width: heroSectionMaxWidth,
        paddingTop: sectionSeparation,
        paddingBottom: isPhone ? 104 : 132,
      }}
    >
      <div
        className="monitor-stage-rise max-w-190 text-center"
        style={{
          ["--monitor-item-delay" as string]: "90ms",
          margin: "0 auto 38px",
        }}
      >
        <p className="m-0 text-primary type-eyebrow mb-3">
          <LocalizedText text={monitorFeature.logs.eyebrow} />
        </p>
        <h2
          className="m-0 text-content type-title"
          style={{
            ...sectionTitleTypography,
            textWrap: "balance",
          }}
        >
          <LocalizedText text={monitorFeature.logs.title} />
        </h2>
        <p
          className="max-w-180 text-muted type-subtitle"
          style={{
            ...sectionSubtitleTypography,
            margin: "16px auto 0",
          }}
        >
          <LocalizedText text={monitorFeature.logs.description} />
        </p>
      </div>

      <div className="monitor-log-shell">
        <div
          className="monitor-log-info-card monitor-stage-rise flex flex-col justify-center h-full"
          style={{
            ["--monitor-item-delay" as string]: "150ms",
            borderRadius: getFeatureCardRadius(viewportWidth),
            border: createGlassBorder(0.12),
            background: createGlassSurface({
              angle: 152,
              strongOpacity: isDarkTheme ? 0.82 : 0.9,
              surfaceOpacity: isDarkTheme ? 0.7 : 0.82,
              accentOpacity: 0.06,
            }),
            boxShadow: createGlassShadow(0.08),
            padding: isPhone ? "22px 20px" : "26px 24px",
          }}
        >
          <div
            className="w-14 h-14 text-primary inline-flex items-center justify-center mb-4.5"
            style={{
              borderRadius: getFeatureIconRadius(viewportWidth),
              border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
              background: withBrandOpacity("primary", 0.12),
            }}
          >
            <span
              className="flex items-center justify-center w-full h-full"
              style={{ color: brandColors.primary }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <polyline points="13 2 13 9 20 9" />
              </svg>
            </span>
          </div>
          <h3
            className="m-0 text-content type-title"
            style={{
              ...getResponsiveTitleTypography(viewportWidth, {
                fontSize: {
                  desktop: 24,
                },
                lineHeight: {
                  default: 1.08,
                },
                letterSpacing: "-0.045em",
              }),
            }}
          >
            <LocalizedText text={monitorFeature.logs.infoTitle} />
          </h3>
          <div className="grid gap-3 mt-4.5">
            {monitorFeature.logs.points.map((point: string) => (
              <div className="flex items-start gap-3" key={point}>
                <span
                  className="w-2.25 h-2.25 rounded-full mt-2"
                  style={{
                    background: brandColors.primary,
                    boxShadow: `0 0 0 7px ${withBrandOpacity("primary", 0.1)}`,
                    flexShrink: 0,
                  }}
                />
                <p
                  className="m-0 text-muted type-body-lg"
                  style={{
                    fontSize: 15,
                    lineHeight: 1.62,
                  }}
                >
                  <LocalizedText text={point} />
                </p>
              </div>
            ))}
          </div>
        </div>

        <MonitorLogWindow
          className="monitor-stage-rise"
          isDarkTheme={isDarkTheme}
          logStreamRef={logStreamRef}
          revealDelay="220ms"
          streamLabel={monitorFeature.logs.streamLabel}
          title={monitorFeature.logs.windowTitle}
          visibleLogCount={visibleLogCount}
          monitorFeatureLogLines={monitorFeatureLogLines}
        />
      </div>
    </section>
  );
}
