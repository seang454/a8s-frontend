"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  Boxes,
  LockKeyhole,
  RefreshCw,
  Rocket,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  Terminal,
  type LucideIcon,
  FolderKanban,
  KeyRound,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  cliFeatureCommandMeta,
  cliFeatureOperationMeta,
  cliFeatureSetupMeta,
  cliFeatureStepMeta,
} from "@/data/cliFeatureData";
import { useCliFeatureI18n } from "@/hooks/useCliFeatureI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  createGlassShadow,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import {
  fontWeights,
} from "@/styles/typography";
import type {
  CliFeatureCommandKey,
  CliFeatureOperationItemKey,
  CliFeatureSetupItemKey,
} from "@/types/cliFeature";
import { CliHero } from "./cli/CliHero";
import { CliSectionHeading, TerminalLine, WindowDots } from "./cli/CliShared";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);

// Dynamic Section Imports
const CliSetup = dynamic(() => import("./cli/CliSetup").then(mod => mod.CliSetup), { ssr: true });
const CliCommands = dynamic(() => import("./cli/CliCommands").then(mod => mod.CliCommands), { ssr: true });
const CliOperations = dynamic(() => import("./cli/CliOperations").then(mod => mod.CliOperations), { ssr: true });
const CliExamples = dynamic(() => import("./cli/CliExamples").then(mod => mod.CliExamples), { ssr: true });
const CliSteps = dynamic(() => import("./cli/CliSteps").then(mod => mod.CliSteps), { ssr: true });

const commandIconMap: Record<CliFeatureCommandKey, LucideIcon> = {
  deploy: Rocket,
  logs: ScrollText,
  secrets: LockKeyhole,
  services: Boxes,
  rollback: RotateCcw,
  status: Activity,
};

const setupIconMap: Record<CliFeatureSetupItemKey, LucideIcon> = {
  login: KeyRound,
  projects: FolderKanban,
  environment: SlidersHorizontal,
};

const operationIconMap: Record<CliFeatureOperationItemKey, LucideIcon> = {
  deploy: Rocket,
  redeploy: RefreshCw,
  rollback: RotateCcw,
  logs: ScrollText,
};

type CliGlassSurfaceOptions = {
  angle: number;
  strongOpacity: number;
  surfaceOpacity: number;
  accentOpacity: number;
};

export function CliFeaturePageContent() {
  const { cliFeature } = useCliFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  
  const heroRef = useRef<HTMLElement>(null);
  const setupRef = useRef<HTMLElement>(null);
  const commandsRef = useRef<HTMLElement>(null);
  const operationsRef = useRef<HTMLElement>(null);
  const examplesRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  
  const [activeCommandIndex, setActiveCommandIndex] = useState(0);
  const [commandsPaused, setCommandsPaused] = useState(false);

  const heroInView = useInView(heroRef, 0.18);
  const setupInView = useInView(setupRef, 0.16);
  const commandsInView = useInView(commandsRef, 0.16);
  const operationsInView = useInView(operationsRef, 0.16);
  const examplesInView = useInView(examplesRef, 0.16);
  const stepsInView = useInView(stepsRef, 0.16);

  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 720;
  const isTablet = viewportWidth < 1080;
  const useStackedCommands = viewportWidth < 1040;
  const useStackedSetup = viewportWidth < 1160;
  const useStackedOperations = viewportWidth < 1220;
  const isLightTheme = theme === "light";

  const commandItems = useMemo(
    () =>
      cliFeatureCommandMeta.map((meta) => ({
        ...meta,
        ...cliFeature.commands.items[meta.key],
      })),
    [cliFeature.commands.items],
  );

  const stepItems = useMemo(
    () =>
      cliFeatureStepMeta.map((meta) => ({
        ...meta,
        ...cliFeature.steps.items[meta.key],
      })),
    [cliFeature.steps.items],
  );

  const setupItems = useMemo(
    () =>
      cliFeatureSetupMeta.map((meta) => ({
        ...meta,
        ...cliFeature.setup.items[meta.key],
      })),
    [cliFeature.setup.items],
  );

  const operationItems = useMemo(
    () =>
      cliFeatureOperationMeta.map((meta) => ({
        ...meta,
        ...cliFeature.operations.items[meta.key],
      })),
    [cliFeature.operations.items],
  );
  const featuredOperation = operationItems[0];
  const secondaryOperations = operationItems.slice(1);

  const activeCommand = commandItems[activeCommandIndex] ?? commandItems[0];

  const featuredOperationFlow = useMemo(
    () => [
      {
        ...cliFeature.operations.featuredFlow.environment,
        icon: SlidersHorizontal,
      },
      {
        ...cliFeature.operations.featuredFlow.command,
        icon: Terminal,
      },
      {
        ...cliFeature.operations.featuredFlow.feedback,
        icon: Activity,
      },
    ],
    [cliFeature.operations.featuredFlow],
  );

  useEffect(() => {
    if (!commandsInView || commandsPaused || commandItems.length < 2) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveCommandIndex((current) => (current + 1) % commandItems.length);
    }, 3400);

    return () => window.clearInterval(intervalId);
  }, [commandItems.length, commandsInView, commandsPaused]);

  const stagePadding = isPhone
    ? "102px 16px 72px"
    : isMobile
      ? "112px 20px 84px"
      : isTablet
        ? "122px 32px 96px"
        : "132px 32px 108px";
  const sectionGap = isPhone ? 76 : isMobile ? 90 : isTablet ? 108 : 124;
  const pageBackground = isLightTheme
    ? `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.018)} 16%, ${withThemeOpacity("surface", 0.42)} 42%, ${withBrandOpacity("secondary", 0.012)} 72%, ${themeColors.background} 100%)`
    : `linear-gradient(180deg, ${themeColors.background} 0%, ${withThemeOpacity("surfaceStrong", 0.26)} 20%, ${themeColors.background} 56%, ${withBrandOpacity("secondary", 0.06)} 100%)`;
  
  const panelSurface = createGlassSurface({
    angle: 154,
    strongOpacity: isLightTheme ? 0.97 : 0.92,
    surfaceOpacity: isLightTheme ? 0.95 : 0.82,
    accentOpacity: isLightTheme ? 0.04 : 0.07,
  });
  const softPanelSurface = createGlassSurface({
    angle: 156,
    strongOpacity: isLightTheme ? 0.95 : 0.9,
    surfaceOpacity: isLightTheme ? 0.93 : 0.78,
    accentOpacity: isLightTheme ? 0.03 : 0.05,
  });
  
  const commandPanelColumns = useStackedCommands
    ? "1fr"
    : "minmax(270px, 300px) minmax(0, 1fr)";
  const terminalPanelBackground =
    "linear-gradient(180deg, rgb(20 20 28 / .98) 0%, rgb(10 10 14 / .99) 100%)";
  const terminalPanelShadow = isLightTheme
    ? `0 18px 34px ${withThemeOpacity("shadow", 0.1)}`
    : `0 18px 34px ${withThemeOpacity("shadow", 0.16)}`;
  const terminalHeaderBorder = isLightTheme
    ? "1px solid rgba(91, 68, 46, 0.1)"
    : "1px solid rgb(255 255 255 / .06)";

  function createGlassSurface({
    angle,
    strongOpacity,
    surfaceOpacity,
    accentOpacity,
  }: CliGlassSurfaceOptions) {

    return `linear-gradient(${angle}deg, ${withThemeOpacity("surfaceStrong", strongOpacity)} 0%, ${withThemeOpacity("surface", surfaceOpacity)} 50%, ${withBrandOpacity("primary", accentOpacity)} 100%)`;
  }

  return (
    <main
      className="min-h-screen relative overflow-x-clip text-content"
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
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "28px 28px"
            : isMobile
              ? "38px 38px"
              : "56px 56px",
          opacity: isLightTheme ? 0.06 : 0.08,
        }}
      />

      <div
        className="relative z-1"
        style={{
          padding: stagePadding,
        }}
      >
        <div className="max-w-340 mx-auto">
          <CliHero 
            cliFeature={cliFeature}
            viewportWidth={viewportWidth}
            heroInView={heroInView}
            isLightTheme={isLightTheme}
            isPhone={isPhone}
            isTablet={isTablet}
            isMobile={isMobile}
            heroRef={heroRef}
          />

          <CliSetup 
            cliFeature={cliFeature}
            setupItems={setupItems}
            setupInView={setupInView}
            viewportWidth={viewportWidth}
            isPhone={isPhone}
            isTablet={isTablet}
            useStackedSetup={useStackedSetup}
            panelSurface={panelSurface}
            softPanelSurface={softPanelSurface}
            createGlassShadow={createGlassShadow}
            CliSectionHeading={CliSectionHeading}
            setupIconMap={setupIconMap}
            setupRef={setupRef}
            sectionGap={sectionGap}
            themeColors={themeColors}
          />

          <CliCommands 
            cliFeature={cliFeature}
            commandItems={commandItems}
            activeCommand={activeCommand}
            setActiveCommandIndex={setActiveCommandIndex}
            commandsInView={commandsInView}
            setCommandsPaused={setCommandsPaused}
            viewportWidth={viewportWidth}
            isPhone={isPhone}
            isTablet={isTablet}
            isLightTheme={isLightTheme}
            useStackedCommands={useStackedCommands}
            commandPanelColumns={commandPanelColumns}
            panelSurface={panelSurface}
            softPanelSurface={softPanelSurface}
            terminalPanelBackground={terminalPanelBackground}
            terminalPanelShadow={terminalPanelShadow}
            terminalHeaderBorder={terminalHeaderBorder}
            commandIconMap={commandIconMap}
            TerminalLine={TerminalLine}
            WindowDots={WindowDots}
            commandsRef={commandsRef}
            sectionGap={sectionGap}
          />

          <CliOperations 
            cliFeature={cliFeature}
            featuredOperation={featuredOperation}
            secondaryOperations={secondaryOperations}
            featuredOperationFlow={featuredOperationFlow}
            operationsInView={operationsInView}
            viewportWidth={viewportWidth}
            isPhone={isPhone}
            isTablet={isTablet}
            isLightTheme={isLightTheme}
            useStackedOperations={useStackedOperations}
            panelSurface={panelSurface}
            softPanelSurface={softPanelSurface}
            createGlassShadow={createGlassShadow}
            CliSectionHeading={CliSectionHeading}
            operationIconMap={operationIconMap}
            operationsRef={operationsRef}
            sectionGap={sectionGap}
            themeColors={themeColors}
            fontWeights={fontWeights}
          />

          <CliExamples 
            cliFeature={cliFeature}
            examplesInView={examplesInView}
            viewportWidth={viewportWidth}
            isPhone={isPhone}
            isTablet={isTablet}
            panelSurface={panelSurface}
            terminalPanelBackground={terminalPanelBackground}
            terminalPanelShadow={terminalPanelShadow}
            terminalHeaderBorder={terminalHeaderBorder}
            TerminalLine={TerminalLine}
            WindowDots={WindowDots}
            CliSectionHeading={CliSectionHeading}
            examplesRef={examplesRef}
            sectionGap={sectionGap}
            themeColors={themeColors}
          />

          <CliSteps 
            cliFeature={cliFeature}
            stepItems={stepItems}
            stepsInView={stepsInView}
            viewportWidth={viewportWidth}
            isPhone={isPhone}
            isTablet={isTablet}
            isMobile={isMobile}
            softPanelSurface={softPanelSurface}
            createGlassShadow={createGlassShadow}
            CliSectionHeading={CliSectionHeading}
            stepsRef={stepsRef}
            sectionGap={sectionGap}
            themeColors={themeColors}
          />
        </div>
      </div>
    </main>
  );
}
