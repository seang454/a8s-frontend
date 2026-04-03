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

type MonitorFeatureMascotCopy = {
  preview: string;
};

type MonitorFeaturePageCopy = {
  hero: MonitorFeatureHeroCopy;
  preview: MonitorFeaturePreviewCopy;
  pillars: MonitorFeaturePillarsCopy;
  logs: MonitorFeatureLogsCopy;
  mascot: MonitorFeatureMascotCopy;
};

export type {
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
};
