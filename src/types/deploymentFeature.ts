type DeploymentFeatureSidebarItemKey =
  | "projects"
  | "deployments"
  | "logs"
  | "monitoring"
  | "settings";

type DeploymentFeatureChecklistKey =
  | "buildImage"
  | "healthChecks"
  | "reloadEdge";

type DeploymentFeatureStepKey =
  | "importRepo"
  | "configure"
  | "deploy"
  | "monitor";

type DeploymentFeatureTypeKey =
  | "monolith"
  | "microservices"
  | "databaseSingle"
  | "databaseCluster";

type DeploymentFeatureCapabilityKey =
  | "oneClick"
  | "gitAutomation"
  | "releaseControl"
  | "secretConfig"
  | "kubernetes"
  | "edgeData";

type DeploymentFeatureFlowStageKey =
  | "push"
  | "build"
  | "gitops"
  | "sync"
  | "verify";

type DeploymentFeatureEnvironmentKey =
  | "dev"
  | "staging"
  | "prod";

type DeploymentFeatureHeroCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  titleAccent: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
};

type DeploymentFeaturePreviewMetricCopy = {
  label: string;
  value: string;
};

type DeploymentFeaturePreviewCopy = {
  sidebarTitle: string;
  sidebarCaption: string;
  sidebarItems: Record<DeploymentFeatureSidebarItemKey, string>;
  topTag: string;
  topStatus: string;
  topAction: string;
  panelTitle: string;
  panelDescription: string;
  primaryMetric: DeploymentFeaturePreviewMetricCopy;
  secondaryMetric: DeploymentFeaturePreviewMetricCopy;
  environmentLabel: string;
  environmentValue: string;
  domainLabel: string;
  domainValue: string;
  pipelineLabel: string;
  pipelineValue: string;
  checklistTitle: string;
  checklistItems: Record<DeploymentFeatureChecklistKey, string>;
  releaseCardTitle: string;
  releaseCardDescription: string;
  monitorCardTitle: string;
  monitorCardDescription: string;
};

type DeploymentFeatureStepCopy = {
  title: string;
  desc: string;
};

type DeploymentFeatureTypeItemCopy = {
  title: string;
  description: string;
  highlights: string[];
  details: {
    runtime: string;
    release: string;
    bestFor: string;
    operations: string;
  };
};

type DeploymentFeatureCapabilityItemCopy = {
  title: string;
  description: string;
  points: string[];
};

type DeploymentFeatureFlowStageCopy = {
  title: string;
  description: string;
};

type DeploymentFeatureEnvironmentCopy = {
  title: string;
  description: string;
};

type DeploymentFeatureStepsCopy = {
  eyebrow: string;
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  items: Record<DeploymentFeatureStepKey, DeploymentFeatureStepCopy>;
};

type DeploymentFeatureTypesCopy = {
  eyebrow: string;
  title: string;
  description: string;
  detailLabel: string;
  highlightLabel: string;
  labels: {
    runtime: string;
    release: string;
    bestFor: string;
    operations: string;
  };
  items: Record<DeploymentFeatureTypeKey, DeploymentFeatureTypeItemCopy>;
};

type DeploymentFeatureCapabilitiesCopy = {
  eyebrow: string;
  title: string;
  description: string;
  items: Record<
    DeploymentFeatureCapabilityKey,
    DeploymentFeatureCapabilityItemCopy
  >;
};

type DeploymentFeatureFlowCopy = {
  eyebrow: string;
  title: string;
  description: string;
  stages: Record<DeploymentFeatureFlowStageKey, DeploymentFeatureFlowStageCopy>;
  gitopsCardTitle: string;
  gitopsCardDescription: string;
  gitopsHighlights: string[];
  environmentTitle: string;
  environmentDescription: string;
  environments: Record<
    DeploymentFeatureEnvironmentKey,
    DeploymentFeatureEnvironmentCopy
  >;
};

type DeploymentFeatureLogsCopy = {
  eyebrow: string;
  title: string;
  description: string;
  windowTitle: string;
  promptLabel: string;
};

type DeploymentFeatureMascotCopy = {
  preview: string;
  types: string;
  logs: string;
};

type DeploymentFeaturePageCopy = {
  hero: DeploymentFeatureHeroCopy;
  preview: DeploymentFeaturePreviewCopy;
  types: DeploymentFeatureTypesCopy;
  capabilities: DeploymentFeatureCapabilitiesCopy;
  flow: DeploymentFeatureFlowCopy;
  steps: DeploymentFeatureStepsCopy;
  logs: DeploymentFeatureLogsCopy;
  mascot: DeploymentFeatureMascotCopy;
};

export type {
  DeploymentFeatureCapabilitiesCopy,
  DeploymentFeatureCapabilityItemCopy,
  DeploymentFeatureCapabilityKey,
  DeploymentFeatureChecklistKey,
  DeploymentFeatureEnvironmentCopy,
  DeploymentFeatureEnvironmentKey,
  DeploymentFeatureFlowCopy,
  DeploymentFeatureFlowStageCopy,
  DeploymentFeatureFlowStageKey,
  DeploymentFeatureHeroCopy,
  DeploymentFeatureLogsCopy,
  DeploymentFeatureMascotCopy,
  DeploymentFeaturePageCopy,
  DeploymentFeaturePreviewCopy,
  DeploymentFeaturePreviewMetricCopy,
  DeploymentFeatureSidebarItemKey,
  DeploymentFeatureStepCopy,
  DeploymentFeatureStepKey,
  DeploymentFeatureStepsCopy,
  DeploymentFeatureTypeItemCopy,
  DeploymentFeatureTypeKey,
  DeploymentFeatureTypesCopy,
};
