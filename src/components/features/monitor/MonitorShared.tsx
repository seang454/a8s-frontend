"use client";

import { LocalizedText } from "@/components/LocalizedText";
import { GuideMascot } from "@/components/home";
import { borderRadius } from "@/styles/border";
import { themeColors, createGlassBorder, createGlassSurface, brandColors } from "@/styles/colors";
import { monitorPreviewAlertItems, monitorPreviewUptimeRows, monitorFeaturePrimaryChartSeries, monitorFeatureSecondaryChartSeries } from "@/data/monitorFeatureData";

export function buildLinePath(
  points: readonly number[],
  width: number,
  height: number,
  padding = 10,
) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  const range = max - min || 1;

  return points
    .map((point, index) => {
      const x =
        padding + (usableWidth * index) / Math.max(points.length - 1, 1);
      const y = padding + usableHeight - ((point - min) / range) * usableHeight;

      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
}

export function buildAreaPath(
  points: readonly number[],
  width: number,
  height: number,
  padding = 10,
) {
  const linePath = buildLinePath(points, width, height, padding);
  const usableWidth = width - padding * 2;
  const lastX = padding + usableWidth;

  return `${linePath} L ${lastX} ${height - padding} L ${padding} ${height - padding} Z`;
}

export function WindowDots() {
  return (
    <div className="inline-flex gap-1.5 items-center" aria-hidden="true">
      {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
        <span
          className="w-2 h-2 rounded-full inline-block"
          key={color}
          style={{
            background: color,
          }}
        />
      ))}
    </div>
  );
}

export function PrometheusLogo({ size = 26 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-label="Prometheus logo"
      role="img"
    >
      <path
        fill="#E6522C"
        d="M16 30c-2.506 0-4.539-1.674-4.539-3.739h9.077C20.539 28.325 18.507 30 16 30Z"
      />
      <path fill="#E6522C" d="M8.503 22.304h14.994v2.719H8.503z" />
      <path
        fill="#E6522C"
        d="M23.443 20.9H8.546a10.867 10.867 0 0 1-2.396-3.995c-.006-.033 1.861.381 3.185.679 0 0 .681.158 1.677.339a6.225 6.225 0 0 1-1.524-4c0-3.2 2.452-5.992 1.568-8.25.861.07 1.782 1.817 1.844 4.549a9.769 9.769 0 0 0 1.3-4.992c0-1.467.966-3.17 1.933-3.229-.862 1.42.223 2.638 1.188 5.658.362 1.134.316 3.044.595 4.254.093-2.515.525-6.184 2.12-7.45-.7 1.6.1 3.591.657 4.551a8.623 8.623 0 0 1 1.432 4.94 6.17 6.17 0 0 1-1.476 3.983c1.053-.2 1.781-.376 1.781-.376l3.421-.667A9.7 9.7 0 0 1 23.443 20.9Z"
      />
    </svg>
  );
}

export function GrafanaLogo({
  width = 24,
  height = 26,
}: {
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 256 279"
      width={width}
      height={height}
      aria-label="Grafana logo"
      role="img"
    >
      <defs>
        <linearGradient
          id="monitor-shared-grafana-gradient"
          x1="49.995%"
          x2="49.995%"
          y1="122.45%"
          y2="31.139%"
        >
          <stop offset="0%" stopColor="#FFF100" />
          <stop offset="100%" stopColor="#F05A28" />
        </linearGradient>
      </defs>
      <path
        fill="url(#monitor-shared-grafana-gradient)"
        d="M255.59 122.775c-.46-4.675-1.226-10.04-2.759-16.017a98.01 98.01 0 0 0-7.204-19.16 106.69 106.69 0 0 0-13.412-20.54c-2.222-2.681-4.675-5.287-7.28-7.816 3.908-15.558-4.752-29.046-4.752-29.046-14.945-.92-24.448 4.675-27.973 7.204-.613-.23-1.15-.537-1.763-.767-2.529-.996-5.135-1.992-7.894-2.835a130.374 130.374 0 0 0-8.277-2.3c-2.835-.69-5.67-1.226-8.583-1.686-.537-.076-.996-.153-1.533-.23C157.646 8.738 138.946 0 138.946 0c-20.922 13.258-24.831 31.805-24.831 31.805s-.077.383-.23 1.073c-1.15.307-2.299.69-3.449.996-1.609.46-3.218 1.073-4.751 1.686a123.11 123.11 0 0 0-4.752 1.916 117.205 117.205 0 0 0-9.35 4.599c-2.989 1.686-5.9 3.525-8.737 5.441l-.766-.307c-28.97-11.036-54.643 2.223-54.643 2.223-2.376 30.809 11.572 50.198 14.331 53.724-.69 1.916-1.303 3.832-1.916 5.748-2.146 6.974-3.755 14.101-4.751 21.535-.154 1.073-.307 2.146-.384 3.219C7.894 146.916 0 173.97 0 173.97c22.302 25.674 48.359 27.283 48.359 27.283l.077-.076c3.295 5.9 7.127 11.495 11.419 16.783a111.904 111.904 0 0 0 5.671 6.362c-8.124 23.298 1.15 42.61 1.15 42.61 24.83.92 41.155-10.882 44.603-13.564a84.473 84.473 0 0 0 7.511 2.222 109.703 109.703 0 0 0 23.298 3.449c1.916.076 3.909.153 5.825.076H150.672l1.226-.076v.076c11.726 16.708 32.265 19.084 32.265 19.084 14.638-15.405 15.48-30.733 15.48-34.028v-1.38c3.066-2.145 5.979-4.445 8.738-6.974 5.824-5.288 10.959-11.342 15.25-17.857l1.15-1.839c16.554.92 28.28-10.27 28.28-10.27-2.759-17.243-12.569-25.673-14.638-27.283l-.766-.536c.076-1.073.153-2.07.23-3.142.153-1.84.153-3.756.153-5.595v-2.913l-.153-2.989c-.307-1.916-.613-3.756-1.073-5.672-1.763-7.433-4.675-14.484-8.43-20.845a70.373 70.373 0 0 0-14.025-16.707c-5.365-4.752-11.42-8.584-17.704-11.42-6.36-2.835-12.952-4.675-19.543-5.518-3.295-.46-6.59-.613-9.886-.536h-2.453l-1.226.077c-.46 0-.92.076-1.303.076a51.958 51.958 0 0 0-4.981.69c-6.591 1.226-12.799 3.602-18.24 6.897-5.441 3.296-10.193 7.358-14.025 11.956a54.7 54.7 0 0 0-8.89 15.021 52.857 52.857 0 0 0-3.525 16.094c-.077 1.303-.077 2.683-.077 3.986v.996l.077 1.073c.076.613.076 1.303.153 1.916.23 2.682.766 5.288 1.456 7.74 1.456 4.982 3.755 9.503 6.59 13.335 2.836 3.832 6.285 6.975 9.887 9.504 3.602 2.452 7.51 4.215 11.343 5.364 3.832 1.15 7.664 1.61 11.266 1.61H154.58l1.073-.077c.383 0 .766-.077 1.15-.077l.383-.077c.23 0 .46-.076.69-.076.46-.077.843-.154 1.303-.23.46-.077.843-.154 1.226-.307.843-.153 1.61-.46 2.376-.69 1.533-.536 3.066-1.15 4.368-1.839 1.38-.69 2.606-1.533 3.832-2.3.307-.23.69-.459.997-.766 1.226-.996 1.456-2.835.46-4.061-.844-1.073-2.376-1.38-3.603-.69l-.92.46a24.914 24.914 0 0 1-3.295 1.38c-1.15.382-2.375.689-3.602.919-.613.076-1.226.153-1.916.23-.306 0-.613.076-.996.076h-1.84l-1.149-.076c-.153 0-.383 0-.536-.077-.383-.077-.69-.077-1.073-.153-2.836-.383-5.671-1.226-8.354-2.453a29.275 29.275 0 0 1-7.74-5.058c-2.376-2.146-4.445-4.675-6.055-7.587-1.61-2.912-2.759-6.131-3.295-9.503-.23-1.686-.383-3.449-.307-5.135 0-.46.077-.92.077-1.38v-.613c0-.23.077-.46.077-.69.076-.919.23-1.839.383-2.758 1.303-7.358 4.981-14.562 10.653-20.003 1.456-1.38 2.988-2.606 4.598-3.755a31.705 31.705 0 0 1 5.211-2.99 35.739 35.739 0 0 1 5.672-2.068c1.915-.537 3.908-.844 5.977-1.073.997-.077 1.993-.154 3.066-.154h2.376l.843.077c2.222.153 4.368.46 6.514.996 4.292.92 8.507 2.53 12.415 4.675 7.818 4.369 14.485 11.113 18.547 19.237 2.07 4.061 3.525 8.43 4.215 12.951.153 1.15.307 2.3.383 3.45l.077.842.077.843v3.296c0 .536-.077 1.456-.077 1.992-.077 1.227-.23 2.53-.383 3.756s-.383 2.452-.613 3.678a49.548 49.548 0 0 1-.843 3.602 64.129 64.129 0 0 1-2.3 7.128 62.417 62.417 0 0 1-7.204 13.105c-5.9 8.124-13.948 14.715-23.144 18.93-4.599 2.069-9.427 3.602-14.408 4.368-2.453.46-4.982.69-7.511.766h-3.832a36.08 36.08 0 0 1-4.062-.23c-5.365-.383-10.653-1.379-15.864-2.835-5.135-1.456-10.116-3.525-14.868-5.978-9.427-5.058-17.933-11.956-24.524-20.31a79.015 79.015 0 0 1-8.584-13.334 79.197 79.197 0 0 1-5.671-14.638c-1.38-5.058-2.223-10.193-2.606-15.405l-.077-.996v-6.821c.077-2.529.307-5.211.614-7.817.306-2.606.766-5.288 1.302-7.894.537-2.605 1.15-5.211 1.916-7.817a102.856 102.856 0 0 1 5.442-14.791c4.368-9.35 10.04-17.704 16.86-24.371 1.686-1.686 3.449-3.22 5.288-4.752a78.196 78.196 0 0 1 5.748-4.138c1.916-1.303 3.985-2.453 6.055-3.526a39.773 39.773 0 0 1 3.142-1.533l3.219-1.379c2.146-.92 4.368-1.686 6.667-2.376.537-.153 1.15-.306 1.686-.536.537-.154 1.15-.307 1.686-.46 1.15-.307 2.3-.613 3.45-.843.536-.153 1.149-.23 1.762-.383.613-.154 1.15-.23 1.763-.384.613-.076 1.15-.23 1.762-.306l.843-.153.92-.154c.613-.076 1.15-.153 1.763-.23.69-.076 1.302-.153 1.992-.23.537-.076 1.456-.153 1.993-.23.383-.076.843-.076 1.226-.153l.843-.076.383-.077h.46c.69-.077 1.303-.077 1.993-.153l.996-.077h.767c.536 0 1.149-.076 1.685-.076a98.944 98.944 0 0 1 6.745 0c4.445.153 8.813.69 13.028 1.456 8.507 1.61 16.478 4.291 23.758 7.893 7.28 3.526 13.719 7.894 19.39 12.646.383.306.69.613 1.073.92.306.306.69.613.996.92.69.612 1.303 1.225 1.993 1.838.69.614 1.303 1.227 1.916 1.84a44.302 44.302 0 0 1 1.839 1.916c2.376 2.529 4.598 5.058 6.59 7.664a98.897 98.897 0 0 1 9.734 15.25l.46.92.46.92c.306.613.613 1.226.843 1.84.306.613.536 1.149.843 1.762.23.613.536 1.15.766 1.763.92 2.299 1.84 4.521 2.53 6.59 1.149 3.373 1.992 6.362 2.682 8.967a2.043 2.043 0 0 0 2.299 1.61c1.15-.077 1.992-.996 1.992-2.146.077-2.759 0-6.054-.383-9.81Z"
      />
    </svg>
  );
}

export function MonitorSignalCard({
  title,
  subtitle,
  badge,
  accent,
  position,
  sparkline,
  isDarkTheme,
  className,
  revealDelay,
}: {
  title: string;
  subtitle: string;
  badge: string;
  accent: string;
  position: string;
  sparkline: readonly number[];
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
}) {
  const sparklineWidth = 160;
  const sparklineHeight = 36;

  return (
    <div
      className={`monitor-preview-mini-card${className ? ` ${className}` : ""}`}
      data-position={position}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        padding: "14px 20px 13px",
        minHeight: 94,
        borderRadius: borderRadius.lg,
        border: createGlassBorder(isDarkTheme ? 0.12 : 0.1),
        background: createGlassSurface({
          angle: 158,
          strongOpacity: isDarkTheme ? 0.76 : 0.95,
          surfaceOpacity: isDarkTheme ? 0.66 : 0.9,
          accentOpacity: 0.04,
        }),
        boxShadow: isDarkTheme
          ? "0 24px 46px rgba(0,0,0,0.2)"
          : "0 24px 44px rgba(127, 88, 45, 0.15)",
        maxWidth: 292,
        width: "100%",
      }}
    >
      <div className="flex justify-between gap-2.5 mb-2.5">
        <div className="grid gap-0.5">
          <div
            className="type-body weight-medium"
            style={{
              color: isDarkTheme ? "rgba(255,255,255,0.86)" : themeColors.text,
              fontSize: 16.5,
              fontFamily: "var(--font-mono), var(--font-body-latin), monospace",
            }}
          >
            {title}
            <span
              style={{
                color: isDarkTheme
                  ? "rgba(255,255,255,0.48)"
                  : themeColors.textMuted,
              }}
            >
              {" · "}
              {subtitle}
            </span>
          </div>
        </div>
        <span
          className="type-body weight-bold"
          style={{
            color: accent,
            fontSize: 16,
            whiteSpace: "nowrap",
          }}
        >
          {badge}
        </span>
      </div>

      <svg
        className="w-full h-9.5 overflow-visible"
        aria-hidden="true"
        viewBox={`0 0 ${sparklineWidth} ${sparklineHeight}`}
      >
        <path
          d={buildLinePath(sparkline, sparklineWidth, sparklineHeight, 8)}
          fill="none"
          stroke={accent}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="monitor-preview-sparkline"
        />
      </svg>
    </div>
  );
}

export function MonitorAlertPanel({
  isDarkTheme,
  className,
  revealDelay,
}: {
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
}) {
  return (
    <div
      className={`monitor-preview-alert-panel${className ? ` ${className}` : ""}`}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        borderRadius: borderRadius.xl,
        border: createGlassBorder(0.08),
        background: createGlassSurface({
          angle: 156,
          strongOpacity: isDarkTheme ? 0.78 : 0.97,
          surfaceOpacity: isDarkTheme ? 0.66 : 0.91,
          accentOpacity: 0.04,
        }),
        boxShadow: isDarkTheme
          ? "0 28px 54px rgba(0,0,0,0.22), -18px 0 28px rgba(0,0,0,0.08)"
          : "0 28px 54px rgba(127, 88, 45, 0.17), -18px 0 28px rgba(32, 24, 18, 0.06)",
        padding: "14px 18px 16px",
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <span
          className="text-content type-body weight-semibold"
          style={{
            fontSize: 16,
            fontFamily: "var(--font-mono), var(--font-body-latin), monospace",
          }}
        >
          Alerts · team-prod
        </span>
        <span
          className="rounded-full type-body weight-semibold"
          style={{
            padding: "4px 10px",
            background: "rgba(251, 113, 133, 0.12)",
            color: "#fb7185",
            fontSize: 16,
          }}
        >
          2 firing
        </span>
      </div>
      <div className="grid gap-3.5">
        {monitorPreviewAlertItems.map((item) => (
          <div
            className="grid gap-3"
            key={item.key}
            style={{
              gridTemplateColumns: "28px minmax(0, 1fr)",
            }}
          >
            <span
              className="w-7 h-7 inline-flex items-center justify-center weight-bold"
              style={{
                borderRadius: borderRadius.md,
                background: `${item.accent}14`,
                border: `1px solid ${item.accent}2f`,
                color: item.accent,
                fontSize: 16,
              }}
            >
              {item.status === "resolved" ? "✓" : "!"}
            </span>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2.5 mb-0.75">
                <span
                  className="text-content type-body weight-semibold"
                  style={{
                    fontSize: 16.5,
                  }}
                >
                  {item.title}
                </span>
                <span
                  className="text-muted type-body"
                  style={{
                    fontSize: 16.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.time}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 mb-1">
                <span
                  className="type-body weight-bold uppercase"
                  style={{
                    color: item.accent,
                    fontSize: 16,
                  }}
                >
                  {item.statusLabel}
                </span>
              </div>
              <p
                className="m-0 text-muted type-body"
                style={{
                  fontSize: 16.5,
                  lineHeight: 1.5,
                }}
              >
                {item.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonitorUptimePanel({
  isDarkTheme,
  className,
  revealDelay,
}: {
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
}) {
  return (
    <div
      className={`monitor-preview-uptime-panel${className ? ` ${className}` : ""}`}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        borderRadius: borderRadius.xxl,
        border: createGlassBorder(0.08),
        background: createGlassSurface({
          angle: 156,
          strongOpacity: isDarkTheme ? 0.78 : 0.97,
          surfaceOpacity: isDarkTheme ? 0.66 : 0.91,
          accentOpacity: 0.04,
        }),
        boxShadow: isDarkTheme
          ? "0 30px 56px rgba(0,0,0,0.22), -18px 0 28px rgba(0,0,0,0.1)"
          : "0 30px 56px rgba(127, 88, 45, 0.17), -18px 0 28px rgba(32, 24, 18, 0.06)",
        padding: "0 0 12px",
      }}
    >
      <div
        className="flex items-center justify-between gap-3"
        style={{
          margin: "0 0 10px",
          padding: "12px 18px",
          borderRadius: `${borderRadius.lg} ${borderRadius.lg} 0 0`,
          borderBottom: "1px solid rgba(96, 165, 250, 0.2)",
          background:
            "linear-gradient(180deg, rgba(96,165,250,0.08) 0%, rgba(96,165,250,0.02) 100%)",
        }}
      >
        <div
          className="text-content type-body weight-semibold"
          style={{
            fontSize: 16,
            fontFamily: "var(--font-mono), var(--font-body-latin), monospace",
          }}
        >
          Service Uptime · 90 days
        </div>
        <div
          className="type-body weight-bold"
          style={{
            color: "#22c55e",
            fontSize: 16,
          }}
        >
          99.98% avg
        </div>
      </div>

      <div
        className="grid gap-2.5"
        style={{
          padding: "0 18px",
        }}
      >
        {monitorPreviewUptimeRows.map(([service, value, accent]) => (
          <div
            className="grid items-center gap-2.5 text-muted type-body"
            key={service}
            style={{
              gridTemplateColumns: "12px minmax(0, 1fr) auto",
              fontSize: 16.5,
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{
                background: accent,
                boxShadow: `0 0 0 6px ${accent}18`,
              }}
            />
            <span>{service}</span>
            <span
              className="weight-semibold"
              style={{
                color: accent,
              }}
            >
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonitorPreviewDock({
  isDarkTheme,
  className,
  revealDelay,
}: {
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
}) {
  return (
    <div
      className={`monitor-preview-dock${className ? ` ${className}` : ""}`}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        display: "inline-flex",
        alignItems: "center",
        gap: 18,
        padding: "14px 24px",
        borderRadius: borderRadius.lg,
        border: createGlassBorder(0.08),
        background: createGlassSurface({
          angle: 156,
          strongOpacity: isDarkTheme ? 0.76 : 0.95,
          surfaceOpacity: isDarkTheme ? 0.62 : 0.88,
          accentOpacity: 0.03,
        }),
        boxShadow: isDarkTheme
          ? "0 24px 42px rgba(0,0,0,0.18)"
          : "0 24px 42px rgba(127, 88, 45, 0.14)",
      }}
    >
      <PrometheusLogo size={28} />
      <GrafanaLogo width={26} height={30} />
    </div>
  );
}

export function MonitorPreviewBoard({
  description,
  primaryMetricLabel,
  primaryMetricValue,
  secondaryMetricLabel,
  secondaryMetricValue,
  tertiaryMetricLabel,
  tertiaryMetricValue,
  responseChartLabel,
  isDarkTheme,
  className,
  revealDelay,
}: {
  description: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  tertiaryMetricLabel: string;
  tertiaryMetricValue: string;
  responseChartLabel: string;
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
}) {
  const chartWidth = 580;
  const chartHeight = 154;

  return (
    <div
      className={`monitor-preview-board${className ? ` ${className}` : ""}`}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        borderRadius: borderRadius.xxl,
        border: createGlassBorder(isDarkTheme ? 0.16 : 0.12),
        background: isDarkTheme
          ? "linear-gradient(180deg, rgba(20, 20, 24, 0.96) 0%, rgba(16, 16, 18, 0.92) 100%)"
          : "linear-gradient(180deg, rgba(255, 252, 248, 0.98) 0%, rgba(249, 242, 235, 0.96) 100%)",
        boxShadow: isDarkTheme
          ? "0 30px 60px rgba(0,0,0,0.24)"
          : "0 30px 58px rgba(94, 64, 33, 0.18)",
        padding: "16px 16px 18px",
        color: isDarkTheme ? "#ffffff" : themeColors.text,
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <WindowDots />
        <span
          className="type-body weight-medium"
          style={{
            color: isDarkTheme
              ? "rgba(255,255,255,0.78)"
              : themeColors.textMuted,
            fontSize: 16.5,
          }}
        >
          a8s.io / monitoring / team-prod
        </span>
        <span
          className="opacity-0 rounded-full"
          style={{
            padding: "5px 10px",
          }}
        >
          spacer
        </span>
      </div>

      <div className="grid gap-3">
        <div
          className="flex items-center justify-between gap-2.5"
          style={{
            padding: "8px 10px 0",
          }}
        >
          <span
            className="rounded-full type-body weight-semibold"
            style={{
              padding: "5px 10px",
              background: "rgba(34,197,94,0.14)",
              border: "1px solid rgba(34,197,94,0.24)",
              color: isDarkTheme ? "#86efac" : "#15803d",
              fontSize: 16.5,
            }}
          >
            Live · updates every 10s
          </span>
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: isDarkTheme
                ? "rgba(255,255,255,0.32)"
                : "rgba(22,163,74,0.42)",
            }}
          />
        </div>

        <div
          className="p-0 grid"
          style={{
            borderRadius: borderRadius.md,
            border: isDarkTheme
              ? "1px solid rgba(255,255,255,0.08)"
              : "1px solid rgba(255,106,34,0.08)",
            background: isDarkTheme
              ? "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)"
              : "linear-gradient(180deg, rgba(255,255,255,0.66) 0%, rgba(255,248,243,0.54) 100%)",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          }}
        >
          {[
            [primaryMetricLabel, primaryMetricValue, brandColors.primary],
            [secondaryMetricLabel, secondaryMetricValue, "#4ade80"],
            [tertiaryMetricLabel, tertiaryMetricValue, "#fb7185"],
            ["Req/s", "8,420", "#facc15"],
          ].map(([label, value, accent]) => (
            <div
              key={String(label)}
              style={{
                padding: "12px 14px",
                borderLeft:
                  label === primaryMetricLabel
                    ? "none"
                    : isDarkTheme
                      ? "1px solid rgba(255,255,255,0.07)"
                      : "1px solid rgba(255,106,34,0.07)",
              }}
            >
              <div
                className="type-body mb-1.75"
                style={{
                  color: isDarkTheme
                    ? "rgba(255,255,255,0.52)"
                    : themeColors.textMuted,
                  fontSize: 16.5,
                }}
              >
                <LocalizedText text={String(label)} />
              </div>
              <div
                className="type-body weight-bold"
                style={{
                  color: String(accent),
                  fontSize: 20,
                  letterSpacing: "-0.04em",
                }}
              >
                <LocalizedText text={String(value)} />
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            borderRadius: borderRadius.xl,
            border: isDarkTheme
              ? "1px solid rgba(255,255,255,0.08)"
              : "1px solid rgba(255,106,34,0.08)",
            background: isDarkTheme
              ? "linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)"
              : "linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,247,241,0.54) 100%)",
            padding: "14px 14px 12px",
          }}
        >
          <div className="flex items-center justify-between gap-2.5 mb-2.5">
            <span
              className="type-body weight-semibold"
              style={{
                color: isDarkTheme ? "#ffffff" : themeColors.text,
                fontSize: 16,
              }}
            >
              <LocalizedText text={responseChartLabel} />
              {" · 6h"}
            </span>
            <span
              className="type-body"
              style={{
                color: isDarkTheme
                  ? "rgba(255,255,255,0.48)"
                  : themeColors.textMuted,
                fontSize: 16,
              }}
            >
              <LocalizedText text={description} />
            </span>
          </div>

          <svg
            className="w-full h-45 overflow-visible"
            aria-hidden="true"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <line
                key={`h-${index}`}
                x1="0"
                y1={(chartHeight / 4) * index}
                x2={chartWidth}
                y2={(chartHeight / 4) * index}
                stroke={
                  isDarkTheme
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(255,106,34,0.08)"
                }
                strokeWidth="1"
              />
            ))}
            {Array.from({ length: 7 }).map((_, index) => (
              <line
                key={`v-${index}`}
                x1={(chartWidth / 6) * index}
                y1="0"
                x2={(chartWidth / 6) * index}
                y2={chartHeight}
                stroke={
                  isDarkTheme
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(255,106,34,0.05)"
                }
                strokeWidth="1"
              />
            ))}
            <path
              d={buildAreaPath(
                monitorFeaturePrimaryChartSeries,
                chartWidth,
                chartHeight,
                12,
              )}
              fill="rgba(255,106,34,0.16)"
            />
            <path
              className="monitor-preview-chart-line"
              d={buildLinePath(
                monitorFeaturePrimaryChartSeries,
                chartWidth,
                chartHeight,
                12,
              )}
              fill="none"
              stroke={brandColors.primary}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="monitor-preview-chart-line"
              d={buildLinePath(
                monitorFeatureSecondaryChartSeries,
                chartWidth,
                chartHeight,
                12,
              )}
              fill="none"
              stroke="#fb7185"
              strokeDasharray="5 4"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".9"
            />
          </svg>
        </div>

        <div
          className="overflow-hidden"
          style={{
            borderRadius: borderRadius.lg,
            border: isDarkTheme
              ? "1px solid rgba(255,255,255,0.08)"
              : "1px solid rgba(255,106,34,0.08)",
            background: isDarkTheme
              ? "rgba(255,255,255,0.03)"
              : "rgba(255,255,255,0.42)",
          }}
        >
          {[
            [
              "Admin Portal Unreachable",
              "admin · sin · 0/1 healthy",
              "#e11d48",
            ],
            [
              "Webhook Latency SLO Breach",
              "payments · iad · p99 2,400ms",
              "#f59e0b",
            ],
            ["Disk Alert Resolved", "payments · sin · 42%", "#4ade80"],
          ].map(([alert, meta, accent], index) => (
            <div
              className="grid gap-3"
              key={String(alert)}
              style={{
                gridTemplateColumns: "12px minmax(0, 1fr)",
                padding: "13px 14px",
                borderTop:
                  index === 0
                    ? "none"
                    : isDarkTheme
                      ? "1px solid rgba(255,255,255,0.08)"
                      : "1px solid rgba(255,106,34,0.08)",
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full mt-1.25"
                style={{
                  background: String(accent),
                  boxShadow: `0 0 0 6px ${String(accent)}16`,
                }}
              />
              <div>
                <div
                  className="type-body weight-semibold mb-0.75"
                  style={{
                    color: isDarkTheme ? "#ffffff" : themeColors.text,
                    fontSize: 16.8,
                  }}
                >
                  {alert}
                </div>
                <div
                  className="type-body"
                  style={{
                    color: isDarkTheme
                      ? "rgba(255,255,255,0.48)"
                      : themeColors.textMuted,
                    fontSize: 16.5,
                  }}
                >
                  {meta}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MonitorMascot({
  autoMessageKey,
  autoShowMessage,
  className,
  greetingText,
}: {
  autoMessageKey: string;
  autoShowMessage: boolean;
  className?: string;
  greetingText: string;
}) {
  return (
    <GuideMascot
      autoHideMs={2800}
      autoMessageKey={autoMessageKey}
      autoShowMessage={autoShowMessage}
      className={className}
      greetingText={greetingText}
      showGreetingOnHover
    />
  );
}
