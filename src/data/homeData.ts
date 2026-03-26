import { brandColors } from "@/styles/colors";
import type {
  FeatureCopy,
  FeatureData,
  HeroCardData,
  HeroCardsCopy,
  StepData,
  StepsCopy,
  TechStackItem,
} from "@/types/homeData";

export const techStack: TechStackItem[] = [
  { name: "Angular", src: "/deploy_icon/angular.svg" },
  {
    name: "Express.js",
    src: "/deploy_icon/Express.js_light_dark/Express.js_dark.svg",
    lightSrc: "/deploy_icon/Express.js_light_dark/Express.js_light.svg",
    darkSrc: "/deploy_icon/Express.js_light_dark/Express.js_dark.svg",
  },
  { name: "FastAPI", src: "/deploy_icon/fastapi.svg" },
  { name: "Laravel", src: "/deploy_icon/laravel.svg" },
  {
    name: "MySQL",
    src: "/deploy_icon/MySQL_light_dark/MySQL_dark.svg",
    lightSrc: "/deploy_icon/MySQL_light_dark/MySQL_light.svg",
    darkSrc: "/deploy_icon/MySQL_light_dark/MySQL_dark.svg",
  },
  { name: "NestJS", src: "/deploy_icon/nestjs.svg" },
  { name: "Next.js", src: "/deploy_icon/nextjs_icon_dark.svg" },
  { name: "PostgreSQL", src: "/deploy_icon/postgresql.svg" },
  {
    name: "React",
    src: "/deploy_icon/React_light_dark/React_dark.svg",
    lightSrc: "/deploy_icon/React_light_dark/React_light.svg",
    darkSrc: "/deploy_icon/React_light_dark/React_dark.svg",
  },
  { name: "Spring", src: "/deploy_icon/spring.svg" },
];

export function getHeroCards(copy: HeroCardsCopy): HeroCardData[] {
  return [
    {
      id: 1,
      title: copy.projectDashboard.title,
      badge: copy.projectDashboard.badge,
      badgeColor: "#22c55e",
      iconKey: "folder-kanban",
      rows: [
        {
          iconKey: "git-branch",
          label: copy.projectDashboard.rows.main.label,
          value: copy.projectDashboard.rows.main.value,
          valueColor: "#22c55e",
        },
        {
          iconKey: "check-circle",
          label: copy.projectDashboard.rows.build.label,
          value: copy.projectDashboard.rows.build.value,
          valueColor: "#22c55e",
        },
        {
          iconKey: "refresh",
          label: copy.projectDashboard.rows.lastPush.label,
          value: copy.projectDashboard.rows.lastPush.value,
          valueColor: "#9ca3af",
        },
        {
          iconKey: "globe",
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
      iconKey: "terminal",
      rows: [
        {
          iconKey: "zap",
          label: copy.deploymentLogs.rows.install.label,
          value: copy.deploymentLogs.rows.install.value,
          valueColor: "#22c55e",
        },
        {
          iconKey: "zap",
          label: copy.deploymentLogs.rows.build.label,
          value: copy.deploymentLogs.rows.build.value,
          valueColor: "#22c55e",
        },
        {
          iconKey: "refresh",
          label: copy.deploymentLogs.rows.deploying.label,
          value: copy.deploymentLogs.rows.deploying.value,
          valueColor: brandColors.primary,
        },
        {
          iconKey: "lock",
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
      iconKey: "bar-chart",
      rows: [
        {
          iconKey: "eye",
          label: copy.monitoring.rows.uptime.label,
          value: copy.monitoring.rows.uptime.value,
          valueColor: "#22c55e",
        },
        {
          iconKey: "bell",
          label: copy.monitoring.rows.alerts.label,
          value: copy.monitoring.rows.alerts.value,
          valueColor: "#9ca3af",
        },
        {
          iconKey: "database",
          label: copy.monitoring.rows.memory.label,
          value: copy.monitoring.rows.memory.value,
          valueColor: "#60a5fa",
        },
        {
          iconKey: "zap",
          label: copy.monitoring.rows.response.label,
          value: copy.monitoring.rows.response.value,
          valueColor: "#22c55e",
        },
      ],
    },
  ];
}

export function getFeatures(copy: FeatureCopy): FeatureData[] {
  return [
    {
      id: "feature-project-management",
      iconKey: "folder-kanban",
      title: copy.projectManagement.title,
      desc: copy.projectManagement.desc,
      color: brandColors.primary,
    },
    {
      id: "feature-deployment",
      iconKey: "rocket",
      title: copy.deployment.title,
      desc: copy.deployment.desc,
      color: "#ef4444",
    },
    {
      id: "feature-logs",
      iconKey: "scroll-text",
      title: copy.logs.title,
      desc: copy.logs.desc,
      color: brandColors.primary,
    },
    {
      id: "feature-monitoring",
      iconKey: "bar-chart",
      title: copy.monitoring.title,
      desc: copy.monitoring.desc,
      color: "#22c55e",
    },
    {
      id: "feature-guide-page",
      iconKey: "book-open",
      title: copy.guidePage.title,
      desc: copy.guidePage.desc,
      color: "#3b82f6",
    },
    {
      id: "feature-user-profile",
      iconKey: "user-circle",
      title: copy.userProfile.title,
      desc: copy.userProfile.desc,
      color: brandColors.primary,
    },
    {
      id: "feature-settings",
      iconKey: "settings",
      title: copy.settings.title,
      desc: copy.settings.desc,
      color: "#8b5cf6",
    },
  ];
}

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
