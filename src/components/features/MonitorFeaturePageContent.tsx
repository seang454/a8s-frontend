"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  ArrowUpDown,
  BellRing,
  ChartColumn,
  FlaskConical,
  Gauge,
  Logs,
  ScrollText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  GuideMascot,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import {
  monitorFeatureCapabilityMeta,
  monitorFeatureLogLines,
  monitorFeaturePillarMeta,
  monitorFeaturePrimaryChartSeries,
  monitorFeatureSecondaryChartSeries,
  monitorFeatureTestingAuditMeta,
} from "@/data/monitorFeatureData";
import { useInView } from "@/hooks/useInView";
import { useMonitorFeatureI18n } from "@/hooks/useMonitorFeatureI18n";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  brandGradients,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type {
  MonitorFeatureCapabilityKey,
  MonitorFeaturePillarKey,
  MonitorFeatureTestingAuditKey,
} from "@/types/monitorFeature";
import { MonitorFeaturePageStyles } from "./MonitorFeaturePageStyles";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);
const ScrollToTopButton = dynamic(
  () => import("../home/ScrollToTopButton").then((mod) => mod.ScrollToTopButton),
  { ssr: false },
);

const pillarIconMap: Record<MonitorFeaturePillarKey, LucideIcon> = {
  metrics: Activity,
  visualization: ChartColumn,
  alerts: BellRing,
  logs: Logs,
};

const capabilityIconMap: Record<MonitorFeatureCapabilityKey, LucideIcon> = {
  metrics: Activity,
  scoped: ShieldCheck,
  alerts: BellRing,
  deploymentLogs: Logs,
  scaling: ArrowUpDown,
  performance: Gauge,
};

const testingAuditIconMap: Record<MonitorFeatureTestingAuditKey, LucideIcon> = {
  testing: FlaskConical,
  audit: ScrollText,
};

const monitorPreviewSignalCards = [
  {
    key: "cpu",
    title: "CPU Usage",
    subtitle: "api-gateway",
    badge: "68%",
    accent: "#f7b731",
    points: [24, 28, 29, 32, 34, 33, 36, 35, 38, 36, 37, 40],
    position: "leftTop",
  },
  {
    key: "memory",
    title: "Memory",
    subtitle: "api-gateway",
    badge: "54%",
    accent: "#60a5fa",
    points: [34, 30, 27, 28, 26, 29, 24, 27, 26, 28, 33, 30],
    position: "leftMiddle",
  },
  {
    key: "requests",
    title: "Request Rate",
    subtitle: "all services",
    badge: "8,420 rps",
    accent: "#7ee081",
    points: [40, 36, 39, 37, 42, 38, 40, 35, 36, 34, 28, 31],
    position: "leftBottom",
  },
] as const;

const monitorPreviewAlertItems = [
  {
    key: "breach",
    title: "Webhook Latency SLO Breach",
    status: "warning",
    statusLabel: "warning",
    time: "1h 12m ago",
    detail: "P99 2,400ms — exceeds 500ms threshold · payments · iad region",
    accent: "#f5b31d",
  },
  {
    key: "resolved",
    title: "Disk Alert Resolved",
    status: "resolved",
    statusLabel: "resolved",
    time: "5h ago",
    detail: "Disk usage returned to 42% after log rotation · payments · sin",
    accent: "#4ade80",
  },
] as const;

const monitorPreviewUptimeRows = [
  ["api-gateway", "99.99%", "#4ade80"],
  ["frontend", "100%", "#4ade80"],
  ["auth-service", "99.98%", "#4ade80"],
  ["payments", "98.2%", "#f7b731"],
  ["analytics", "99.95%", "#4ade80"],
  ["admin", "0%", "#fb7185"],
  ["email", "99.99%", "#4ade80"],
] as const;

function buildLinePath(points: readonly number[], width: number, height: number, padding = 10) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  const range = max - min || 1;

  return points
    .map((point, index) => {
      const x = padding + (usableWidth * index) / Math.max(points.length - 1, 1);
      const y = padding + usableHeight - ((point - min) / range) * usableHeight;

      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
}

function buildAreaPath(points: readonly number[], width: number, height: number, padding = 10) {
  const linePath = buildLinePath(points, width, height, padding);
  const usableWidth = width - padding * 2;
  const lastX = padding + usableWidth;

  return `${linePath} L ${lastX} ${height - padding} L ${padding} ${height - padding} Z`;
}

function WindowDots() {
  return (
    <div
      aria-hidden="true"
      style={{
        display: "inline-flex",
        gap: 6,
        alignItems: "center",
      }}
    >
      {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
        <span
          key={color}
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: color,
            display: "inline-block",
          }}
        />
      ))}
    </div>
  );
}

function PrometheusLogo({
  size = 26,
}: {
  size?: number;
}) {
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
      <path
        fill="#E6522C"
        d="M8.503 22.304h14.994v2.719H8.503z"
      />
      <path
        fill="#E6522C"
        d="M23.443 20.9H8.546a10.867 10.867 0 0 1-2.396-3.995c-.006-.033 1.861.381 3.185.679 0 0 .681.158 1.677.339a6.225 6.225 0 0 1-1.524-4c0-3.2 2.452-5.992 1.568-8.25.861.07 1.782 1.817 1.844 4.549a9.769 9.769 0 0 0 1.3-4.992c0-1.467.966-3.17 1.933-3.229-.862 1.42.223 2.638 1.188 5.658.362 1.134.316 3.044.595 4.254.093-2.515.525-6.184 2.12-7.45-.7 1.6.1 3.591.657 4.551a8.623 8.623 0 0 1 1.432 4.94 6.17 6.17 0 0 1-1.476 3.983c1.053-.2 1.781-.376 1.781-.376l3.421-.667A9.7 9.7 0 0 1 23.443 20.9Z"
      />
    </svg>
  );
}

function GrafanaLogo({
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
        <linearGradient id="monitor-grafana-gradient" x1="49.995%" x2="49.995%" y1="122.45%" y2="31.139%">
          <stop offset="0%" stopColor="#FFF100" />
          <stop offset="100%" stopColor="#F05A28" />
        </linearGradient>
      </defs>
      <path
        fill="url(#monitor-grafana-gradient)"
        d="M255.59 122.775c-.46-4.675-1.226-10.04-2.759-16.017a98.01 98.01 0 0 0-7.204-19.16 106.69 106.69 0 0 0-13.412-20.54c-2.222-2.681-4.675-5.287-7.28-7.816 3.908-15.558-4.752-29.046-4.752-29.046-14.945-.92-24.448 4.675-27.973 7.204-.613-.23-1.15-.537-1.763-.767-2.529-.996-5.135-1.992-7.894-2.835a130.374 130.374 0 0 0-8.277-2.3c-2.835-.69-5.67-1.226-8.583-1.686-.537-.076-.996-.153-1.533-.23C157.646 8.738 138.946 0 138.946 0c-20.922 13.258-24.831 31.805-24.831 31.805s-.077.383-.23 1.073c-1.15.307-2.299.69-3.449.996-1.609.46-3.218 1.073-4.751 1.686a123.11 123.11 0 0 0-4.752 1.916 117.205 117.205 0 0 0-9.35 4.599c-2.989 1.686-5.9 3.525-8.737 5.441l-.766-.307c-28.97-11.036-54.643 2.223-54.643 2.223-2.376 30.809 11.572 50.198 14.331 53.724-.69 1.916-1.303 3.832-1.916 5.748-2.146 6.974-3.755 14.101-4.751 21.535-.154 1.073-.307 2.146-.384 3.219C7.894 146.916 0 173.97 0 173.97c22.302 25.674 48.359 27.283 48.359 27.283l.077-.076c3.295 5.9 7.127 11.495 11.419 16.783a111.904 111.904 0 0 0 5.671 6.362c-8.124 23.298 1.15 42.61 1.15 42.61 24.83.92 41.155-10.882 44.603-13.564a84.473 84.473 0 0 0 7.511 2.222 109.703 109.703 0 0 0 23.298 3.449c1.916.076 3.909.153 5.825.076H150.672l1.226-.076v.076c11.726 16.708 32.265 19.084 32.265 19.084 14.638-15.405 15.48-30.733 15.48-34.028v-1.38c3.066-2.145 5.979-4.445 8.738-6.974 5.824-5.288 10.959-11.342 15.25-17.857l1.15-1.839c16.554.92 28.28-10.27 28.28-10.27-2.759-17.243-12.569-25.673-14.638-27.283l-.766-.536c.076-1.073.153-2.07.23-3.142.153-1.84.153-3.756.153-5.595v-2.913l-.153-2.989c-.307-1.916-.613-3.756-1.073-5.672-1.763-7.433-4.675-14.484-8.43-20.845a70.373 70.373 0 0 0-14.025-16.707c-5.365-4.752-11.42-8.584-17.704-11.42-6.36-2.835-12.952-4.675-19.543-5.518-3.295-.46-6.59-.613-9.886-.536h-2.453l-1.226.077c-.46 0-.92.076-1.303.076a51.958 51.958 0 0 0-4.981.69c-6.591 1.226-12.799 3.602-18.24 6.897-5.441 3.296-10.193 7.358-14.025 11.956a54.7 54.7 0 0 0-8.89 15.021 52.857 52.857 0 0 0-3.525 16.094c-.077 1.303-.077 2.683-.077 3.986v.996l.077 1.073c.076.613.076 1.303.153 1.916.23 2.682.766 5.288 1.456 7.74 1.456 4.982 3.755 9.503 6.59 13.335 2.836 3.832 6.285 6.975 9.887 9.504 3.602 2.452 7.51 4.215 11.343 5.364 3.832 1.15 7.664 1.61 11.266 1.61H154.58l1.073-.077c.383 0 .766-.077 1.15-.077l.383-.077c.23 0 .46-.076.69-.076.46-.077.843-.154 1.303-.23.46-.077.843-.154 1.226-.307.843-.153 1.61-.46 2.376-.69 1.533-.536 3.066-1.15 4.368-1.839 1.38-.69 2.606-1.533 3.832-2.3.307-.23.69-.459.997-.766 1.226-.996 1.456-2.835.46-4.061-.844-1.073-2.376-1.38-3.603-.69l-.92.46a24.914 24.914 0 0 1-3.295 1.38c-1.15.382-2.375.689-3.602.919-.613.076-1.226.153-1.916.23-.306 0-.613.076-.996.076h-1.84l-1.149-.076c-.153 0-.383 0-.536-.077-.383-.077-.69-.077-1.073-.153-2.836-.383-5.671-1.226-8.354-2.453a29.275 29.275 0 0 1-7.74-5.058c-2.376-2.146-4.445-4.675-6.055-7.587-1.61-2.912-2.759-6.131-3.295-9.503-.23-1.686-.383-3.449-.307-5.135 0-.46.077-.92.077-1.38v-.613c0-.23.077-.46.077-.69.076-.919.23-1.839.383-2.758 1.303-7.358 4.981-14.562 10.653-20.003 1.456-1.38 2.988-2.606 4.598-3.755a31.705 31.705 0 0 1 5.211-2.99 35.739 35.739 0 0 1 5.672-2.068c1.915-.537 3.908-.844 5.977-1.073.997-.077 1.993-.154 3.066-.154h2.376l.843.077c2.222.153 4.368.46 6.514.996 4.292.92 8.507 2.53 12.415 4.675 7.818 4.369 14.485 11.113 18.547 19.237 2.07 4.061 3.525 8.43 4.215 12.951.153 1.15.307 2.3.383 3.45l.077.842.077.843v3.296c0 .536-.077 1.456-.077 1.992-.077 1.227-.23 2.53-.383 3.756s-.383 2.452-.613 3.678a49.548 49.548 0 0 1-.843 3.602 64.129 64.129 0 0 1-2.3 7.128 62.417 62.417 0 0 1-7.204 13.105c-5.9 8.124-13.948 14.715-23.144 18.93-4.599 2.069-9.427 3.602-14.408 4.368-2.453.46-4.982.69-7.511.766h-3.832a36.08 36.08 0 0 1-4.062-.23c-5.365-.383-10.653-1.379-15.864-2.835-5.135-1.456-10.116-3.525-14.868-5.978-9.427-5.058-17.933-11.956-24.524-20.31a79.015 79.015 0 0 1-8.584-13.334 79.197 79.197 0 0 1-5.671-14.638c-1.38-5.058-2.223-10.193-2.606-15.405l-.077-.996v-6.821c.077-2.529.307-5.211.614-7.817.306-2.606.766-5.288 1.302-7.894.537-2.605 1.15-5.211 1.916-7.817a102.856 102.856 0 0 1 5.442-14.791c4.368-9.35 10.04-17.704 16.86-24.371 1.686-1.686 3.449-3.22 5.288-4.752a78.196 78.196 0 0 1 5.748-4.138c1.916-1.303 3.985-2.453 6.055-3.526a39.773 39.773 0 0 1 3.142-1.533l3.219-1.379c2.146-.92 4.368-1.686 6.667-2.376.537-.153 1.15-.306 1.686-.536.537-.154 1.15-.307 1.686-.46 1.15-.307 2.3-.613 3.45-.843.536-.153 1.149-.23 1.762-.383.613-.154 1.15-.23 1.763-.384.613-.076 1.15-.23 1.762-.306l.843-.153.92-.154c.613-.076 1.15-.153 1.763-.23.69-.076 1.302-.153 1.992-.23.537-.076 1.456-.153 1.993-.23.383-.076.843-.076 1.226-.153l.843-.076.383-.077h.46c.69-.077 1.303-.077 1.993-.153l.996-.077h.767c.536 0 1.149-.076 1.685-.076a98.944 98.944 0 0 1 6.745 0c4.445.153 8.813.69 13.028 1.456 8.507 1.61 16.478 4.291 23.758 7.893 7.28 3.526 13.719 7.894 19.39 12.646.383.306.69.613 1.073.92.306.306.69.613.996.92.69.612 1.303 1.225 1.993 1.838.69.614 1.303 1.227 1.916 1.84a44.302 44.302 0 0 1 1.839 1.916c2.376 2.529 4.598 5.058 6.59 7.664a98.897 98.897 0 0 1 9.734 15.25l.46.92.46.92c.306.613.613 1.226.843 1.84.306.613.536 1.149.843 1.762.23.613.536 1.15.766 1.763.92 2.299 1.84 4.521 2.53 6.59 1.149 3.373 1.992 6.362 2.682 8.967a2.043 2.043 0 0 0 2.299 1.61c1.15-.077 1.992-.996 1.992-2.146.077-2.759 0-6.054-.383-9.81Z"
      />
    </svg>
  );
}

function MonitorSignalCard({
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
        borderRadius: "22px",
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
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 10,
        }}
      >
        <div
          style={{
            display: "grid",
            gap: 2,
          }}
        >
          <div
            style={{
              color: isDarkTheme ? "rgba(255,255,255,0.86)" : themeColors.text,
              ...typography.body,
              fontSize: 12.5,
              fontWeight: fontWeights.medium,
              fontFamily: "var(--font-mono), var(--font-body-latin), monospace",
            }}
          >
            {title}
            <span style={{ color: isDarkTheme ? "rgba(255,255,255,0.48)" : themeColors.textMuted }}>
              {" · "}
              {subtitle}
            </span>
          </div>
        </div>
        <span
          style={{
            color: accent,
            ...typography.body,
            fontSize: 13,
            fontWeight: fontWeights.bold,
            whiteSpace: "nowrap",
          }}
        >
          {badge}
        </span>
      </div>

      <svg
        aria-hidden="true"
        viewBox={`0 0 ${sparklineWidth} ${sparklineHeight}`}
        style={{
          width: "100%",
          height: 38,
          overflow: "visible",
        }}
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

function MonitorAlertPanel({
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
        borderRadius: "24px",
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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <span
          style={{
            color: themeColors.text,
            ...typography.body,
            fontSize: 13,
            fontWeight: fontWeights.semibold,
            fontFamily: "var(--font-mono), var(--font-body-latin), monospace",
          }}
        >
          Alerts · team-prod
        </span>
        <span
          style={{
            padding: "4px 10px",
            borderRadius: 999,
            background: "rgba(251, 113, 133, 0.12)",
            color: "#fb7185",
            ...typography.body,
            fontSize: 11,
            fontWeight: fontWeights.semibold,
          }}
        >
          2 firing
        </span>
      </div>
      <div style={{ display: "grid", gap: 14 }}>
        {monitorPreviewAlertItems.map((item) => (
          <div
            key={item.key}
            style={{
              display: "grid",
              gridTemplateColumns: "28px minmax(0, 1fr)",
              gap: 12,
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 10,
                background: `${item.accent}14`,
                border: `1px solid ${item.accent}2f`,
                color: item.accent,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: fontWeights.bold,
              }}
            >
              {item.status === "resolved" ? "✓" : "!"}
            </span>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginBottom: 3,
                }}
              >
                <span
                  style={{
                    color: themeColors.text,
                    ...typography.body,
                    fontSize: 13.5,
                    fontWeight: fontWeights.semibold,
                  }}
                >
                  {item.title}
                </span>
                <span
                  style={{
                    color: themeColors.textMuted,
                    ...typography.body,
                    fontSize: 11.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.time}
                </span>
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    color: item.accent,
                    ...typography.body,
                    fontSize: 11,
                    fontWeight: fontWeights.bold,
                    textTransform: "uppercase",
                  }}
                >
                  {item.statusLabel}
                </span>
              </div>
              <p
                style={{
                  margin: 0,
                  color: themeColors.textMuted,
                  ...typography.body,
                  fontSize: 12.5,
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

function MonitorUptimePanel({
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
        borderRadius: "26px",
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
        style={{
          margin: "0 0 10px",
          padding: "12px 18px",
          borderRadius: "18px 18px 0 0",
          borderBottom: "1px solid rgba(96, 165, 250, 0.2)",
          background:
            "linear-gradient(180deg, rgba(96,165,250,0.08) 0%, rgba(96,165,250,0.02) 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div
          style={{
            color: themeColors.text,
            ...typography.body,
            fontSize: 13,
            fontWeight: fontWeights.semibold,
            fontFamily: "var(--font-mono), var(--font-body-latin), monospace",
          }}
        >
          Service Uptime · 90 days
        </div>
        <div
          style={{
            color: "#22c55e",
            ...typography.body,
            fontSize: 12,
            fontWeight: fontWeights.bold,
          }}
        >
          99.98% avg
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gap: 10,
          padding: "0 18px",
        }}
      >
        {monitorPreviewUptimeRows.map(([service, value, accent]) => (
          <div
            key={service}
            style={{
              display: "grid",
              gridTemplateColumns: "12px minmax(0, 1fr) auto",
              alignItems: "center",
              gap: 10,
              color: themeColors.textMuted,
              ...typography.body,
              fontSize: 12.5,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: accent,
                boxShadow: `0 0 0 6px ${accent}18`,
              }}
            />
            <span>{service}</span>
            <span style={{ color: accent, fontWeight: fontWeights.semibold }}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MonitorPreviewDock({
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
        borderRadius: 20,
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

function MonitorPillarMascot() {
  return <GuideMascot className="monitor-pillar-guide" />;
}

function MonitorPreviewBoard({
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
        borderRadius: "32px",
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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <WindowDots />
        <span
          style={{
            color: isDarkTheme ? "rgba(255,255,255,0.78)" : themeColors.textMuted,
            ...typography.body,
            fontSize: 11.5,
            fontWeight: fontWeights.medium,
          }}
        >
          a8s.io / monitoring / team-prod
        </span>
        <span
          style={{
            opacity: 0,
            padding: "5px 10px",
            borderRadius: 999,
          }}
        >
          spacer
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            padding: "8px 10px 0",
          }}
        >
          <span
            style={{
              padding: "5px 10px",
              borderRadius: 999,
              background: "rgba(34,197,94,0.14)",
              border: "1px solid rgba(34,197,94,0.24)",
              color: isDarkTheme ? "#86efac" : "#15803d",
              ...typography.body,
              fontSize: 11.5,
              fontWeight: fontWeights.semibold,
            }}
          >
            Live · updates every 10s
          </span>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: isDarkTheme ? "rgba(255,255,255,0.32)" : "rgba(22,163,74,0.42)",
            }}
          />
        </div>

        <div
          style={{
            borderRadius: 18,
            border: isDarkTheme ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(255,106,34,0.08)",
            background:
              isDarkTheme
                ? "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)"
                : "linear-gradient(180deg, rgba(255,255,255,0.66) 0%, rgba(255,248,243,0.54) 100%)",
            padding: "0",
            display: "grid",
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
                style={{
                  color: isDarkTheme ? "rgba(255,255,255,0.52)" : themeColors.textMuted,
                  ...typography.body,
                  fontSize: 11.5,
                  marginBottom: 7,
                }}
              >
                <LocalizedText text={String(label)} />
              </div>
              <div
                style={{
                  color: String(accent),
                  ...typography.body,
                  fontSize: 20,
                  fontWeight: fontWeights.bold,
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
            borderRadius: 24,
            border: isDarkTheme ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(255,106,34,0.08)",
            background:
              isDarkTheme
                ? "linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)"
                : "linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,247,241,0.54) 100%)",
            padding: "14px 14px 12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 10,
            }}
          >
            <span
              style={{
                color: isDarkTheme ? "#ffffff" : themeColors.text,
                ...typography.body,
                fontSize: 13,
                fontWeight: fontWeights.semibold,
              }}
            >
              <LocalizedText text={responseChartLabel} />
              {" · 6h"}
            </span>
            <span
              style={{
                color: isDarkTheme ? "rgba(255,255,255,0.48)" : themeColors.textMuted,
                ...typography.body,
                fontSize: 12,
              }}
            >
              <LocalizedText text={description} />
            </span>
          </div>

          <svg
            aria-hidden="true"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            style={{
              width: "100%",
              height: 180,
              overflow: "visible",
            }}
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <line
                key={`h-${index}`}
                x1="0"
                y1={(chartHeight / 4) * index}
                x2={chartWidth}
                y2={(chartHeight / 4) * index}
                stroke={isDarkTheme ? "rgba(255,255,255,0.08)" : "rgba(255,106,34,0.08)"}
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
                stroke={isDarkTheme ? "rgba(255,255,255,0.05)" : "rgba(255,106,34,0.05)"}
                strokeWidth="1"
              />
            ))}
            <path
              d={buildAreaPath(monitorFeaturePrimaryChartSeries, chartWidth, chartHeight, 12)}
              fill="rgba(255,106,34,0.16)"
            />
            <path
              className="monitor-preview-chart-line"
              d={buildLinePath(monitorFeaturePrimaryChartSeries, chartWidth, chartHeight, 12)}
              fill="none"
              stroke={brandColors.primary}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="monitor-preview-chart-line"
              d={buildLinePath(monitorFeatureSecondaryChartSeries, chartWidth, chartHeight, 12)}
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
          style={{
            borderRadius: 22,
            border: isDarkTheme ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(255,106,34,0.08)",
            background: isDarkTheme ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.42)",
            overflow: "hidden",
          }}
        >
          {[
            ["Admin Portal Unreachable", "admin · sin · 0/1 healthy", "#ef4444"],
            ["Webhook Latency SLO Breach", "payments · iad · p99 2,400ms", "#f59e0b"],
            ["Disk Alert Resolved", "payments · sin · 42%", "#4ade80"],
          ].map(([alert, meta, accent], index) => (
            <div
              key={String(alert)}
              style={{
                display: "grid",
                gridTemplateColumns: "12px minmax(0, 1fr)",
                gap: 12,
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
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: String(accent),
                  boxShadow: `0 0 0 6px ${String(accent)}16`,
                  marginTop: 5,
                }}
              />
              <div>
                <div
                  style={{
                    color: isDarkTheme ? "#ffffff" : themeColors.text,
                    ...typography.body,
                    fontSize: 12.8,
                    fontWeight: fontWeights.semibold,
                    marginBottom: 3,
                  }}
                >
                  {alert}
                </div>
                <div
                  style={{
                    color: isDarkTheme ? "rgba(255,255,255,0.48)" : themeColors.textMuted,
                    ...typography.body,
                    fontSize: 11.5,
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

function MonitorLogWindow({
  logStreamRef,
  visibleLogCount,
  title,
  streamLabel,
  isDarkTheme,
  className,
  revealDelay,
}: {
  logStreamRef: RefObject<HTMLPreElement | null>;
  visibleLogCount: number;
  title: string;
  streamLabel: string;
  isDarkTheme: boolean;
  className?: string;
  revealDelay?: string;
}) {
  return (
    <div
      className={`monitor-log-window${className ? ` ${className}` : ""}`}
      style={{
        ["--monitor-item-delay" as string]: revealDelay ?? "0ms",
        borderRadius: "28px",
        border: createGlassBorder(isDarkTheme ? 0.16 : 0.12),
        background: isDarkTheme
          ? "linear-gradient(180deg, rgba(16, 16, 19, 0.98) 0%, rgba(10, 10, 13, 0.94) 100%)"
          : "linear-gradient(180deg, rgba(255, 252, 248, 0.98) 0%, rgba(248, 241, 234, 0.96) 100%)",
        boxShadow: isDarkTheme ? "0 20px 48px rgba(0,0,0,0.14)" : "0 20px 48px rgba(94, 64, 33, 0.12)",
        padding: "18px 18px 16px",
        color: isDarkTheme ? "#ffffff" : themeColors.text,
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <WindowDots />
          <span
            style={{
              color: isDarkTheme ? "#ffffff" : themeColors.text,
              ...typography.body,
              fontSize: 13,
              fontWeight: fontWeights.semibold,
            }}
          >
            <LocalizedText text={title} />
          </span>
        </div>
        <span
          style={{
            padding: "5px 10px",
            borderRadius: 999,
            background: "rgba(255,106,34,0.14)",
            border: "1px solid rgba(255,106,34,0.24)",
            color: "#fdba74",
            ...typography.body,
            fontSize: 11.5,
            fontWeight: fontWeights.semibold,
          }}
        >
          <LocalizedText text={streamLabel} />
        </span>
      </div>

      <pre
        ref={logStreamRef}
        className="monitor-log-stream"
          style={{
            margin: 0,
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "auto",
            padding: "14px 14px 16px",
            borderRadius: 20,
            border: isDarkTheme ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(255,106,34,0.08)",
            background: isDarkTheme
              ? "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)"
              : "linear-gradient(180deg, rgba(255,255,255,0.74) 0%, rgba(255,247,241,0.58) 100%)",
            fontFamily: "var(--font-geist-mono), var(--font-mono), monospace",
            fontSize: 12,
            lineHeight: 1.7,
          whiteSpace: "pre-wrap",
        }}
      >
        <code>
          {monitorFeatureLogLines
            .slice(0, visibleLogCount)
            .map((line, index, visibleLines) => (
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
                        : line.includes("server ready") || line.includes("target healthy")
                          ? "#4ade80"
                            : isDarkTheme
                              ? "rgba(255,255,255,0.78)"
                              : "rgba(48,30,20,0.82)",
                }}
              >
                {line}
                {index === visibleLines.length - 1 ? (
                  <span className="monitor-log-caret" aria-hidden="true">▍</span>
                ) : null}
                {index < visibleLines.length - 1 ? "\n" : ""}
              </span>
            ))}
        </code>
      </pre>
    </div>
  );
}

export function MonitorFeaturePageContent() {
  const { monitorFeature } = useMonitorFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 640;
  const isMobile = viewportWidth < 960;
  const isCompactPreview = viewportWidth < 1120;
  const isTablet = viewportWidth < 1200;
  const isDarkTheme = theme === "dark";
  const heroRef = useRef<HTMLDivElement>(null);
  const pillarsRef = useRef<HTMLDivElement>(null);
  const capabilitiesRef = useRef<HTMLDivElement>(null);
  const logsRef = useRef<HTMLDivElement>(null);
  const testingAuditRef = useRef<HTMLDivElement>(null);
  const logStreamRef = useRef<HTMLPreElement>(null);
  const heroInView = useInView(heroRef, 0.18);
  const pillarsInView = useInView(pillarsRef, 0.18);
  const capabilitiesInView = useInView(capabilitiesRef, 0.18);
  const logsInView = useInView(logsRef, 0.18);
  const testingAuditInView = useInView(testingAuditRef, 0.18);
  const [visibleLogCount, setVisibleLogCount] = useState(0);

  const heroSectionMaxWidth = isPhone
    ? "calc(100vw - 28px)"
    : isMobile
      ? "min(100vw - 48px, 980px)"
      : "min(1120px, calc(100vw - 72px))";
  const sectionSpacing = isPhone ? 112 : isMobile ? 132 : 156;
  const sectionSeparation = isPhone ? 52 : isMobile ? 68 : 84;
  const pageBackground = isDarkTheme
    ? "linear-gradient(180deg, #130d0a 0%, #140f0c 34%, #110d0b 100%)"
    : "linear-gradient(180deg, #fbf3e7 0%, #fff9ef 38%, #fff6ea 100%)";
  const gridColor = isDarkTheme
    ? "rgba(255,255,255,0.05)"
    : "rgba(255,106,34,0.06)";

  useEffect(() => {
    if (!logsInView) {
      const resetTimeoutId = window.setTimeout(() => {
        setVisibleLogCount(0);
      }, 0);

      return () => window.clearTimeout(resetTimeoutId);
    }

    const totalLines = monitorFeatureLogLines.length;
    const delay =
      visibleLogCount === 0 ? 260 : visibleLogCount >= totalLines ? 1800 : 220;

    const timeoutId = window.setTimeout(() => {
      setVisibleLogCount((current) => {
        if (current === 0) {
          return 1;
        }

        if (current >= totalLines) {
          return 1;
        }

        return current + 1;
      });
    }, delay);

    return () => window.clearTimeout(timeoutId);
  }, [logsInView, visibleLogCount]);

  useEffect(() => {
    const node = logStreamRef.current;

    if (!node) {
      return;
    }

    node.scrollTo({
      top: node.scrollHeight,
      behavior: visibleLogCount <= 1 ? "auto" : "smooth",
    });
  }, [visibleLogCount]);

  return (
    <main
      className="monitor-feature-shell"
      style={{
        minHeight: "100vh",
        background: pageBackground,
        color: themeColors.text,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <MonitorFeaturePageStyles />
      <CursorGlow />
      <Particles />

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
          backgroundSize: isPhone ? "46px 46px" : "58px 58px",
          opacity: isDarkTheme ? 0.62 : 0.58,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: isPhone ? 110 : 120,
          left: "-6%",
          width: isPhone ? 220 : 360,
          height: isPhone ? 220 : 360,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.15)} 0%, transparent 72%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: isPhone ? "52%" : "36%",
          right: "-8%",
          width: isPhone ? 240 : 420,
          height: isPhone ? 240 : 420,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 72%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />

      <Navbar />

      <section
        style={{
          position: "relative",
          paddingTop: isPhone ? 116 : 140,
          paddingBottom: sectionSpacing,
        }}
      >
        <div
          ref={heroRef}
          className={heroInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"}
          style={{
            ["--monitor-reveal-delay" as string]: "40ms",
            position: "relative",
            width: heroSectionMaxWidth,
            margin: "0 auto",
            zIndex: 1,
          }}
        >
          <div
            className="monitor-stage-rise"
            style={{
              ["--monitor-item-delay" as string]: "90ms",
              maxWidth: 760,
              margin: "0 auto",
              textAlign: "center",
            }}
          >
            <h1
              className="monitor-hero-title"
              style={{
                margin: 0,
                color: themeColors.text,
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isPhone ? 42 : isMobile ? 58 : isTablet ? 68 : 76,
                lineHeight: isPhone ? 1.08 : 1.04,
                fontWeight: fontWeights.black,
                letterSpacing: isPhone ? "-0.05em" : "-0.055em",
              }}
            >
              <span className="monitor-hero-title-line">
                <LocalizedText text={monitorFeature.hero.titleLineOne} />
              </span>
              <span className="monitor-hero-title-line">
                <LocalizedText text={monitorFeature.hero.titleLineTwo} />
              </span>
              <span
                className="monitor-hero-title-line monitor-hero-title-accent"
                style={{
                  display: "block",
                  marginInline: "auto",
                  background: brandGradients.horizontal,
                }}
              >
                <LocalizedText text={monitorFeature.hero.titleAccent} />
              </span>
            </h1>

            <p
              style={{
                margin: "18px auto 0",
                maxWidth: 680,
                color: themeColors.textMuted,
                ...typography.bodyLg,
                fontSize: isPhone ? 15 : 16,
                lineHeight: 1.64,
              }}
            >
                <LocalizedText text={monitorFeature.hero.description} />
              </p>
          </div>

          <div
            className="monitor-preview-stage monitor-stage-rise"
            style={{
              ["--monitor-item-delay" as string]: "140ms",
              marginTop: isPhone ? 34 : isCompactPreview ? 40 : 46,
            }}
          >
            {!isCompactPreview ? (
              monitorPreviewSignalCards.map((card, index) => (
                <MonitorSignalCard
                  key={card.key}
                  accent={card.accent}
                  badge={card.badge}
                  className="monitor-stage-fade"
                  isDarkTheme={isDarkTheme}
                  position={card.position}
                  revealDelay={`${180 + index * 55}ms`}
                  sparkline={card.points}
                  subtitle={card.subtitle}
                  title={card.title}
                />
              ))
            ) : null}

            <div
              className="monitor-preview-center"
              style={{
                margin: "0 auto",
              }}
            >
              <MonitorPreviewBoard
                className="monitor-stage-fade"
                description={monitorFeature.preview.description}
                isDarkTheme={isDarkTheme}
                primaryMetricLabel={monitorFeature.preview.primaryMetric.label}
                primaryMetricValue={monitorFeature.preview.primaryMetric.value}
                revealDelay="180ms"
                responseChartLabel={monitorFeature.preview.responseChartLabel}
                secondaryMetricLabel={monitorFeature.preview.secondaryMetric.label}
                secondaryMetricValue={monitorFeature.preview.secondaryMetric.value}
                tertiaryMetricLabel={monitorFeature.preview.tertiaryMetric.label}
                tertiaryMetricValue={monitorFeature.preview.tertiaryMetric.value}
              />
            </div>

            {!isCompactPreview ? (
              <MonitorAlertPanel
                className="monitor-stage-fade"
                isDarkTheme={isDarkTheme}
                revealDelay="250ms"
              />
            ) : null}
            {!isCompactPreview ? (
              <MonitorUptimePanel
                className="monitor-stage-fade"
                isDarkTheme={isDarkTheme}
                revealDelay="310ms"
              />
            ) : null}

            <MonitorPreviewDock
              className="monitor-stage-fade"
              isDarkTheme={isDarkTheme}
              revealDelay="360ms"
            />

            {isCompactPreview ? (
              <>
                <div className="monitor-preview-mini-card-grid">
                  {monitorPreviewSignalCards.map((card, index) => (
                    <MonitorSignalCard
                      key={card.key}
                      accent={card.accent}
                      badge={card.badge}
                      className="monitor-stage-fade"
                      isDarkTheme={isDarkTheme}
                      position={card.position}
                      revealDelay={`${200 + index * 50}ms`}
                      sparkline={card.points}
                      subtitle={card.subtitle}
                      title={card.title}
                    />
                  ))}
                </div>
                <MonitorAlertPanel
                  className="monitor-stage-fade"
                  isDarkTheme={isDarkTheme}
                  revealDelay="300ms"
                />
                <MonitorUptimePanel
                  className="monitor-stage-fade"
                  isDarkTheme={isDarkTheme}
                  revealDelay="350ms"
                />
              </>
            ) : null}
          </div>
        </div>
      </section>

      <section
        ref={pillarsRef}
        className={pillarsInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"}
        style={{
          ["--monitor-reveal-delay" as string]: "70ms",
          position: "relative",
          width: heroSectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <div
          className="monitor-stage-rise"
          style={{
            ["--monitor-item-delay" as string]: "80ms",
            maxWidth: 760,
            margin: "0 auto 38px",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.display,
              fontSize: isPhone ? 32 : 40,
              lineHeight: 1.06,
              letterSpacing: "-0.05em",
              textWrap: "balance",
            }}
          >
            <LocalizedText text={monitorFeature.pillars.title} />
          </h2>
          <p
            style={{
              margin: "14px auto 0",
              maxWidth: 640,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: isPhone ? 14 : 15,
              lineHeight: 1.62,
            }}
          >
            <LocalizedText text={monitorFeature.pillars.description} />
          </p>
        </div>

        <div className="monitor-pillar-layout">
          <div className="monitor-pillar-grid">
            <div className="monitor-pillar-core" aria-hidden="true">
              <div
                className="monitor-stage-fade"
                style={{
                  ["--monitor-item-delay" as string]: "160ms",
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
              <span className="monitor-pillar-core-glow" />
              <span className="monitor-pillar-core-ring" />
              <span className="monitor-pillar-core-ring monitor-pillar-core-ring-secondary" />
              <MonitorPillarMascot />
              </div>
            </div>
            {monitorFeaturePillarMeta.map((item, index) => {
              const Icon = pillarIconMap[item.key];
              const copy = monitorFeature.pillars.items[item.key];

              return (
                <article
                  key={item.key}
                  className="monitor-pillar-card monitor-stage-fade"
                  data-pillar-position={item.key}
                  style={{
                    ["--monitor-item-delay" as string]: `${210 + index * 55}ms`,
                    padding: isPhone ? "8px 10px" : "10px 18px",
                    minHeight: isPhone ? 184 : 250,
                  }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      color: item.accent,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 16px",
                    }}
                  >
                    <Icon size={24} strokeWidth={2.1} />
                  </div>
                  <h3
                    style={{
                      margin: 0,
                      color: themeColors.text,
                      ...typography.title,
                      fontSize: isPhone ? 20 : 22,
                      lineHeight: 1.08,
                      letterSpacing: "-0.045em",
                      textAlign: "center",
                    }}
                  >
                    <LocalizedText text={copy.title} />
                  </h3>
                  <p
                    style={{
                      margin: "12px 0 0",
                      color: themeColors.textMuted,
                      ...typography.bodyLg,
                      fontSize: 15,
                      lineHeight: 1.68,
                      textAlign: "center",
                    }}
                  >
                    <LocalizedText text={copy.description} />
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        ref={capabilitiesRef}
        className={capabilitiesInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"}
        style={{
          ["--monitor-reveal-delay" as string]: "82ms",
          position: "relative",
          width: heroSectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: sectionSpacing,
        }}
      >
        <div
          className="monitor-stage-rise"
          style={{
            ["--monitor-item-delay" as string]: "86ms",
            maxWidth: 780,
            margin: "0 auto 38px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.eyebrow,
              marginBottom: 12,
            }}
          >
            <LocalizedText text={monitorFeature.capabilities.eyebrow} />
          </p>
          <h2
            style={{
              margin: 0,
              color: themeColors.text,
              ...typography.title,
              textWrap: "balance",
            }}
          >
            <LocalizedText text={monitorFeature.capabilities.title} />
          </h2>
          <p
            style={{
              margin: "16px auto 0",
              maxWidth: 720,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: 16,
              lineHeight: 1.66,
            }}
          >
            <LocalizedText text={monitorFeature.capabilities.description} />
          </p>
        </div>

        <div className="monitor-capability-grid">
          {monitorFeatureCapabilityMeta.map((item, index) => {
            const Icon = capabilityIconMap[item.key];
            const copy = monitorFeature.capabilities.items[item.key];

            return (
              <article
                key={item.key}
                className="monitor-capability-card monitor-stage-fade"
                data-capability={item.key}
                style={{
                  ["--monitor-item-delay" as string]: `${150 + index * 48}ms`,
                  borderRadius: 28,
                  border: createGlassBorder(0.1),
                  background: createGlassSurface({
                    angle: 156,
                    strongOpacity: isDarkTheme ? 0.8 : 0.94,
                    surfaceOpacity: isDarkTheme ? 0.66 : 0.88,
                    accentOpacity: 0.06,
                  }),
                  boxShadow: createGlassShadow(0.07),
                  padding: isPhone ? "20px 18px" : "24px 22px",
                }}
              >
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 18,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: `1px solid ${item.accent}34`,
                    background: `${item.accent}16`,
                    color: item.accent,
                    marginBottom: 18,
                  }}
                >
                  <Icon size={24} strokeWidth={2.05} />
                </div>
                <h3
                  style={{
                    margin: 0,
                    color: themeColors.text,
                    ...typography.cardTitle,
                    fontSize: 22,
                    lineHeight: 1.12,
                    letterSpacing: "-0.04em",
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  style={{
                    margin: "12px 0 0",
                    color: themeColors.textMuted,
                    ...typography.body,
                    fontSize: 15,
                    lineHeight: 1.66,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section
        ref={logsRef}
        className={logsInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"}
        style={{
          ["--monitor-reveal-delay" as string]: "90ms",
          position: "relative",
          width: heroSectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: isPhone ? 104 : 132,
        }}
      >
        <div
          className="monitor-stage-rise"
          style={{
            ["--monitor-item-delay" as string]: "90ms",
            maxWidth: 760,
            margin: "0 auto 38px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.eyebrow,
              marginBottom: 12,
            }}
          >
            <LocalizedText text={monitorFeature.logs.eyebrow} />
          </p>
          <h2
            style={{
              margin: 0,
              color: themeColors.text,
              ...typography.title,
              textWrap: "balance",
            }}
          >
            <LocalizedText text={monitorFeature.logs.title} />
          </h2>
          <p
            style={{
              margin: "16px auto 0",
              maxWidth: 720,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: 16,
              lineHeight: 1.66,
            }}
          >
            <LocalizedText text={monitorFeature.logs.description} />
          </p>
        </div>

        <div className="monitor-log-shell">
          <div
            className="monitor-log-info-card monitor-stage-rise"
            style={{
              ["--monitor-item-delay" as string]: "150ms",
              borderRadius: "28px",
              border: createGlassBorder(0.12),
              background: createGlassSurface({
                angle: 152,
                strongOpacity: isDarkTheme ? 0.82 : 0.9,
                surfaceOpacity: isDarkTheme ? 0.7 : 0.82,
                accentOpacity: 0.06,
              }),
              boxShadow: createGlassShadow(0.08),
              padding: isPhone ? "22px 20px" : "26px 24px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 20,
                border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
                background: withBrandOpacity("primary", 0.12),
                color: brandColors.primary,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 18,
              }}
            >
              <Logs size={24} strokeWidth={2.1} />
            </div>
            <h3
              style={{
                margin: 0,
                color: themeColors.text,
                ...typography.title,
                fontSize: 24,
                lineHeight: 1.08,
                letterSpacing: "-0.045em",
              }}
            >
              <LocalizedText text={monitorFeature.logs.infoTitle} />
            </h3>
            <div
              style={{
                display: "grid",
                gap: 12,
                marginTop: 18,
              }}
            >
              {monitorFeature.logs.points.map((point) => (
                <div
                  key={point}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 999,
                      background: brandColors.primary,
                      boxShadow: `0 0 0 7px ${withBrandOpacity("primary", 0.1)}`,
                      marginTop: 8,
                      flexShrink: 0,
                    }}
                  />
                  <p
                    style={{
                      margin: 0,
                      color: themeColors.textMuted,
                      ...typography.bodyLg,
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
          />
        </div>
      </section>

      <section
        ref={testingAuditRef}
        className={testingAuditInView ? "monitor-feature-reveal is-visible" : "monitor-feature-reveal"}
        style={{
          ["--monitor-reveal-delay" as string]: "96ms",
          position: "relative",
          width: heroSectionMaxWidth,
          margin: "0 auto",
          paddingTop: sectionSeparation,
          paddingBottom: isPhone ? 104 : 132,
        }}
      >
        <div
          className="monitor-stage-rise"
          style={{
            ["--monitor-item-delay" as string]: "96ms",
            maxWidth: 760,
            margin: "0 auto 38px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              color: brandColors.primary,
              ...typography.eyebrow,
              marginBottom: 12,
            }}
          >
            <LocalizedText text={monitorFeature.testingAudit.eyebrow} />
          </p>
          <h2
            style={{
              margin: 0,
              color: themeColors.text,
              ...typography.title,
              textWrap: "balance",
            }}
          >
            <LocalizedText text={monitorFeature.testingAudit.title} />
          </h2>
          <p
            style={{
              margin: "16px auto 0",
              maxWidth: 720,
              color: themeColors.textMuted,
              ...typography.bodyLg,
              fontSize: 16,
              lineHeight: 1.66,
            }}
          >
            <LocalizedText text={monitorFeature.testingAudit.description} />
          </p>
        </div>

        <div className="monitor-testing-audit-grid">
          {monitorFeatureTestingAuditMeta.map((item, index) => {
            const Icon = testingAuditIconMap[item.key];
            const copy = monitorFeature.testingAudit.items[item.key];

            return (
              <article
                key={item.key}
                className="monitor-testing-card monitor-stage-fade"
                data-testing-card={item.key}
                style={{
                  ["--monitor-item-delay" as string]: `${150 + index * 70}ms`,
                  borderRadius: 30,
                  border: createGlassBorder(item.key === "testing" ? 0.14 : 0.1),
                  background:
                    item.key === "testing"
                      ? createGlassSurface({
                          angle: 150,
                          strongOpacity: isDarkTheme ? 0.86 : 0.97,
                          surfaceOpacity: isDarkTheme ? 0.72 : 0.92,
                          accentOpacity: 0.12,
                        })
                      : createGlassSurface({
                          angle: 148,
                          strongOpacity: isDarkTheme ? 0.8 : 0.95,
                          surfaceOpacity: isDarkTheme ? 0.68 : 0.9,
                          accentOpacity: 0.07,
                        }),
                  boxShadow: createGlassShadow(item.key === "testing" ? 0.1 : 0.08),
                  padding: isPhone ? "22px 20px" : "28px 26px",
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 20,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: `1px solid ${item.accent}34`,
                    background: `${item.accent}16`,
                    color: item.accent,
                    marginBottom: 18,
                  }}
                >
                  <Icon size={26} strokeWidth={2.05} />
                </div>
                <h3
                  style={{
                    margin: 0,
                    color: themeColors.text,
                    ...typography.title,
                    fontSize: isPhone ? 24 : 28,
                    lineHeight: 1.08,
                    letterSpacing: "-0.045em",
                  }}
                >
                  <LocalizedText text={copy.title} />
                </h3>
                <p
                  style={{
                    margin: "14px 0 0",
                    color: themeColors.textMuted,
                    ...typography.bodyLg,
                    fontSize: 15,
                    lineHeight: 1.68,
                    maxWidth: 540,
                  }}
                >
                  <LocalizedText text={copy.description} />
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <Footer />
      <ScrollToTopButton />
    </main>
  );
}
