import type { ComponentType, CSSProperties, RefObject } from "react";
import type { LucideIcon } from "lucide-react";
import type {
  CliFeatureCommandItemCopy,
  CliFeatureCommandKey,
  CliFeatureOperationItemCopy,
  CliFeatureOperationItemKey,
  CliFeaturePageCopy,
  CliFeatureSetupItemCopy,
  CliFeatureSetupItemKey,
  CliFeatureStepItemCopy,
  CliFeatureStepKey,
} from "@/types/cliFeature";
import type {
  DeploymentFeatureCapabilityKey,
  DeploymentFeatureEnvironmentKey,
  DeploymentFeatureFlowStageKey,
  DeploymentFeaturePageCopy,
  DeploymentFeatureStepKey,
  DeploymentFeatureTypeKey,
} from "@/types/deploymentFeature";
import type {
  MonitorFeatureCapabilityKey,
  MonitorFeaturePageCopy,
  MonitorFeaturePillarKey,
  MonitorFeatureTestingAuditMeta,
} from "@/types/monitorFeature";

type ThemeColors = typeof import("@/styles/colors").themeColors;
type FontWeights = typeof import("@/styles/typography").fontWeights;

type CliFeatureCommandItem = CliFeatureCommandItemCopy & {
  key: CliFeatureCommandKey;
  accent: string;
  icon: string;
};

type CliFeatureSetupItem = CliFeatureSetupItemCopy & {
  key: CliFeatureSetupItemKey;
  accent: string;
};

type CliFeatureOperationItem = CliFeatureOperationItemCopy & {
  key: CliFeatureOperationItemKey;
  accent: string;
};

type CliFeatureStepItem = CliFeatureStepItemCopy & {
  key: CliFeatureStepKey;
  accent: string;
  number: string;
};

type CliFeatureOperationFlowItem = {
  title: string;
  detail: string;
  icon: LucideIcon;
};

type TerminalLineComponent = ComponentType<{
  line: string;
  showCursor?: boolean;
  isPhone?: boolean;
  delayMs?: number;
}>;

type WindowDotsComponent = ComponentType<Record<string, never>>;

type CliSectionHeadingComponent = ComponentType<{
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  viewportWidth: number;
  themeText: string;
  themeTextMuted: string;
}>;

type DeploymentFeatureCapabilityMeta = {
  key: DeploymentFeatureCapabilityKey;
  accent: string;
};

type DeploymentFeatureStepMeta = {
  key: DeploymentFeatureStepKey;
  icon: string;
  accent: string;
  stepNumber: string;
};

type DeploymentFeatureTypeMeta = {
  key: DeploymentFeatureTypeKey;
  icon: string;
  accent: string;
  supportedTechs: Array<{ name: string; logoSrc: string | null }>;
};

type DeploymentFeatureFlowStageMeta = {
  key: DeploymentFeatureFlowStageKey;
  accent: string;
  stepNumber: string;
};

type DeploymentFeatureEnvironmentMeta = {
  key: DeploymentFeatureEnvironmentKey;
  accent: string;
};

type MonitorFeaturePillarMeta = {
  key: MonitorFeaturePillarKey;
  accent: string;
};

type MonitorFeatureCapabilityMeta = {
  key: MonitorFeatureCapabilityKey;
  accent: string;
};

type GlassShadow = (opacity: number) => string;
type SoftGlassShadow = (light: number, dark: number) => string;
type InsetCardSurface = (
  accent: string,
  light: number,
  dark: number,
  darkSurface: number,
) => string;

type IconMap<Key extends string> = Record<Key, LucideIcon>;
type SectionRef<T extends HTMLElement = HTMLElement> = RefObject<T | null>;
type SectionTypography = CSSProperties;

export type {
  CliFeatureCommandItem,
  CliFeatureOperationFlowItem,
  CliFeatureOperationItem,
  CliFeaturePageCopy,
  CliFeatureSetupItem,
  CliFeatureStepItem,
  CliSectionHeadingComponent,
  DeploymentFeatureCapabilityMeta,
  DeploymentFeatureEnvironmentMeta,
  DeploymentFeatureFlowStageMeta,
  DeploymentFeaturePageCopy,
  DeploymentFeatureStepMeta,
  DeploymentFeatureTypeMeta,
  FontWeights,
  GlassShadow,
  IconMap,
  InsetCardSurface,
  MonitorFeatureCapabilityMeta,
  MonitorFeaturePageCopy,
  MonitorFeaturePillarMeta,
  MonitorFeatureTestingAuditMeta,
  SectionRef,
  SectionTypography,
  SoftGlassShadow,
  TerminalLineComponent,
  ThemeColors,
  WindowDotsComponent,
};
