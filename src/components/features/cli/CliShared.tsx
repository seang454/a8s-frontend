"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { themeColors } from "@/styles/colors";
import { fontWeights, getSectionSubtitleTypography, getSectionTitleTypography } from "@/styles/typography";

export function WindowDots() {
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

export function TerminalLine({
  line,
  showCursor = false,
  isPhone = false,
  delayMs = 0,
}: {
  line: string;
  showCursor?: boolean;
  isPhone?: boolean;
  delayMs?: number;
}) {
  if (line === "__SPACER__") {
    return (
      <div
        aria-hidden="true"
        className="cli-feature-terminal-spacer cli-feature-terminal-line-reveal"
        style={{
          minHeight: isPhone ? 54 : 118,
          ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        }}
      />
    );
  }

  if (line === "__DIVIDER__") {
    return (
      <div
        aria-hidden="true"
        className="cli-feature-terminal-divider cli-feature-terminal-line-reveal"
        style={{
          ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        }}
      />
    );
  }

  const isPrompt = line.startsWith("A8S >") || line.startsWith("$ ");
  const isVersionBanner = line.startsWith("Autonomous CLI v");
  const isSuccess =
    line.startsWith("Deployment successful") ||
    line.includes("connected") ||
    line.includes("successful");
  const isSectionHeading = line === "Tips:" || line === "Commands:";
  const isInfoSummary =
    line.startsWith("Autonomous CLI") ||
    line.startsWith("Environment") ||
    line.startsWith("User") ||
    line.startsWith("Cluster");
  const isProgressLine = line.startsWith("Progress:");
  const lineClassName = [
    "cli-feature-terminal-line",
    "cli-feature-terminal-line-reveal",
    "type-body-sm",
    isPrompt ? "is-prompt" : "",
    isSuccess ? "is-success" : "",
    isProgressLine ? "is-progress" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const tone = isPrompt
    ? "#48d3d2"
    : isVersionBanner
      ? "#7fc95a"
      : isSuccess
        ? "#9bd26b"
        : isSectionHeading
          ? "#d0a33a"
          : isInfoSummary
            ? "#b3b8c4"
            : themeColors.textSoft;
  const fontWeight =
    isPrompt || isSectionHeading ? fontWeights.bold : fontWeights.medium;

  return (
    <div
      className={lineClassName}
      style={{
        ["--cli-feature-line-delay" as string]: `${delayMs}ms`,
        color: tone,
        fontSize: isPhone ? 11.5 : 13,
        lineHeight: isPhone ? 1.54 : 1.58,
        fontWeight,
      }}
    >
      <span className="cli-feature-terminal-line-text" lang="en">
        {line}
      </span>
      {showCursor ? <span className="cli-feature-terminal-cursor" /> : null}
      {isProgressLine ? (
        <span
          className="cli-feature-terminal-progress-track"
          aria-hidden="true"
        >
          <span className="cli-feature-terminal-progress-fill" />
        </span>
      ) : null}
    </div>
  );
}

export function CliSectionHeading({
  titleLineOne,
  titleLineTwo,
  description,
  viewportWidth,
  themeText,
  themeTextMuted,
}: {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  viewportWidth: number;
  themeText: string;
  themeTextMuted: string;
}) {
  return (
    <div className="text-center max-w-190 mx-auto">
      <h2
        className="m-0 type-title weight-black"
        style={{
          ...getSectionTitleTypography(viewportWidth),
          color: themeText,
        }}
      >
        <span className="block">
          <LocalizedText text={titleLineOne} />
        </span>
        <span
          className="block bg-brand-gradient"
          style={{
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          <LocalizedText text={titleLineTwo} />
        </span>
      </h2>

      <p
        className="max-w-170 type-subtitle"
        style={{
          ...getSectionSubtitleTypography(viewportWidth),
          margin: "16px auto 0",
          color: themeTextMuted,
        }}
      >
        <LocalizedText text={description} />
      </p>
    </div>
  );
}
