"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Database,
  FolderGit2,
  Gauge,
  GitBranch,
  Globe2,
  type LucideIcon,
  Package,
  RotateCcw,
  Rocket,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  TerminalSquare,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  GuideMascot,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import {
  deploymentFeatureCapabilityMeta,
  deploymentFeatureEnvironmentMeta,
  deploymentFeatureFlowStageMeta,
  deploymentFeatureLogLines,
  deploymentFeatureStepMeta,
  deploymentFeatureTypeMeta,
} from "@/data/deploymentFeatureData";
import { useDeploymentFeatureI18n } from "@/hooks/useDeploymentFeatureI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { getPublicAssetUrl } from "@/lib/assets";
import {
  brandColors,
  brandGradients,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type {
  DeploymentFeatureCapabilityKey,
  DeploymentFeatureFlowStageKey,
  DeploymentFeatureStepKey,
  DeploymentFeatureTypeKey,
} from "@/types/deploymentFeature";
import { DeploymentFeaturePageStyles } from "./DeploymentFeaturePageStyles";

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

const stepIconMap: Record<DeploymentFeatureStepKey, LucideIcon> = {
  importRepo: FolderGit2,
  configure: SlidersHorizontal,
  deploy: Rocket,
  monitor: Gauge,
};

const typeIconMap: Record<DeploymentFeatureTypeKey, LucideIcon> = {
  monolith: Package,
  microservices: Boxes,
  databaseSingle: Database,
  databaseCluster: Server,
};

const capabilityIconMap: Record<DeploymentFeatureCapabilityKey, LucideIcon> = {
  oneClick: Rocket,
  gitAutomation: FolderGit2,
  releaseControl: RotateCcw,
  secretConfig: ShieldCheck,
  kubernetes: Server,
  edgeData: Globe2,
};

const flowStageIconMap: Record<DeploymentFeatureFlowStageKey, LucideIcon> = {
  push: GitBranch,
  build: Rocket,
  gitops: Boxes,
  sync: RotateCcw,
  verify: CheckCircle2,
};

const DEPLOYMENT_PAGE_IMAGE_SRC = "/feature/deployment-detail.png";

function GitHubLogo() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2C6.48 2 2 6.58 2 12.22c0 4.5 2.87 8.31 6.84 9.66.5.09.68-.22.68-.49 0-.24-.01-1.05-.01-1.9-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.11 2.91.85.09-.66.35-1.11.64-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.74 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.36 1.91-1.33 2.75-1.05 2.75-1.05.55 1.43.2 2.48.1 2.74.64.72 1.03 1.63 1.03 2.75 0 3.95-2.34 4.81-4.58 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.8 0 .27.18.59.69.49A10.25 10.25 0 0 0 22 12.22C22 6.58 17.52 2 12 2Z"
      />
    </svg>
  );
}

function GitLabLogo() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="#E24329"
        d="m12 21.58 4.42-13.61H7.58L12 21.58Z"
      />
      <path
        fill="#FC6D26"
        d="M12 21.58 7.58 7.97H1.39L12 21.58Z"
      />
      <path
        fill="#FCA326"
        d="M1.39 7.97.05 12.09a.92.92 0 0 0 .34 1.03L12 21.58 1.39 7.97Z"
      />
      <path
        fill="#FC6D26"
        d="M22.61 7.97H16.42L12 21.58 22.61 7.97Z"
      />
      <path
        fill="#FCA326"
        d="m22.61 7.97 1.34 4.12a.92.92 0 0 1-.34 1.03L12 21.58 22.61 7.97Z"
      />
      <path
        fill="#E24329"
        d="m16.42 7.97-1.9-5.84a.48.48 0 0 0-.91 0L12 7.97h4.42Z"
      />
      <path
        fill="#E24329"
        d="M12 7.97 10.39 2.13a.48.48 0 0 0-.91 0l-1.9 5.84H12Z"
      />
    </svg>
  );
}

function KubernetesLogo({
  size = 34,
}: {
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 722.8 702"
      width={size}
      height={size}
      aria-label="Kubernetes logo"
      role="img"
    >
      <path
        fill="#326CE5"
        d="M365 185a47 46 0 0 0-18 4L103 306a47 46 0 0 0-25 32L18 600a47 46 0 0 0 6 35 47 46 0 0 0 3 4l169 210a47 46 0 0 0 36 18h271a47 46 0 0 0 37-18l169-210a47 46 0 0 0 9-39l-60-263a47 46 0 0 0-26-31L388 189a47 46 0 0 0-23-4z"
        transform="translate(-6 -175)"
      />
      <path
        fill="#FFF"
        d="M368 274c-8 0-15 7-15 16v4l2 14 2 27c-1 3-3 6-5 7v7a190 190 0 0 0-122 58l-6-3c-2 0-5 1-8-1l-20-18-10-10-3-3c-3-2-7-4-10-4-5 0-9 2-12 5-5 7-3 16 4 22l3 3 12 7 22 15c2 2 3 7 3 8l5 5c-26 37-37 84-30 131l-6 2c-2 2-4 6-7 7l-26 4-14 1-4 1c-9 2-14 10-13 18 2 8 11 12 19 11h1v-1h4l13-5c9-4 17-7 25-8l9 3 6-1c15 45 45 82 84 105l-2 7c1 2 2 5 1 8l-13 24-8 11-2 4c-4 8-1 18 6 21 8 4 17 0 20-8l2-4 5-13c3-10 6-20 11-27l6-3 3-6a189 189 0 0 0 135 1l4 5c2 1 5 2 7 5l10 24 4 14 2 4c4 8 13 11 20 8 8-4 10-13 7-21l-2-4-8-12c-6-8-10-15-13-23-1-4 0-6 1-8l-2-6c40-24 70-62 84-106l6 1c2-2 4-4 8-3 8 1 16 4 26 7l13 5 4 1c9 2 17-3 19-10 2-8-4-16-12-18l-5-1-14-1c-10-1-18-2-26-5-3-1-5-5-6-6l-6-2a189 189 0 0 0-31-131l6-5c0-3 0-5 2-8 6-6 13-10 22-16l12-7 4-2c7-6 8-16 3-22s-15-7-22-1l-3 2-10 11c-7 7-13 13-19 17-3 2-7 2-9 1l-6 4c-31-33-75-54-121-58v-7c-2-2-5-3-5-7-1-8 0-16 1-27l2-14v-4c0-9-6-16-14-16zm-19 113-4 77a13 13 0 0 1-21 10l-63-44a151 151 0 0 1 88-43zm37 0c33 5 64 20 88 43l-63 44a13 13 0 0 1-21-10zm-148 71 58 52a13 13 0 0 1-5 22l-74 22c-4-35 4-68 21-96zm259 0a153 153 0 0 1 22 95l-74-21a13 13 0 0 1-5-22h-1l58-52zm-141 56h23l15 18-5 23-21 10-21-10-6-23zm75 62h3l77 13c-12 32-33 59-61 77l-30-72a13 13 0 0 1 11-18zm-128 1a13 13 0 0 1 12 18l-29 71c-27-18-49-44-61-77l76-12h2zm64 31c2-1 4 0 6 1 3 1 5 3 6 5l38 68a154 154 0 0 1-98-1l37-67c3-4 7-6 11-6z"
        transform="translate(-6 -175)"
      />
    </svg>
  );
}

function PrometheusLogo({
  size = 24,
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
  width = 22,
  height = 24,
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
        <linearGradient id="deployment-grafana-gradient" x1="49.995%" x2="49.995%" y1="122.45%" y2="31.139%">
          <stop offset="0%" stopColor="#FFF100" />
          <stop offset="100%" stopColor="#F05A28" />
        </linearGradient>
      </defs>
      <path
        fill="url(#deployment-grafana-gradient)"
        d="M255.59 122.775c-.46-4.675-1.226-10.04-2.759-16.017a98.01 98.01 0 0 0-7.204-19.16 106.69 106.69 0 0 0-13.412-20.54c-2.222-2.681-4.675-5.287-7.28-7.816 3.908-15.558-4.752-29.046-4.752-29.046-14.945-.92-24.448 4.675-27.973 7.204-.613-.23-1.15-.537-1.763-.767-2.529-.996-5.135-1.992-7.894-2.835a130.374 130.374 0 0 0-8.277-2.3c-2.835-.69-5.67-1.226-8.583-1.686-.537-.076-.996-.153-1.533-.23C157.646 8.738 138.946 0 138.946 0c-20.922 13.258-24.831 31.805-24.831 31.805s-.077.383-.23 1.073c-1.15.307-2.299.69-3.449.996-1.609.46-3.218 1.073-4.751 1.686a123.11 123.11 0 0 0-4.752 1.916 117.205 117.205 0 0 0-9.35 4.599c-2.989 1.686-5.9 3.525-8.737 5.441l-.766-.307c-28.97-11.036-54.643 2.223-54.643 2.223-2.376 30.809 11.572 50.198 14.331 53.724-.69 1.916-1.303 3.832-1.916 5.748-2.146 6.974-3.755 14.101-4.751 21.535-.154 1.073-.307 2.146-.384 3.219C7.894 146.916 0 173.97 0 173.97c22.302 25.674 48.359 27.283 48.359 27.283l.077-.076c3.295 5.9 7.127 11.495 11.419 16.783a111.904 111.904 0 0 0 5.671 6.362c-8.124 23.298 1.15 42.61 1.15 42.61 24.83.92 41.155-10.882 44.603-13.564a84.473 84.473 0 0 0 7.511 2.222 109.703 109.703 0 0 0 23.298 3.449c1.916.076 3.909.153 5.825.076H150.672l1.226-.076v.076c11.726 16.708 32.265 19.084 32.265 19.084 14.638-15.405 15.48-30.733 15.48-34.028v-1.38c3.066-2.145 5.979-4.445 8.738-6.974 5.824-5.288 10.959-11.342 15.25-17.857l1.15-1.839c16.554.92 28.28-10.27 28.28-10.27-2.759-17.243-12.569-25.673-14.638-27.283l-.766-.536c.076-1.073.153-2.07.23-3.142.153-1.84.153-3.756.153-5.595v-2.913l-.153-2.989c-.307-1.916-.613-3.756-1.073-5.672-1.763-7.433-4.675-14.484-8.43-20.845a70.373 70.373 0 0 0-14.025-16.707c-5.365-4.752-11.42-8.584-17.704-11.42-6.36-2.835-12.952-4.675-19.543-5.518-3.295-.46-6.59-.613-9.886-.536h-2.453l-1.226.077c-.46 0-.92.076-1.303.076a51.958 51.958 0 0 0-4.981.69c-6.591 1.226-12.799 3.602-18.24 6.897-5.441 3.296-10.193 7.358-14.025 11.956a54.7 54.7 0 0 0-8.89 15.021 52.857 52.857 0 0 0-3.525 16.094c-.077 1.303-.077 2.683-.077 3.986v.996l.077 1.073c.076.613.076 1.303.153 1.916.23 2.682.766 5.288 1.456 7.74 1.456 4.982 3.755 9.503 6.59 13.335 2.836 3.832 6.285 6.975 9.887 9.504 3.602 2.452 7.51 4.215 11.343 5.364 3.832 1.15 7.664 1.61 11.266 1.61H154.58l1.073-.077c.383 0 .766-.077 1.15-.077l.383-.077c.23 0 .46-.076.69-.076.46-.077.843-.154 1.303-.23.46-.077.843-.154 1.226-.307.843-.153 1.61-.46 2.376-.69 1.533-.536 3.066-1.15 4.368-1.839 1.38-.69 2.606-1.533 3.832-2.3.307-.23.69-.459.997-.766 1.226-.996 1.456-2.835.46-4.061-.844-1.073-2.376-1.38-3.603-.69l-.92.46a24.914 24.914 0 0 1-3.295 1.38c-1.15.382-2.375.689-3.602.919-.613.076-1.226.153-1.916.23-.306 0-.613.076-.996.076h-1.84l-1.149-.076c-.153 0-.383 0-.536-.077-.383-.077-.69-.077-1.073-.153-2.836-.383-5.671-1.226-8.354-2.453a29.275 29.275 0 0 1-7.74-5.058c-2.376-2.146-4.445-4.675-6.055-7.587-1.61-2.912-2.759-6.131-3.295-9.503-.23-1.686-.383-3.449-.307-5.135 0-.46.077-.92.077-1.38v-.613c0-.23.077-.46.077-.69.076-.919.23-1.839.383-2.758 1.303-7.358 4.981-14.562 10.653-20.003 1.456-1.38 2.988-2.606 4.598-3.755a31.705 31.705 0 0 1 5.211-2.99 35.739 35.739 0 0 1 5.672-2.068c1.915-.537 3.908-.844 5.977-1.073.997-.077 1.993-.154 3.066-.154h2.376l.843.077c2.222.153 4.368.46 6.514.996 4.292.92 8.507 2.53 12.415 4.675 7.818 4.369 14.485 11.113 18.547 19.237 2.07 4.061 3.525 8.43 4.215 12.951.153 1.15.307 2.3.383 3.45l.077.842.077.843v3.296c0 .536-.077 1.456-.077 1.992-.077 1.227-.23 2.53-.383 3.756s-.383 2.452-.613 3.678a49.548 49.548 0 0 1-.843 3.602 64.129 64.129 0 0 1-2.3 7.128 62.417 62.417 0 0 1-7.204 13.105c-5.9 8.124-13.948 14.715-23.144 18.93-4.599 2.069-9.427 3.602-14.408 4.368-2.453.46-4.982.69-7.511.766h-3.832a36.08 36.08 0 0 1-4.062-.23c-5.365-.383-10.653-1.379-15.864-2.835-5.135-1.456-10.116-3.525-14.868-5.978-9.427-5.058-17.933-11.956-24.524-20.31a79.015 79.015 0 0 1-8.584-13.334 79.197 79.197 0 0 1-5.671-14.638c-1.38-5.058-2.223-10.193-2.606-15.405l-.077-.996v-6.821c.077-2.529.307-5.211.614-7.817.306-2.606.766-5.288 1.302-7.894.537-2.605 1.15-5.211 1.916-7.817a102.856 102.856 0 0 1 5.442-14.791c4.368-9.35 10.04-17.704 16.86-24.371 1.686-1.686 3.449-3.22 5.288-4.752a78.196 78.196 0 0 1 5.748-4.138c1.916-1.303 3.985-2.453 6.055-3.526a39.773 39.773 0 0 1 3.142-1.533l3.219-1.379c2.146-.92 4.368-1.686 6.667-2.376.537-.153 1.15-.306 1.686-.536.537-.154 1.15-.307 1.686-.46 1.15-.307 2.3-.613 3.45-.843.536-.153 1.149-.23 1.762-.383.613-.154 1.15-.23 1.763-.384.613-.076 1.15-.23 1.762-.306l.843-.153.92-.154c.613-.076 1.15-.153 1.763-.23.69-.076 1.302-.153 1.992-.23.537-.076 1.456-.153 1.993-.23.383-.076.843-.076 1.226-.153l.843-.076.383-.077h.46c.69-.077 1.303-.077 1.993-.153l.996-.077h.767c.536 0 1.149-.076 1.685-.076a98.944 98.944 0 0 1 6.745 0c4.445.153 8.813.69 13.028 1.456 8.507 1.61 16.478 4.291 23.758 7.893 7.28 3.526 13.719 7.894 19.39 12.646.383.306.69.613 1.073.92.306.306.69.613.996.92.69.612 1.303 1.225 1.993 1.838.69.614 1.303 1.227 1.916 1.84a44.302 44.302 0 0 1 1.839 1.916c2.376 2.529 4.598 5.058 6.59 7.664a98.897 98.897 0 0 1 9.734 15.25l.46.92.46.92c.306.613.613 1.226.843 1.84.306.613.536 1.149.843 1.762.23.613.536 1.15.766 1.763.92 2.299 1.84 4.521 2.53 6.59 1.149 3.373 1.992 6.362 2.682 8.967a2.043 2.043 0 0 0 2.299 1.61c1.15-.077 1.992-.996 1.992-2.146.077-2.759 0-6.054-.383-9.81Z"
      />
    </svg>
  );
}

function DeploymentMascot({
  autoMessageKey,
  autoShowMessage,
  className,
  greetingText,
  variant,
}: {
  autoMessageKey: string;
  autoShowMessage: boolean;
  className?: string;
  greetingText: string;
  variant: "preview" | "types" | "logs";
}) {
  return (
    <GuideMascot
      autoHideMs={2800}
      autoMessageKey={autoMessageKey}
      autoShowMessage={autoShowMessage}
      className={className}
      greetingText={greetingText}
      showGreetingOnHover
      style={
        variant === "logs"
          ? {
              transform: "scale(0.82)",
              transformOrigin: "left center",
            }
          : variant === "types"
            ? {
                transform: "scale(0.94)",
                transformOrigin: "top left",
              }
          : undefined
      }
    />
  );
}

function DeploymentDockIcon({ children }: { children: ReactNode }) {
  return <div className="deployment-preview-floating-dock-icon">{children}</div>;
}

export function DeploymentFeaturePageContent() {
  const { deploymentFeature } = useDeploymentFeatureI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const previewRef = useRef<HTMLElement>(null);
  const typesRef = useRef<HTMLElement>(null);
  const capabilitiesRef = useRef<HTMLElement>(null);
  const flowRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const logsRef = useRef<HTMLElement>(null);
  const logStreamRef = useRef<HTMLPreElement>(null);
  const previewInView = useInView(previewRef, 0.12);
  const typesInView = useInView(typesRef, 0.12);
  const capabilitiesInView = useInView(capabilitiesRef, 0.12);
  const flowInView = useInView(flowRef, 0.12);
  const stepsInView = useInView(stepsRef, 0.12);
  const logsInView = useInView(logsRef, 0.12);
  const [visibleLogCount, setVisibleLogCount] = useState(0);
  const isLightTheme = theme === "light";
  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth < 1120;
  const isStackedLayout = viewportWidth < 980;
  const isCompactDesktop = viewportWidth < 1320;
  const sectionGapSm = isPhone ? 56 : isMobile ? 68 : isTablet ? 84 : 96;
  const sectionGapMd = isPhone ? 64 : isMobile ? 78 : isTablet ? 98 : 116;
  const sectionGapLg = isPhone ? 72 : isMobile ? 90 : isTablet ? 112 : 132;
  const softGlassShadow = (lightOpacity: number, darkOpacity: number) =>
    createGlassShadow(isLightTheme ? lightOpacity : darkOpacity);

  useEffect(() => {
    if (!logsInView) {
      const resetTimeoutId = window.setTimeout(() => {
        setVisibleLogCount(0);
      }, 0);

      return () => window.clearTimeout(resetTimeoutId);
    }

    const totalLines = deploymentFeatureLogLines.length;
    const delay =
      visibleLogCount === 0 ? 220 : visibleLogCount >= totalLines ? 1600 : 240;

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
      className="deployment-page-shell"
      style={{
        minHeight: "100vh",
        position: "relative",
        overflowX: "clip",
        color: themeColors.text,
        background: isLightTheme
          ? `linear-gradient(180deg, #fffdfa 0%, ${withBrandOpacity("primary", 0.06)} 18%, #fff9f4 44%, ${themeColors.background} 100%)`
          : `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.06)} 18%, ${themeColors.background} 46%, ${withBrandOpacity("secondary", 0.035)} 100%)`,
      }}
    >
      <DeploymentFeaturePageStyles />
      <CursorGlow />
      <Particles />
      <Navbar />

      <div
        className="deployment-page-grid"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", isLightTheme ? 0.07 : 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", isLightTheme ? 0.07 : 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "34px 34px"
            : isMobile
              ? "42px 42px"
              : isTablet
                ? "54px 54px"
                : "72px 72px",
          opacity: isLightTheme ? 0.42 : 0.18,
          pointerEvents: "none",
        }}
      />
      <div
        className="deployment-page-orb"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 118,
          left: isPhone ? -80 : isMobile ? -40 : 20,
          width: isPhone ? 180 : isMobile ? 240 : 360,
          height: isPhone ? 180 : isMobile ? 240 : 360,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", isLightTheme ? 0.18 : 0.14)} 0%, transparent 68%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />
      <div
        className="deployment-page-orb"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 520,
          right: isPhone ? -90 : isMobile ? -60 : -20,
          width: isPhone ? 220 : isMobile ? 280 : 420,
          height: isPhone ? 220 : isMobile ? 280 : 420,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", isLightTheme ? 0.13 : 0.1)} 0%, transparent 70%)`,
          filter: "blur(22px)",
          pointerEvents: "none",
        }}
      />

      <section
        className="deployment-page-stage"
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          padding: isPhone
            ? "106px 14px 72px"
            : isMobile
              ? "118px 20px 80px"
              : isTablet
                ? "128px 30px 94px"
                : isCompactDesktop
                  ? "136px 44px 106px"
                  : "140px 64px 112px",
        }}
      >
        <section
          ref={previewRef}
          className={
            previewInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-preview"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-preview"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "70ms",
            maxWidth: 1160,
            margin: "0 auto",
            position: "relative",
          }}
          data-guide-side="left"
        >
          <div
            className="deployment-section-head deployment-feature-hero-head"
            style={{
              maxWidth: 760,
              margin: "0 auto",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.94 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.preview.topTag} />
            </div>

            <h1
              style={{
                margin: isPhone ? "18px 0 0" : "22px 0 0",
                color: themeColors.text,
                ...typography.display,
                fontSize: isPhone
                  ? "clamp(38px, 12vw, 56px)"
                  : isMobile
                    ? "clamp(48px, 8vw, 72px)"
                    : "clamp(60px, 5.6vw, 86px)",
                lineHeight: isPhone ? 1.02 : 0.98,
                letterSpacing: isPhone ? "-1.8px" : "-2.8px",
              }}
            >
              <span style={{ display: "block" }}>
                <LocalizedText text={deploymentFeature.hero.titleLineOne} />
              </span>
              <span style={{ display: "block" }}>
                <LocalizedText text={deploymentFeature.hero.titleLineTwo} />{" "}
                <span
                  className="deployment-title-accent"
                  style={{
                    background: brandGradients.horizontal,
                  }}
                >
                  <LocalizedText text={deploymentFeature.hero.titleAccent} />
                </span>
              </span>
            </h1>

            <p
              style={{
                margin: isPhone ? "16px auto 0" : "18px auto 0",
                maxWidth: 620,
                color: themeColors.textMuted,
                ...typography.body,
                fontSize: isPhone ? 15 : 17,
                lineHeight: 1.72,
              }}
            >
              <LocalizedText text={deploymentFeature.hero.description} />
            </p>
          </div>

          <div
            className="deployment-preview-shell"
            style={{
              position: "relative",
              marginTop: isPhone ? 26 : 34,
              padding: isPhone ? "0" : "6px 0 0",
            }}
          >
            {!isMobile ? (
              <div
                className="deployment-preview-floating-dock deployment-preview-floating-badge-wrap deployment-preview-floating-badge-top-right"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: isTablet ? -8 : -10,
                  right: isTablet ? 8 : 14,
                  zIndex: 4,
                }}
              >
                <div className="deployment-preview-floating-badge">
                  <span className="deployment-preview-kubernetes-mark">
                    <KubernetesLogo size={isTablet ? 30 : 34} />
                  </span>
                </div>
              </div>
            ) : null}

            {!isMobile ? (
              <div
                style={{
                  position: "absolute",
                  left: isTablet ? -18 : isCompactDesktop ? -36 : -74,
                  top: "50%",
                  zIndex: 4,
                  transform: "translateY(-50%)",
                }}
              >
                <DeploymentMascot
                  autoMessageKey="preview"
                  autoShowMessage={previewInView}
                  className="deployment-mini-mascot deployment-preview-mascot"
                  greetingText={deploymentFeature.mascot.preview}
                  variant="preview"
                />
              </div>
            ) : null}

            <div
              className="deployment-preview-board"
              style={{
                position: "relative",
                borderRadius: isPhone ? "var(--radius-xl)" : "var(--radius-2xl)",
                padding: isPhone ? "14px" : isTablet ? "18px" : "22px",
                border: createGlassBorder(isLightTheme ? 0.08 : 0.14),
                background: createGlassSurface({
                  angle: 158,
                  strongOpacity: isLightTheme ? 0.98 : 0.22,
                  surfaceOpacity: isLightTheme ? 0.94 : 0.14,
                  accentOpacity: isLightTheme ? 0.04 : 0.08,
                }),
                boxShadow: softGlassShadow(0.05, 0.12),
              }}
            >
              <div
                className="deployment-preview-window-bar"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  minHeight: isPhone ? 42 : 48,
                  paddingBottom: isPhone ? 12 : 14,
                  marginBottom: isPhone ? 12 : 16,
                  borderBottom: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flex: "0 0 auto",
                  }}
                >
                  {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
                    <span
                      key={color}
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: color,
                        boxShadow: `0 0 12px ${color}40`,
                      }}
                    />
                  ))}
                </div>

                <div
                  style={{
                    minWidth: 0,
                    flex: "1 1 auto",
                    textAlign: "center",
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <LocalizedText text={deploymentFeature.preview.panelTitle} />
                </div>

                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 30,
                    padding: "0 12px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.14)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.92)} 100%)`
                      : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.14)} 0%, rgb(12 12 12 / 0.68) 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    flex: "0 0 auto",
                  }}
                >
                  <span
                    className="deployment-status-dot"
                    aria-hidden="true"
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: "#4ade80",
                      boxShadow: "0 0 0 5px rgb(74 222 128 / 0.18)",
                    }}
                  />
                  <LocalizedText text={deploymentFeature.preview.topStatus} />
                </div>
              </div>

              <div
                className="deployment-preview-meta-row"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: isPhone ? 12 : 16,
                }}
              >
                <div
                  className="deployment-preview-meta-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 36,
                    padding: "0 14px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                      : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.16)} 0%, rgb(12 12 12 / 0.72) 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <CheckCircle2 size={14} color="#4ade80" />
                  <LocalizedText text={deploymentFeature.preview.topStatus} />
                </div>

                <div
                  className="deployment-preview-meta-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 36,
                    padding: "0 14px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withBrandOpacity("primary", 0.06)} 100%)`
                      : "rgb(12 12 12 / 0.6)",
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <Globe2 size={13} color={brandColors.primary} />
                  {deploymentFeature.preview.domainValue}
                </div>
              </div>

              <div
                className="deployment-preview-image-frame"
                style={{
                  position: "relative",
                  aspectRatio: "1440 / 967",
                  minHeight: isPhone ? 228 : undefined,
                  borderRadius: isPhone
                    ? "calc(var(--radius-xl) - 4px)"
                    : "calc(var(--radius-2xl) - 6px)",
                  overflow: "hidden",
                  border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.05 : 0.08)}`,
                  background: isLightTheme ? "#f7f1e8" : "#0b0b0b",
                }}
              >
                <Image
                  src={getPublicAssetUrl(DEPLOYMENT_PAGE_IMAGE_SRC)}
                  alt={deploymentFeature.preview.panelTitle}
                  fill
                  preload
                  sizes="(max-width: 640px) calc(100vw - 28px), (max-width: 768px) calc(100vw - 40px), (max-width: 1120px) calc(100vw - 72px), 1080px"
                  className="deployment-preview-screenshot"
                  style={{
                    objectFit: "cover",
                    objectPosition: "50% 50%",
                    transform: isPhone
                      ? "scale(1.08)"
                      : isMobile
                        ? "scale(1.05)"
                        : "scale(1.01)",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      isLightTheme
                        ? "linear-gradient(180deg, rgb(255 255 255 / .06) 0%, rgb(255 255 255 / .03) 46%, rgb(248 239 229 / .08) 100%)"
                        : "linear-gradient(180deg, rgb(10 10 10 / .03) 0%, rgb(10 10 10 / .05) 54%, rgb(10 10 10 / .18) 100%)",
                  }}
                />
              </div>
            </div>

            {!isMobile ? (
              <div
                className="deployment-preview-floating-dock deployment-preview-floating-dock-left"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: isTablet ? -10 : 8,
                  bottom: isTablet ? -24 : -28,
                  zIndex: 4,
                }}
              >
                <DeploymentDockIcon>
                  <GitLabLogo />
                </DeploymentDockIcon>
                <DeploymentDockIcon>
                  <GitHubLogo />
                </DeploymentDockIcon>
              </div>
            ) : null}

            {!isMobile ? (
              <div
                className="deployment-preview-floating-dock deployment-preview-floating-dock-right"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  right: isTablet ? 10 : 28,
                  bottom: isTablet ? -22 : -26,
                  zIndex: 4,
                }}
              >
                <DeploymentDockIcon>
                  <PrometheusLogo size={24} />
                </DeploymentDockIcon>
                <DeploymentDockIcon>
                  <GrafanaLogo width={22} height={24} />
                </DeploymentDockIcon>
              </div>
            ) : null}

            {isMobile ? (
              <div style={{ marginTop: 16, display: "grid", gap: 14 }}>
                <div
                  className="deployment-preview-mobile-tools"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <div className="deployment-preview-floating-dock deployment-preview-mobile-dock">
                    <DeploymentDockIcon>
                      <GitLabLogo />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <GitHubLogo />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <span className="deployment-preview-kubernetes-mark">
                        <KubernetesLogo size={24} />
                      </span>
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <PrometheusLogo size={22} />
                    </DeploymentDockIcon>
                    <DeploymentDockIcon>
                      <GrafanaLogo width={20} height={22} />
                    </DeploymentDockIcon>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  <DeploymentMascot
                    autoMessageKey="preview"
                    autoShowMessage={previewInView}
                    className="deployment-mini-mascot deployment-preview-mascot"
                    greetingText={deploymentFeature.mascot.preview}
                    variant="preview"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section
          ref={stepsRef}
          className={
            stepsInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-steps"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-steps"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "70ms",
            maxWidth: 1140,
            margin: `${sectionGapSm}px auto 0`,
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 720, margin: "0 auto", textAlign: "center" }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.steps.eyebrow} />
            </div>
            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.steps.titleLineOne} />
            </h2>
            <h3
              style={{
                margin: "4px 0 0",
                ...typography.title,
                fontSize: isPhone ? 28 : isTablet ? 34 : 40,
                lineHeight: isPhone ? 1.08 : 1.04,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <span
                className="deployment-title-accent"
                style={{
                  background: brandGradients.horizontal,
                }}
              >
                <LocalizedText text={deploymentFeature.steps.titleLineTwo} />
              </span>
            </h3>
            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 520,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.72,
              }}
            >
              <LocalizedText text={deploymentFeature.steps.description} />
            </p>
          </div>

          <div
            className="deployment-step-rail"
            style={{
              marginTop: isPhone ? 26 : 34,
              display: "grid",
              gridTemplateColumns: isPhone
                ? "1fr"
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(4, minmax(0, 1fr))",
              gap: isPhone ? 18 : isMobile ? 16 : 18,
              alignItems: "stretch",
            }}
          >
            {deploymentFeatureStepMeta.map((item) => {
              const Icon = stepIconMap[item.key];
              const copy = deploymentFeature.steps.items[item.key];

              return (
                <div
                  key={item.key}
                  style={{
                    position: "relative",
                    paddingTop: isPhone ? 18 : 28,
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: isPhone ? 22 : "50%",
                      transform: isPhone ? "none" : "translateX(-50%)",
                      zIndex: 2,
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                      background: `linear-gradient(180deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withBrandOpacity("primary", 0.1)} 100%)`,
                      boxShadow: `0 6px 14px ${withBrandOpacity("primary", 0.08)}`,
                      color: item.accent,
                      ...typography.caption,
                      fontWeight: fontWeights.black,
                    }}
                  >
                    {item.stepNumber}
                  </div>

                  <div
                    className="deployment-step-card"
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                      flex: 1,
                      minHeight: isPhone ? 176 : 212,
                      padding: isPhone ? "24px 18px 18px" : "28px 18px 20px",
                      borderRadius: isPhone ? 22 : 24,
                      border: createGlassBorder(isLightTheme ? 0.14 : 0.18),
                      background: createGlassSurface({
                        strongOpacity: isLightTheme ? 0.96 : 0.28,
                        surfaceOpacity: isLightTheme ? 0.9 : 0.18,
                        accentOpacity: 0.08,
                      }),
                      boxShadow: softGlassShadow(0.05, 0.1),
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 18,
                        display: "grid",
                        placeItems: "center",
                        background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                        border: `1px solid ${item.accent}36`,
                        color: item.accent,
                      }}
                    >
                      <Icon size={24} />
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gap: 0,
                        flex: 1,
                      }}
                    >
                      <h4
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 18,
                          minHeight: isPhone ? undefined : 52,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h4>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                          lineHeight: 1.68,
                        }}
                      >
                        <LocalizedText text={copy.desc} />
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          ref={typesRef}
          className={
            typesInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-types"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-types"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "72ms",
            maxWidth: 1180,
            margin: `${sectionGapLg}px auto 0`,
          }}
          data-guide-side="left"
        >
          <div
            className="deployment-section-head"
            style={{
              maxWidth: 760,
              margin: "0 auto",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.types.eyebrow} />
            </div>

            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.types.title} />
            </h2>

            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 700,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.74,
              }}
            >
              <LocalizedText text={deploymentFeature.types.description} />
            </p>
          </div>

          <div
            className="deployment-types-layout"
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "1fr"
                : isStackedLayout
                  ? "1fr"
                  : isTablet
                  ? "minmax(264px, 314px) minmax(0, 1fr)"
                  : "minmax(300px, 348px) minmax(0, 1fr)",
              gap: isPhone ? 22 : isTablet ? 24 : 40,
              alignItems: "start",
              marginTop: isPhone ? 26 : 34,
            }}
          >
            <div
              className="deployment-types-aside"
              style={{
                position: isStackedLayout ? "relative" : "sticky",
                top: isStackedLayout ? undefined : 116,
                alignSelf: "start",
                display: "block",
              }}
            >
              <div
                className="deployment-types-aside-panel"
                style={{
                  position: "relative",
                  padding: isPhone ? "20px 16px 18px" : "24px 22px 20px",
                  borderRadius: isPhone ? 24 : 30,
                  border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                  background: createGlassSurface({
                    strongOpacity: isLightTheme ? 0.96 : 0.26,
                    surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                    accentOpacity: 0.1,
                  }),
                  boxShadow: softGlassShadow(0.05, 0.1),
                  display: "grid",
                  justifyItems: isMobile ? "center" : "start",
                  gap: 18,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    justifyContent: isMobile ? "center" : "flex-start",
                  }}
                >
                  <DeploymentMascot
                    autoMessageKey="types"
                    autoShowMessage={typesInView}
                    className="deployment-mini-mascot deployment-types-mascot"
                    greetingText={deploymentFeature.mascot.types}
                    variant="types"
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 10,
                    width: "100%",
                  }}
                >
                  {deploymentFeatureTypeMeta.map((item, index) => (
                    <div
                      key={item.key}
                      className="deployment-types-index-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "42px minmax(0, 1fr)",
                        alignItems: "center",
                        gap: 12,
                        minHeight: 56,
                        padding: "10px 12px",
                        borderRadius: 18,
                        border: `1px solid ${item.accent}26`,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                          : `linear-gradient(180deg, rgb(12 12 12 / .54) 0%, ${item.accent}14 100%)`,
                        color: themeColors.text,
                        width: "100%",
                      }}
                    >
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          background: `${item.accent}18`,
                          border: `1px solid ${item.accent}26`,
                          color: item.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.black,
                        }}
                      >
                        0{index + 1}
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gap: 2,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            whiteSpace: "normal",
                            lineHeight: 1.4,
                          }}
                        >
                          <LocalizedText
                            text={deploymentFeature.types.items[item.key].title}
                          />
                        </span>
                        <span
                          style={{
                            color: item.accent,
                            ...typography.caption,
                            fontSize: 11,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            fontWeight: fontWeights.black,
                          }}
                        >
                          <LocalizedText text={deploymentFeature.types.detailLabel} />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div
              className="deployment-types-stack"
              style={{
                display: "grid",
                gap: isPhone ? 16 : 18,
              }}
            >
              {deploymentFeatureTypeMeta.map((item, index) => {
                const Icon = typeIconMap[item.key];
                const copy = deploymentFeature.types.items[item.key];

                return (
                  <article
                    key={item.key}
                    className="deployment-type-card"
                    style={{
                      position: "relative",
                      padding: isPhone
                        ? "22px 18px"
                        : isTablet
                          ? "26px 24px"
                          : "28px 28px",
                      borderRadius: isPhone ? 24 : 30,
                      border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                      background: createGlassSurface({
                        strongOpacity: isLightTheme ? 0.97 : 0.28,
                        surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                        accentOpacity: 0.08,
                      }),
                      boxShadow: softGlassShadow(0.05, 0.1),
                      minHeight: isPhone ? undefined : 404,
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gap: isPhone ? 18 : 20,
                      }}
                    >
                      <div
                        className="deployment-type-card-head"
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 16,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 14,
                            minWidth: 0,
                            flex: "1 1 420px",
                          }}
                        >
                          <div
                            style={{
                              width: isPhone ? 56 : 62,
                              height: isPhone ? 56 : 62,
                              borderRadius: 18,
                              display: "grid",
                              placeItems: "center",
                              background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                              border: `1px solid ${item.accent}36`,
                              color: item.accent,
                              boxShadow: `0 8px 16px ${item.accent}12`,
                              flex: "0 0 auto",
                            }}
                          >
                            <Icon size={30} />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 8,
                                minHeight: 30,
                                padding: "0 12px",
                                borderRadius: "var(--radius-pill)",
                                border: `1px solid ${item.accent}26`,
                                background: `${item.accent}12`,
                                color: item.accent,
                                ...typography.caption,
                                fontWeight: fontWeights.black,
                                marginBottom: 10,
                              }}
                            >
                              0{index + 1}
                            </div>

                            <h3
                              style={{
                                margin: 0,
                                color: themeColors.text,
                                ...typography.title,
                                fontSize: isPhone ? 24 : 30,
                                lineHeight: 1.08,
                                fontWeight: fontWeights.black,
                                textWrap: "balance",
                              }}
                            >
                              <LocalizedText text={copy.title} />
                            </h3>
                          </div>
                        </div>

                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            minHeight: 34,
                            padding: "0 14px",
                            borderRadius: "var(--radius-pill)",
                            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                            background: isLightTheme
                              ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                              : `linear-gradient(180deg, rgb(12 12 12 / .58) 0%, ${item.accent}12 100%)`,
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: item.accent,
                            }}
                          />
                          <LocalizedText text={deploymentFeature.types.detailLabel} />
                        </span>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          color: themeColors.textMuted,
                          ...typography.body,
                          lineHeight: 1.76,
                          maxWidth: 780,
                        }}
                      >
                        <LocalizedText text={copy.description} />
                      </p>

                      <div
                        className="deployment-type-details-grid"
                        style={{
                          display: "grid",
                          gridTemplateColumns: isPhone ? "1fr" : "repeat(2, minmax(0, 1fr))",
                          gap: 12,
                        }}
                      >
                        {(
                          [
                            ["runtime", copy.details.runtime],
                            ["release", copy.details.release],
                            ["bestFor", copy.details.bestFor],
                            ["operations", copy.details.operations],
                          ] as const
                        ).map(([detailKey, detailValue]) => (
                          <div
                            key={`${item.key}-${detailKey}`}
                            className="deployment-type-detail-card"
                            style={{
                              display: "grid",
                              gap: 8,
                              alignContent: "start",
                              minHeight: isPhone ? 124 : 138,
                              padding: "16px 16px",
                              borderRadius: 20,
                              border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                              background: isLightTheme
                                ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.97)} 0%, ${item.accent}10 100%)`
                                : `linear-gradient(180deg, rgb(12 12 12 / .56) 0%, ${item.accent}12 100%)`,
                            }}
                          >
                            <span
                              style={{
                                color: item.accent,
                                ...typography.caption,
                                fontWeight: fontWeights.black,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                              }}
                            >
                              <LocalizedText
                                text={deploymentFeature.types.labels[detailKey]}
                              />
                            </span>
                            <p
                              style={{
                                margin: 0,
                                color: themeColors.text,
                                ...typography.bodySm,
                                lineHeight: 1.66,
                              }}
                            >
                              <LocalizedText text={detailValue} />
                            </p>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            minHeight: 30,
                            width: "fit-content",
                            padding: "0 12px",
                            borderRadius: "var(--radius-pill)",
                            border: `1px solid ${item.accent}24`,
                            background: `${item.accent}10`,
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: item.accent,
                            }}
                          />
                          <LocalizedText text={deploymentFeature.types.highlightLabel} />
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gap: 10,
                          }}
                        >
                          {copy.highlights.map((highlight) => (
                            <div
                              key={`${item.key}-${highlight}`}
                              className="deployment-type-highlight"
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 10,
                                minHeight: 48,
                                padding: "13px 14px",
                                borderRadius: 18,
                                border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                                background: isLightTheme
                                  ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                                  : `linear-gradient(180deg, rgb(12 12 12 / .54) 0%, ${item.accent}14 100%)`,
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  width: 10,
                                  height: 10,
                                  marginTop: 4,
                                  borderRadius: "50%",
                                  background: item.accent,
                                  boxShadow: `0 0 0 6px ${item.accent}14`,
                                  flex: "0 0 auto",
                                }}
                              />
                              <span
                                style={{
                                  color: themeColors.text,
                                  ...typography.bodySm,
                                  lineHeight: 1.6,
                                  fontWeight: fontWeights.medium,
                                }}
                              >
                                <LocalizedText text={highlight} />
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          ref={capabilitiesRef}
          className={
            capabilitiesInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-capabilities"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-capabilities"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "78ms",
            maxWidth: 1160,
            margin: `${sectionGapMd}px auto 0`,
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.capabilities.eyebrow} />
            </div>

            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.capabilities.title} />
            </h2>

            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 680,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.74,
              }}
            >
              <LocalizedText text={deploymentFeature.capabilities.description} />
            </p>
          </div>

          <div
            className="deployment-capabilities-grid"
            style={{
              marginTop: isPhone ? 24 : 32,
              display: "grid",
              gridTemplateColumns: isPhone
                ? "1fr"
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(3, minmax(0, 1fr))",
              gap: isPhone ? 16 : 18,
            }}
          >
            {deploymentFeatureCapabilityMeta.map((item) => {
              const Icon = capabilityIconMap[item.key];
              const copy = deploymentFeature.capabilities.items[item.key];

              return (
                <article
                  key={item.key}
                  className="deployment-capability-card"
                  style={{
                    position: "relative",
                    padding: isPhone ? "18px 16px" : "20px 18px",
                    borderRadius: isPhone ? 24 : 28,
                    border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                    background: createGlassSurface({
                      strongOpacity: isLightTheme ? 0.96 : 0.24,
                      surfaceOpacity: isLightTheme ? 0.9 : 0.16,
                      accentOpacity: 0.08,
                    }),
                    boxShadow: softGlassShadow(0.05, 0.1),
                    overflow: "hidden",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `radial-gradient(circle at 14% 0%, ${item.accent}20 0%, transparent 28%), radial-gradient(circle at 100% 100%, ${item.accent}14 0%, transparent 24%)`,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 18,
                        display: "grid",
                        placeItems: "center",
                        background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                        border: `1px solid ${item.accent}38`,
                        color: item.accent,
                        boxShadow: `0 8px 16px ${item.accent}12`,
                      }}
                    >
                      <Icon size={24} />
                    </div>

                    <div>
                      <h3
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 20,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h3>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                          lineHeight: 1.7,
                        }}
                      >
                        <LocalizedText text={copy.description} />
                      </p>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gap: 10,
                      }}
                    >
                      {copy.points.map((point) => (
                        <div
                          key={`${item.key}-${point}`}
                          className="deployment-capability-point"
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 10,
                            minHeight: 42,
                            padding: "12px 14px",
                            borderRadius: 18,
                            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                            background: isLightTheme
                              ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                              : `linear-gradient(180deg, rgb(12 12 12 / .52) 0%, ${item.accent}14 100%)`,
                          }}
                        >
                          <CheckCircle2
                            size={16}
                            color={item.accent}
                            style={{ flex: "0 0 auto", marginTop: 2 }}
                          />
                          <span
                            style={{
                              color: themeColors.text,
                              ...typography.bodySm,
                              lineHeight: 1.58,
                              fontWeight: fontWeights.medium,
                            }}
                          >
                            <LocalizedText text={point} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          ref={flowRef}
          className={
            flowInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-flow"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-flow"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "80ms",
            maxWidth: 1160,
            margin: `${sectionGapMd}px auto 0`,
          }}
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 780, margin: "0 auto", textAlign: "center" }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.flow.eyebrow} />
            </div>

            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.flow.title} />
            </h2>

            <p
              style={{
                margin: "14px auto 0",
                maxWidth: 700,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.74,
              }}
            >
              <LocalizedText text={deploymentFeature.flow.description} />
            </p>
          </div>

          <div
            className="deployment-flow-stage-rail"
            style={{
              marginTop: isPhone ? 24 : 32,
              display: "grid",
              gridTemplateColumns: isPhone
                ? "1fr"
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : "repeat(5, minmax(0, 1fr))",
              gap: isPhone ? 14 : 16,
            }}
          >
            {deploymentFeatureFlowStageMeta.map((item, index) => {
              const Icon = flowStageIconMap[item.key];
              const copy = deploymentFeature.flow.stages[item.key];

              return (
                <div
                  key={item.key}
                  className="deployment-flow-stage-card"
                  style={{
                    position: "relative",
                    padding: isPhone ? "18px 16px" : "18px 16px 20px",
                    borderRadius: isPhone ? 22 : 24,
                    border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                    background: createGlassSurface({
                      strongOpacity: isLightTheme ? 0.96 : 0.24,
                      surfaceOpacity: isLightTheme ? 0.9 : 0.16,
                      accentOpacity: 0.08,
                    }),
                    boxShadow: softGlassShadow(0.05, 0.09),
                    overflow: "hidden",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `radial-gradient(circle at 14% 0%, ${item.accent}18 0%, transparent 28%)`,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 16,
                          display: "grid",
                          placeItems: "center",
                          background: `linear-gradient(145deg, ${item.accent}20 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
                          border: `1px solid ${item.accent}36`,
                          color: item.accent,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <span
                        style={{
                          color: item.accent,
                          ...typography.caption,
                          fontWeight: fontWeights.black,
                        }}
                      >
                        {item.stepNumber}
                      </span>
                    </div>

                    <div>
                      <h3
                        style={{
                          margin: 0,
                          color: themeColors.text,
                          ...typography.cardTitle,
                          fontSize: 18,
                        }}
                      >
                        <LocalizedText text={copy.title} />
                      </h3>
                      <p
                        style={{
                          margin: "10px 0 0",
                          color: themeColors.textMuted,
                          ...typography.bodySm,
                          lineHeight: 1.68,
                        }}
                      >
                        <LocalizedText text={copy.description} />
                      </p>
                    </div>
                  </div>

                  {!isPhone && index < deploymentFeatureFlowStageMeta.length - 1 ? (
                    <div
                      className="deployment-flow-stage-arrow"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        top: 28,
                        right: -12,
                        zIndex: 2,
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        display: isTablet && index % 2 === 1 ? "none" : "grid",
                        placeItems: "center",
                        background: createGlassSurface({
                          strongOpacity: isLightTheme ? 0.92 : 0.2,
                          surfaceOpacity: isLightTheme ? 0.94 : 0.14,
                          accentOpacity: 0.06,
                        }),
                        border: `1px solid ${withBrandOpacity("primary", 0.12)}`,
                        color: brandColors.primary,
                        boxShadow: softGlassShadow(0.03, 0.08),
                      }}
                    >
                      <ArrowRight size={14} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div
            className="deployment-flow-detail-grid"
            style={{
              marginTop: isPhone ? 18 : 24,
              display: "grid",
              gridTemplateColumns: isMobile
                ? "1fr"
                : isStackedLayout
                  ? "1fr"
                : "minmax(0, 1.04fr) minmax(0, 0.96fr)",
              gap: isPhone ? 16 : 18,
              alignItems: "stretch",
            }}
          >
            <article
              className="deployment-flow-summary-card"
              style={{
                position: "relative",
                padding: isPhone ? "20px 18px" : "22px 22px",
                borderRadius: isPhone ? 24 : 28,
                border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.96 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.05, 0.1),
                overflow: "hidden",
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `radial-gradient(circle at 8% 0%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 28%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.14)} 0%, transparent 26%)`,
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gap: 16,
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 36,
                    padding: "0 14px",
                    width: "fit-content",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                    background: isLightTheme
                      ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                      : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.16)} 0%, rgb(12 12 12 / 0.68) 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <GitBranch size={14} color={brandColors.primary} />
                  <LocalizedText text={deploymentFeature.flow.gitopsCardTitle} />
                </div>

                <p
                  style={{
                    margin: 0,
                    color: themeColors.textMuted,
                    ...typography.body,
                    lineHeight: 1.76,
                  }}
                >
                  <LocalizedText
                    text={deploymentFeature.flow.gitopsCardDescription}
                  />
                </p>

                <div
                  style={{
                    display: "grid",
                    gap: 10,
                  }}
                >
                  {deploymentFeature.flow.gitopsHighlights.map((highlight) => (
                    <div
                      key={highlight}
                      className="deployment-flow-highlight"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        minHeight: 44,
                        padding: "12px 14px",
                        borderRadius: 18,
                        border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.06 : 0.08)}`,
                        background: isLightTheme
                          ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withBrandOpacity("primary", 0.08)} 100%)`
                          : `linear-gradient(180deg, rgb(12 12 12 / .52) 0%, ${withBrandOpacity("primary", 0.14)} 100%)`,
                      }}
                    >
                      <CheckCircle2
                        size={16}
                        color={brandColors.primary}
                        style={{ flex: "0 0 auto" }}
                      />
                      <span
                        style={{
                          color: themeColors.text,
                          ...typography.bodySm,
                          fontWeight: fontWeights.medium,
                        }}
                      >
                        <LocalizedText text={highlight} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article
              className="deployment-flow-environment-card"
              style={{
                position: "relative",
                padding: isPhone ? "20px 18px" : "22px 22px",
                borderRadius: isPhone ? 24 : 28,
                border: createGlassBorder(isLightTheme ? 0.12 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.96 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.05, 0.1),
                overflow: "hidden",
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `radial-gradient(circle at 100% 0%, ${withBrandOpacity("secondary", 0.16)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 28%)`,
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gap: 16,
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: 0,
                      color: themeColors.text,
                      ...typography.title,
                      fontSize: isPhone ? 24 : 28,
                      lineHeight: 1.08,
                      fontWeight: fontWeights.black,
                    }}
                  >
                    <LocalizedText text={deploymentFeature.flow.environmentTitle} />
                  </h3>
                  <p
                    style={{
                      margin: "12px 0 0",
                      color: themeColors.textMuted,
                      ...typography.bodySm,
                      lineHeight: 1.72,
                    }}
                  >
                    <LocalizedText
                      text={deploymentFeature.flow.environmentDescription}
                    />
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 12,
                  }}
                >
                  {deploymentFeatureEnvironmentMeta.map((item) => {
                    const copy = deploymentFeature.flow.environments[item.key];

                    return (
                      <div
                        key={item.key}
                        className="deployment-environment-row"
                        style={{
                          display: "grid",
                          gridTemplateColumns: isPhone
                            ? "1fr"
                            : "minmax(86px, 100px) minmax(0, 1fr)",
                          gap: 12,
                          padding: "14px 14px",
                          borderRadius: 18,
                          border: `1px solid ${item.accent}22`,
                          background: isLightTheme
                            ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${item.accent}10 100%)`
                            : `linear-gradient(180deg, rgb(12 12 12 / .54) 0%, ${item.accent}12 100%)`,
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 10,
                            width: "fit-content",
                            minHeight: 34,
                            padding: "0 12px",
                            borderRadius: "var(--radius-pill)",
                            background: `${item.accent}18`,
                            border: `1px solid ${item.accent}2c`,
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.black,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: item.accent,
                            }}
                          />
                          <LocalizedText text={copy.title} />
                        </div>
                        <p
                          style={{
                            margin: 0,
                            color: themeColors.textMuted,
                            ...typography.bodySm,
                            lineHeight: 1.66,
                          }}
                        >
                          <LocalizedText text={copy.description} />
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          </div>
        </section>

        <section
          ref={logsRef}
          className={
            logsInView
              ? "deployment-page-reveal is-visible deployment-feature-section-shell deployment-feature-section-logs"
              : "deployment-page-reveal deployment-feature-section-shell deployment-feature-section-logs"
          }
          style={{
            ["--deployment-reveal-delay" as string]: "80ms",
            maxWidth: 980,
            margin: `${sectionGapMd}px auto 0`,
          }}
          data-guide-side="left"
        >
          <div
            className="deployment-section-head"
            style={{ maxWidth: 720, margin: "0 auto", textAlign: "center" }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minHeight: 34,
                padding: "0 14px",
                borderRadius: "var(--radius-pill)",
                border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.9 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.95 : 0.14,
                  accentOpacity: 0.08,
                }),
                boxShadow: softGlassShadow(0.04, 0.08),
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: brandColors.primary,
                  boxShadow: `0 0 0 6px ${withBrandOpacity("primary", 0.12)}`,
                }}
              />
              <LocalizedText text={deploymentFeature.logs.eyebrow} />
            </div>
            <h2
              style={{
                margin: "18px 0 0",
                color: themeColors.text,
                ...typography.title,
                fontSize: isPhone ? 30 : isTablet ? 38 : 44,
                lineHeight: isPhone ? 1.08 : 1.02,
                letterSpacing: "-0.02em",
                fontWeight: fontWeights.black,
              }}
            >
              <LocalizedText text={deploymentFeature.logs.title} />
            </h2>
            <p
              style={{
                margin: "12px auto 0",
                maxWidth: 520,
                color: themeColors.textMuted,
                ...typography.body,
                lineHeight: 1.72,
              }}
            >
              <LocalizedText text={deploymentFeature.logs.description} />
            </p>
          </div>

          <div
            className="deployment-logs-layout"
            style={{
              position: "relative",
              maxWidth: 760,
              margin: isPhone ? "26px auto 0" : "32px auto 0",
              paddingLeft: isMobile ? 0 : isStackedLayout ? 88 : 122,
            }}
          >
            <div
              className="deployment-logs-mascot-wrap"
              style={{
                display: "flex",
                justifyContent: isMobile ? "center" : "flex-start",
                position: "relative",
                zIndex: 2,
                marginBottom: isMobile ? 8 : 0,
              }}
            >
              <DeploymentMascot
                autoMessageKey="logs"
                autoShowMessage={logsInView}
                className="deployment-mini-mascot deployment-logs-mascot"
                greetingText={deploymentFeature.mascot.logs}
                variant="logs"
              />
            </div>

            <div
              className="deployment-log-window"
              style={{
                position: "relative",
                zIndex: 1,
                overflow: "hidden",
                borderRadius: isPhone ? 24 : 28,
                border: createGlassBorder(isLightTheme ? 0.16 : 0.18),
                background: createGlassSurface({
                  strongOpacity: isLightTheme ? 0.98 : 0.24,
                  surfaceOpacity: isLightTheme ? 0.92 : 0.16,
                  accentOpacity: 0.07,
                }),
                boxShadow: softGlassShadow(0.05, 0.12),
              }}
            >
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  padding: isPhone ? "14px 14px 16px" : "16px 18px 18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    paddingBottom: 12,
                    borderBottom: `1px solid ${withThemeOpacity("text", 0.08)}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {["#ff5f57", "#ffbd2f", "#28c840"].map((color) => (
                      <span
                        key={color}
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: color,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      color: themeColors.textMuted,
                      ...typography.caption,
                      fontWeight: fontWeights.bold,
                    }}
                  >
                    <LocalizedText text={deploymentFeature.logs.windowTitle} />
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 14,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 30,
                    padding: "0 12px",
                    borderRadius: "var(--radius-pill)",
                    background: `linear-gradient(90deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withThemeOpacity("surface", 0.74)} 100%)`,
                    color: themeColors.text,
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                  }}
                >
                  <TerminalSquare size={14} color={brandColors.primary} />
                  <LocalizedText text={deploymentFeature.logs.promptLabel} />
                </div>

                <pre
                  ref={logStreamRef}
                  style={{
                    margin: "16px 0 0",
                    padding: isPhone ? "14px 14px 16px" : "16px 16px 18px",
                    borderRadius: "var(--radius-xl)",
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.86 : 0.3)} 0%, ${withThemeOpacity("surface", isLightTheme ? 0.94 : 0.2)} 100%)`,
                    height: isPhone ? 236 : 288,
                    overflowY: "auto",
                    overflowX: "auto",
                    color: themeColors.textMuted,
                    fontFamily: "var(--font-geist-mono), monospace",
                    fontSize: isPhone ? 12 : 13,
                    lineHeight: 1.7,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  <code>
                    {deploymentFeatureLogLines
                      .slice(0, visibleLogCount)
                      .map((line, index, visibleLines) => (
                      <span
                        key={`${line}-${index}`}
                        className={
                          index === visibleLines.length - 1
                            ? "deployment-log-line deployment-log-line-latest"
                            : "deployment-log-line"
                        }
                      >
                        {line}
                        {index === visibleLines.length - 1 ? (
                          <span
                            className="deployment-log-cursor"
                            aria-hidden="true"
                          >
                            ▍
                          </span>
                        ) : null}
                        {index < visibleLines.length - 1 ? "\n" : ""}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>
            </div>
          </div>
        </section>
      </section>

      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
