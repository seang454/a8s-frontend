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

type DeploymentFeatureStepsCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  items: Record<DeploymentFeatureStepKey, DeploymentFeatureStepCopy>;
};

type DeploymentFeatureLogsCopy = {
  title: string;
  description: string;
  windowTitle: string;
  promptLabel: string;
};

type DeploymentFeatureMascotCopy = {
  preview: string;
  logs: string;
};

type DeploymentFeaturePageCopy = {
  hero: DeploymentFeatureHeroCopy;
  preview: DeploymentFeaturePreviewCopy;
  steps: DeploymentFeatureStepsCopy;
  logs: DeploymentFeatureLogsCopy;
  mascot: DeploymentFeatureMascotCopy;
};

export type {
  DeploymentFeatureChecklistKey,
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
};
