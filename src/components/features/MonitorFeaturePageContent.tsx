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
import { useEffect, useRef, useState } from "react";
import {
  monitorFeatureCapabilityMeta,
  monitorFeatureLogLines,
  monitorFeaturePillarMeta,
  monitorFeatureTestingAuditMeta,
  monitorPreviewSignalCards,
} from "@/data/monitorFeatureData";
import { useInView } from "@/hooks/useInView";
import { useMonitorFeatureI18n } from "@/hooks/useMonitorFeatureI18n";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  withBrandOpacity,
} from "@/styles/colors";
import {
  getSectionSubtitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
import type {
  MonitorFeatureCapabilityKey,
  MonitorFeaturePillarKey,
  MonitorFeatureTestingAuditKey,
} from "@/types/monitorFeature";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);

// Dynamic section imports
const MonitorPreview = dynamic(() => import("./monitor/MonitorPreview").then(mod => mod.MonitorPreview));
const MonitorPillars = dynamic(() => import("./monitor/MonitorPillars").then(mod => mod.MonitorPillars));
const MonitorCapabilities = dynamic(() => import("./monitor/MonitorCapabilities").then(mod => mod.MonitorCapabilities));
const MonitorLogs = dynamic(() => import("./monitor/MonitorLogs").then(mod => mod.MonitorLogs));
const MonitorTestingAudit = dynamic(() => import("./monitor/MonitorTestingAudit").then(mod => mod.MonitorTestingAudit));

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

export function MonitorFeaturePageContent() {
  const { monitorFeature } = useMonitorFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 640;
  const isMobile = viewportWidth < 960;
  const isCompactPreview = viewportWidth < 1120;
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
  const sectionTitleTypography = getSectionTitleTypography(viewportWidth);
  const sectionSubtitleTypography = getSectionSubtitleTypography(viewportWidth);
  
  const pageBackground = isDarkTheme
    ? "linear-gradient(180deg, transparent 0%, rgb(var(--primary-rgb) / 0.04) 38%, transparent 100%)"
    : "linear-gradient(180deg, transparent 0%, rgb(var(--primary-rgb) / 0.05) 38%, transparent 100%)";
  const gridColor = isDarkTheme
    ? "rgba(186,230,253,0.06)"
    : "rgb(var(--primary-rgb) / 0.06)";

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
      className="monitor-feature-shell min-h-screen text-content relative overflow-hidden"
      style={{
        background: pageBackground,
      }}
    >
      <CursorGlow />
      <Particles />

      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
          backgroundSize: isPhone ? "46px 46px" : "58px 58px",
          opacity: isDarkTheme ? 0.62 : 0.58,
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          top: isPhone ? 110 : 120,
          left: "-6%",
          width: isPhone ? 220 : 360,
          height: isPhone ? 220 : 360,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.15)} 0%, transparent 72%)`,
          filter: "blur(18px)",
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          top: isPhone ? "52%" : "36%",
          right: "-8%",
          width: isPhone ? 240 : 420,
          height: isPhone ? 240 : 420,
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 72%)`,
          filter: "blur(18px)",
        }}
      />

      <MonitorPreview 
        monitorFeature={monitorFeature}
        heroInView={heroInView}
        viewportWidth={viewportWidth}
        isDarkTheme={isDarkTheme}
        isPhone={isPhone}
        isMobile={isMobile}
        isCompactPreview={isCompactPreview}
        heroSectionMaxWidth={heroSectionMaxWidth}
        sectionSpacing={sectionSpacing}
        monitorPreviewSignalCards={monitorPreviewSignalCards}
        heroRef={heroRef}
      />

      <MonitorPillars 
        monitorFeature={monitorFeature}
        pillarsInView={pillarsInView}
        viewportWidth={viewportWidth}
        isPhone={isPhone}
        heroSectionMaxWidth={heroSectionMaxWidth}
        sectionSeparation={sectionSeparation}
        sectionSpacing={sectionSpacing}
        sectionTitleTypography={sectionTitleTypography}
        sectionSubtitleTypography={sectionSubtitleTypography}
        monitorFeaturePillarMeta={monitorFeaturePillarMeta}
        pillarIconMap={pillarIconMap}
        pillarsRef={pillarsRef}
      />

      <MonitorCapabilities 
        monitorFeature={monitorFeature}
        capabilitiesInView={capabilitiesInView}
        viewportWidth={viewportWidth}
        isDarkTheme={isDarkTheme}
        isPhone={isPhone}
        heroSectionMaxWidth={heroSectionMaxWidth}
        sectionSeparation={sectionSeparation}
        sectionSpacing={sectionSpacing}
        sectionTitleTypography={sectionTitleTypography}
        sectionSubtitleTypography={sectionSubtitleTypography}
        monitorFeatureCapabilityMeta={monitorFeatureCapabilityMeta}
        capabilityIconMap={capabilityIconMap}
        capabilitiesRef={capabilitiesRef}
      />

      <MonitorLogs 
        monitorFeature={monitorFeature}
        monitorFeatureLogLines={monitorFeatureLogLines}
        logsInView={logsInView}
        visibleLogCount={visibleLogCount}
        viewportWidth={viewportWidth}
        isDarkTheme={isDarkTheme}
        isPhone={isPhone}
        heroSectionMaxWidth={heroSectionMaxWidth}
        sectionSeparation={sectionSeparation}
        sectionTitleTypography={sectionTitleTypography}
        sectionSubtitleTypography={sectionSubtitleTypography}
        logStreamRef={logStreamRef}
        logsRef={logsRef}
      />

      <MonitorTestingAudit 
        monitorFeature={monitorFeature}
        testingAuditInView={testingAuditInView}
        viewportWidth={viewportWidth}
        isDarkTheme={isDarkTheme}
        isPhone={isPhone}
        heroSectionMaxWidth={heroSectionMaxWidth}
        sectionSeparation={sectionSeparation}
        sectionTitleTypography={sectionTitleTypography}
        sectionSubtitleTypography={sectionSubtitleTypography}
        monitorFeatureTestingAuditMeta={monitorFeatureTestingAuditMeta}
        testingAuditIconMap={testingAuditIconMap}
        testingAuditRef={testingAuditRef}
      />

    </main>
  );
}
