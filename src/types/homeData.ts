type TechStackItem = {
  name: string;
  src: string;
  lightSrc?: string;
  darkSrc?: string;
};

type PoweredStackItem = {
  name: string;
  description: string;
  src?: string;
  srcGroup?: { src: string; alt: string }[];
  symbol?: string;
  symbolGroup?: { label: string; accent: string }[];
  accent: string;
  desktopColumn?: string;
  desktopRow?: string;
};

type ServiceCardCopy = {
  title: string;
  desc: string;
};

type ServicesSectionCopy = {
  eyebrow: string;
  title: string;
  description: string;
  cards: {
    platformSetup: ServiceCardCopy;
    pipelineAutomation: ServiceCardCopy;
    observability: ServiceCardCopy;
    recoverySupport: ServiceCardCopy;
  };
};

type HomeIconKey =
  | "folder-kanban"
  | "git-branch"
  | "check-circle"
  | "refresh"
  | "globe"
  | "terminal"
  | "zap"
  | "lock"
  | "bar-chart"
  | "eye"
  | "bell"
  | "database"
  | "rocket"
  | "scroll-text"
  | "book-open"
  | "user-circle"
  | "settings";

type HeroCardRow = {
  iconKey: HomeIconKey;
  label: string;
  value: string;
  valueColor: string;
};

type HeroCardData = {
  id: number;
  title: string;
  badge: string;
  badgeColor: string;
  iconKey: HomeIconKey;
  rows: HeroCardRow[];
};

type HeroCardsCopy = {
  projectDashboard: {
    title: string;
    badge: string;
    rows: {
      main: { label: string; value: string };
      build: { label: string; value: string };
      lastPush: { label: string; value: string };
      domain: { label: string; value: string };
    };
  };
  deploymentLogs: {
    title: string;
    badge: string;
    rows: {
      install: { label: string; value: string };
      build: { label: string; value: string };
      deploying: { label: string; value: string };
      ssl: { label: string; value: string };
    };
  };
  monitoring: {
    title: string;
    badge: string;
    rows: {
      uptime: { label: string; value: string };
      alerts: { label: string; value: string };
      memory: { label: string; value: string };
      response: { label: string; value: string };
    };
  };
};

type FeatureData = {
  id: string;
  iconKey: HomeIconKey;
  title: string;
  desc: string;
  color: string;
};

type FeatureCopy = {
  projectManagement: {
    title: string;
    desc: string;
  };
  deployment: {
    title: string;
    desc: string;
  };
  logs: {
    title: string;
    desc: string;
  };
  monitoring: {
    title: string;
    desc: string;
  };
  guidePage: {
    title: string;
    desc: string;
  };
  userProfile: {
    title: string;
    desc: string;
  };
  settings: {
    title: string;
    desc: string;
  };
};

type StepData = {
  num: number;
  title: string;
  desc: string;
};

type StepsCopy = {
  connectRepo: {
    title: string;
    desc: string;
  };
  configuration: {
    title: string;
    desc: string;
  };
  pushAndDeploy: {
    title: string;
    desc: string;
  };
  goLive: {
    title: string;
    desc: string;
  };
};

export type {
  FeatureCopy,
  FeatureData,
  HeroCardData,
  HeroCardRow,
  HeroCardsCopy,
  HomeIconKey,
  PoweredStackItem,
  ServiceCardCopy,
  ServicesSectionCopy,
  StepData,
  StepsCopy,
  TechStackItem,
};
