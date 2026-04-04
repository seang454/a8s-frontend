type MonitorFeatureMiniCardKey =
  | "latency"
  | "alerts"
  | "coverage"
  | "services";

type MonitorFeaturePillarKey =
  | "metrics"
  | "visualization"
  | "alerts"
  | "logs";

type MonitorFeatureCapabilityKey =
  | "metrics"
  | "scoped"
  | "alerts"
  | "deploymentLogs"
  | "scaling"
  | "performance";

type MonitorFeatureTestingAuditKey =
  | "testing"
  | "audit";

type MonitorFeatureHeroCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  titleAccent: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
};

type MonitorFeatureMetricCopy = {
  label: string;
  value: string;
};

type MonitorFeatureMiniCardCopy = {
  title: string;
  lines: string[];
};

type MonitorFeaturePreviewCopy = {
  eyebrow: string;
  title: string;
  description: string;
  primaryMetric: MonitorFeatureMetricCopy;
  secondaryMetric: MonitorFeatureMetricCopy;
  tertiaryMetric: MonitorFeatureMetricCopy;
  responseChartLabel: string;
  throughputChartLabel: string;
  coverageTitle: string;
  serviceHealthTitle: string;
  serviceHealthItems: string[];
  cards: Record<MonitorFeatureMiniCardKey, MonitorFeatureMiniCardCopy>;
};

type MonitorFeaturePillarItemCopy = {
  title: string;
  description: string;
};

type MonitorFeaturePillarsCopy = {
  eyebrow: string;
  title: string;
  description: string;
  items: Record<MonitorFeaturePillarKey, MonitorFeaturePillarItemCopy>;
};

type MonitorFeatureLogsCopy = {
  eyebrow: string;
  title: string;
  description: string;
  infoTitle: string;
  points: string[];
  windowTitle: string;
  streamLabel: string;
};

type MonitorFeatureCapabilityItemCopy = {
  title: string;
  description: string;
};

type MonitorFeatureCapabilitiesCopy = {
  eyebrow: string;
  title: string;
  description: string;
  items: Record<MonitorFeatureCapabilityKey, MonitorFeatureCapabilityItemCopy>;
};

type MonitorFeatureTestingAuditItemCopy = {
  title: string;
  description: string;
};

type MonitorFeatureTestingAuditCopy = {
  eyebrow: string;
  title: string;
  description: string;
  items: Record<MonitorFeatureTestingAuditKey, MonitorFeatureTestingAuditItemCopy>;
};

type MonitorFeatureMascotCopy = {
  preview: string;
};

type MonitorFeaturePageCopy = {
  hero: MonitorFeatureHeroCopy;
  preview: MonitorFeaturePreviewCopy;
  pillars: MonitorFeaturePillarsCopy;
  capabilities: MonitorFeatureCapabilitiesCopy;
  logs: MonitorFeatureLogsCopy;
  testingAudit: MonitorFeatureTestingAuditCopy;
  mascot: MonitorFeatureMascotCopy;
};

export type {
  MonitorFeatureCapabilitiesCopy,
  MonitorFeatureCapabilityItemCopy,
  MonitorFeatureCapabilityKey,
  MonitorFeatureHeroCopy,
  MonitorFeatureLogsCopy,
  MonitorFeatureMascotCopy,
  MonitorFeatureMetricCopy,
  MonitorFeatureMiniCardCopy,
  MonitorFeatureMiniCardKey,
  MonitorFeaturePageCopy,
  MonitorFeaturePillarItemCopy,
  MonitorFeaturePillarKey,
  MonitorFeaturePillarsCopy,
  MonitorFeaturePreviewCopy,
  MonitorFeatureTestingAuditCopy,
  MonitorFeatureTestingAuditItemCopy,
  MonitorFeatureTestingAuditKey,
};
