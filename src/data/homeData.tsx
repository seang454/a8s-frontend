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

export const heroCards: HeroCardData[] = [
  {
    id: 1,
    title: "Project Dashboard",
    badge: "Live",
    badgeColor: "#22c55e",
    icon: <FolderKanban size={18} color={brandColors.primary} />,
    rows: [
      {
        icon: <GitBranch size={13} color="#6b7280" />,
        label: "main",
        value: "deployed",
        valueColor: "#22c55e",
      },
      {
        icon: <CheckCircle2 size={13} color="#6b7280" />,
        label: "build",
        value: "passed",
        valueColor: "#22c55e",
      },
      {
        icon: <RefreshCw size={13} color="#6b7280" />,
        label: "last push",
        value: "2m ago",
        valueColor: "#9ca3af",
      },
      {
        icon: <Globe size={13} color="#6b7280" />,
        label: "domain",
        value: "myapp.a8s.io",
        valueColor: "#60a5fa",
      },
    ],
  },
  {
    id: 2,
    title: "Deployment Logs",
    badge: "Building",
    badgeColor: brandColors.primary,
    icon: <Terminal size={18} color="#22c55e" />,
    rows: [
      {
        icon: <Zap size={13} color="#22c55e" />,
        label: "npm install",
        value: "done",
        valueColor: "#22c55e",
      },
      {
        icon: <Zap size={13} color="#22c55e" />,
        label: "npm run build",
        value: "done",
        valueColor: "#22c55e",
      },
      {
        icon: <RefreshCw size={13} color={brandColors.primary} />,
        label: "deploying",
        value: "78%",
        valueColor: brandColors.primary,
      },
      {
        icon: <Lock size={13} color="#6b7280" />,
        label: "ssl cert",
        value: "pending",
        valueColor: "#9ca3af",
      },
    ],
  },
  {
    id: 3,
    title: "Monitoring",
    badge: "Healthy",
    badgeColor: "#22c55e",
    icon: <BarChart2 size={18} color="#3b82f6" />,
    rows: [
      {
        icon: <Eye size={13} color="#6b7280" />,
        label: "uptime",
        value: "99.98%",
        valueColor: "#22c55e",
      },
      {
        icon: <Bell size={13} color="#6b7280" />,
        label: "alerts",
        value: "0 active",
        valueColor: "#9ca3af",
      },
      {
        icon: <Database size={13} color="#6b7280" />,
        label: "memory",
        value: "312 MB",
        valueColor: "#60a5fa",
      },
      {
        icon: <Zap size={13} color="#6b7280" />,
        label: "response",
        value: "42 ms",
        valueColor: "#22c55e",
      },
    ],
  },
];

export type FeatureData = {
  id: string;
  Icon: LucideIcon;
  title: string;
  desc: string;
  color: string;
};

export const features: FeatureData[] = [
  {
    id: "feature-project-management",
    Icon: FolderKanban,
    title: "Project management",
    desc: "Create, list, and filter projects. Access Rollback, Redeploy, View Logs, Deploy Version, Repository, and Environment/Domain setup.",
    color: brandColors.primary,
  },
  {
    id: "feature-deployment",
    Icon: Rocket,
    title: "Deployment",
    desc: "List and search/filter all active deployments, including failed ones.",
    color: "#ef4444",
  },
  {
    id: "feature-logs",
    Icon: ScrollText,
    title: "Logs",
    desc: "View, search, and filter logs across all projects.",
    color: brandColors.primary,
  },
  {
    id: "feature-monitoring",
    Icon: BarChart2,
    title: "Monitoring",
    desc: "Visualize project usage and display alerts.",
    color: "#22c55e",
  },
  {
    id: "feature-guide-page",
    Icon: BookOpen,
    title: "Guide Page",
    desc: "Step-by-step guides for setting up Domain, Environment, Alerts, and more.",
    color: "#3b82f6",
  },
  {
    id: "feature-user-profile",
    Icon: UserCircle,
    title: "User Profile",
    desc: "Click to edit and update personal account information.",
    color: brandColors.primary,
  },
  {
    id: "feature-settings",
    Icon: Settings2,
    title: "Settings",
    desc: "Configure alert channels (Telegram, Gmail), themes, and language.",
    color: "#8b5cf6",
  },
];

export type StepData = {
  num: number;
  title: string;
  desc: string;
};

export const steps: StepData[] = [
  {
    num: 1,
    title: "Connect your repo",
    desc: "Link GitHub or GitLab. A8S reads your project structure automatically.",
  },
  {
    num: 2,
    title: "Configuration",
    desc: "Set your environment, secrets, and deploy targets. Most frameworks need zero config.",
  },
  {
    num: 3,
    title: "Push and deploy",
    desc: "Every git push triggers a pipeline. Watch it build, test, and deploy in real time.",
  },
  {
    num: 4,
    title: "Go live",
    desc: "Your app is live on a global edge network with a custom domain, SSL, and CDN included.",
  },
];
