import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart2,
  Bell,
  BookOpen,
  CheckCircle2,
  Database,
  Eye,
  FolderKanban,
  GitBranch,
  Globe,
  Lock,
  RefreshCw,
  Rocket,
  ScrollText,
  Settings2,
  Terminal,
  UserCircle,
  Zap,
} from "lucide-react";
import { brandColors } from "@/styles/colors";

export type TechStackItem = {
  name: string;
  src: string;
  lightSrc?: string;
  darkSrc?: string;
};

export const techStack: TechStackItem[] = [
  { name: "Angular", src: "/deploy_icon/angular.svg" },
  { name: "Express.js", src: "/deploy_icon/Express.js_light_dark/Express.js_dark.svg", lightSrc: "/deploy_icon/Express.js_light_dark/Express.js_light.svg", darkSrc: "/deploy_icon/Express.js_light_dark/Express.js_dark.svg" },
  { name: "FastAPI", src: "/deploy_icon/fastapi.svg" },
  { name: "Laravel", src: "/deploy_icon/laravel.svg" },
  { name: "MySQL", src: "/deploy_icon/MySQL_light_dark/MySQL_dark.svg", lightSrc: "/deploy_icon/MySQL_light_dark/MySQL_light.svg", darkSrc: "/deploy_icon/MySQL_light_dark/MySQL_dark.svg" },
  { name: "NestJS", src: "/deploy_icon/nestjs.svg" },
  { name: "Next.js", src: "/deploy_icon/nextjs_icon_dark.svg" },
  { name: "PostgreSQL", src: "/deploy_icon/postgresql.svg" },
  { name: "React", src: "/deploy_icon/React_light_dark/React_dark.svg", lightSrc: "/deploy_icon/React_light_dark/React_light.svg", darkSrc: "/deploy_icon/React_light_dark/React_dark.svg" },
  { name: "Spring", src: "/deploy_icon/spring.svg" },
];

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

export function getHeroCards(copy: HeroCardsCopy): HeroCardData[] {
  return [
    {
      id: 1,
      title: copy.projectDashboard.title,
      badge: copy.projectDashboard.badge,
      badgeColor: "#22c55e",
      icon: <FolderKanban size={18} color={brandColors.primary} />,
      rows: [
        {
          icon: <GitBranch size={13} color="#6b7280" />,
          label: copy.projectDashboard.rows.main.label,
          value: copy.projectDashboard.rows.main.value,
          valueColor: "#22c55e",
        },
        {
          icon: <CheckCircle2 size={13} color="#6b7280" />,
          label: copy.projectDashboard.rows.build.label,
          value: copy.projectDashboard.rows.build.value,
          valueColor: "#22c55e",
        },
        {
          icon: <RefreshCw size={13} color="#6b7280" />,
          label: copy.projectDashboard.rows.lastPush.label,
          value: copy.projectDashboard.rows.lastPush.value,
          valueColor: "#9ca3af",
        },
        {
          icon: <Globe size={13} color="#6b7280" />,
          label: copy.projectDashboard.rows.domain.label,
          value: copy.projectDashboard.rows.domain.value,
          valueColor: "#60a5fa",
        },
      ],
    },
    {
      id: 2,
      title: copy.deploymentLogs.title,
      badge: copy.deploymentLogs.badge,
      badgeColor: brandColors.primary,
      icon: <Terminal size={18} color="#22c55e" />,
      rows: [
        {
          icon: <Zap size={13} color="#22c55e" />,
          label: copy.deploymentLogs.rows.install.label,
          value: copy.deploymentLogs.rows.install.value,
          valueColor: "#22c55e",
        },
        {
          icon: <Zap size={13} color="#22c55e" />,
          label: copy.deploymentLogs.rows.build.label,
          value: copy.deploymentLogs.rows.build.value,
          valueColor: "#22c55e",
        },
        {
          icon: <RefreshCw size={13} color={brandColors.primary} />,
          label: copy.deploymentLogs.rows.deploying.label,
          value: copy.deploymentLogs.rows.deploying.value,
          valueColor: brandColors.primary,
        },
        {
          icon: <Lock size={13} color="#6b7280" />,
          label: copy.deploymentLogs.rows.ssl.label,
          value: copy.deploymentLogs.rows.ssl.value,
          valueColor: "#9ca3af",
        },
      ],
    },
    {
      id: 3,
      title: copy.monitoring.title,
      badge: copy.monitoring.badge,
      badgeColor: "#22c55e",
      icon: <BarChart2 size={18} color="#3b82f6" />,
      rows: [
        {
          icon: <Eye size={13} color="#6b7280" />,
          label: copy.monitoring.rows.uptime.label,
          value: copy.monitoring.rows.uptime.value,
          valueColor: "#22c55e",
        },
        {
          icon: <Bell size={13} color="#6b7280" />,
          label: copy.monitoring.rows.alerts.label,
          value: copy.monitoring.rows.alerts.value,
          valueColor: "#9ca3af",
        },
        {
          icon: <Database size={13} color="#6b7280" />,
          label: copy.monitoring.rows.memory.label,
          value: copy.monitoring.rows.memory.value,
          valueColor: "#60a5fa",
        },
        {
          icon: <Zap size={13} color="#6b7280" />,
          label: copy.monitoring.rows.response.label,
          value: copy.monitoring.rows.response.value,
          valueColor: "#22c55e",
        },
      ],
    },
  ];
}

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

export function getFeatures(copy: FeatureCopy): FeatureData[] {
  return [
    {
      id: "feature-project-management",
      Icon: FolderKanban,
      title: copy.projectManagement.title,
      desc: copy.projectManagement.desc,
      color: brandColors.primary,
    },
    {
      id: "feature-deployment",
      Icon: Rocket,
      title: copy.deployment.title,
      desc: copy.deployment.desc,
      color: "#ef4444",
    },
    {
      id: "feature-logs",
      Icon: ScrollText,
      title: copy.logs.title,
      desc: copy.logs.desc,
      color: brandColors.primary,
    },
    {
      id: "feature-monitoring",
      Icon: BarChart2,
      title: copy.monitoring.title,
      desc: copy.monitoring.desc,
      color: "#22c55e",
    },
    {
      id: "feature-guide-page",
      Icon: BookOpen,
      title: copy.guidePage.title,
      desc: copy.guidePage.desc,
      color: "#3b82f6",
    },
    {
      id: "feature-user-profile",
      Icon: UserCircle,
      title: copy.userProfile.title,
      desc: copy.userProfile.desc,
      color: brandColors.primary,
    },
    {
      id: "feature-settings",
      Icon: Settings2,
      title: copy.settings.title,
      desc: copy.settings.desc,
      color: "#8b5cf6",
    },
  ];
}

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

export function getSteps(copy: StepsCopy): StepData[] {
  return [
    {
      num: 1,
      title: copy.connectRepo.title,
      desc: copy.connectRepo.desc,
    },
    {
      num: 2,
      title: copy.configuration.title,
      desc: copy.configuration.desc,
    },
    {
      num: 3,
      title: copy.pushAndDeploy.title,
      desc: copy.pushAndDeploy.desc,
    },
    {
      num: 4,
      title: copy.goLive.title,
      desc: copy.goLive.desc,
    },
  ];
}
