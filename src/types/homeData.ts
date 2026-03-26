import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type TechStackItem = {
  name: string;
  src: string;
  lightSrc?: string;
  darkSrc?: string;
};

export type HeroCardRow = {
  icon: ReactNode;
  label: string;
  value: string;
  valueColor: string;
};

export type HeroCardData = {
  id: number;
  title: string;
  badge: string;
  badgeColor: string;
  icon: ReactNode;
  rows: HeroCardRow[];
};

export type HeroCardsCopy = {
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

export type FeatureData = {
  id: string;
  Icon: LucideIcon;
  title: string;
  desc: string;
  color: string;
};

export type FeatureCopy = {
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

export type StepData = {
  num: number;
  title: string;
  desc: string;
};

export type StepsCopy = {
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
