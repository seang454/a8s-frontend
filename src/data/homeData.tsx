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

const SpringLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <circle cx="25" cy="25" r="24" fill="#6DB33F" />
    <path
      d="M36 14c-2 4-6 7-11 8-5 1-9-1-12-4 1 5 5 9 10 10 5 1 10-1 13-5z"
      fill="white"
    />
    <circle cx="35" cy="13" r="3" fill="white" />
  </svg>
);

const DjangoLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#0C4B33" />
    <text
      x="25"
      y="34"
      textAnchor="middle"
      fill="white"
      fontSize="15"
      fontWeight="900"
      fontFamily="Georgia,serif"
    >
      dj
    </text>
  </svg>
);

const NuxtLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#00DC82" />
    <path d="M13 35l9-16 4 7-4 9H13z" fill="#003B1F" />
    <path d="M22 35l10-18 10 18H22z" fill="white" />
  </svg>
);

const PostgresLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#336791" />
    <text
      x="25"
      y="32"
      textAnchor="middle"
      fill="white"
      fontSize="12"
      fontWeight="900"
      fontFamily="sans-serif"
    >
      PG
    </text>
    <circle
      cx="25"
      cy="13"
      r="5"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
    />
  </svg>
);

const LaravelLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#FF2D20" />
    <path d="M36 16l-11 3-11-3 11-5 11 5z" fill="rgba(255,255,255,0.4)" />
    <path d="M14 18v14l11 5V23L14 18z" fill="rgba(255,255,255,0.7)" />
    <path d="M36 18v14l-11 5V23l11-5z" fill="white" />
  </svg>
);

const VueLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#41B883" />
    <path d="M25 38L9 12h8l8 14 8-14h8L25 38z" fill="white" />
    <path d="M25 38l-8-14h5l3 6 3-6h5L25 38z" fill="#41B883" />
  </svg>
);

const MongoLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#13AA52" />
    <path
      d="M25 8c0 0 8 8 8 18s-8 16-8 16-8-6-8-16S25 8 25 8z"
      fill="white"
    />
    <rect x="23" y="32" width="4" height="10" rx="2" fill="white" />
  </svg>
);

const DockerLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#2496ED" />
    <rect x="8" y="22" width="6" height="5" rx="1" fill="white" />
    <rect x="16" y="22" width="6" height="5" rx="1" fill="white" />
    <rect x="24" y="22" width="6" height="5" rx="1" fill="white" />
    <rect x="16" y="15" width="6" height="5" rx="1" fill="white" />
    <rect x="24" y="15" width="6" height="5" rx="1" fill="white" />
    <path
      d="M36 24c1-1 3-1 4 0 0 4-3 8-8 8H14c-3 0-5-2-5-5h27z"
      fill="white"
    />
  </svg>
);

const KubernetesLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <circle cx="25" cy="25" r="24" fill="#326CE5" />
    <path
      d="M25 10l14 8v14l-14 8-14-8V18z"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
    />
    <circle cx="25" cy="25" r="5" fill="white" />
    <line x1="25" y1="10" x2="25" y2="20" stroke="white" strokeWidth="1.5" />
    <line x1="25" y1="30" x2="25" y2="40" stroke="white" strokeWidth="1.5" />
    <line x1="11" y1="18" x2="20" y2="23" stroke="white" strokeWidth="1.5" />
    <line x1="30" y1="27" x2="39" y2="32" stroke="white" strokeWidth="1.5" />
    <line x1="39" y1="18" x2="30" y2="23" stroke="white" strokeWidth="1.5" />
    <line x1="20" y1="27" x2="11" y2="32" stroke="white" strokeWidth="1.5" />
  </svg>
);

const RedisLogo = () => (
  <svg viewBox="0 0 50 50" width="36" height="36">
    <rect width="50" height="50" rx="8" fill="#DC382D" />
    <ellipse cx="25" cy="22" rx="14" ry="6" fill="white" />
    <ellipse cx="25" cy="28" rx="14" ry="6" fill="rgba(255,255,255,0.7)" />
    <rect x="11" y="22" width="28" height="6" fill="rgba(255,255,255,0.85)" />
  </svg>
);

export type TechStackItem = {
  name: string;
  logo: ReactNode;
};

export const techStack: TechStackItem[] = [
  { name: "Spring", logo: <SpringLogo /> },
  { name: "Django", logo: <DjangoLogo /> },
  { name: "Nuxt.js", logo: <NuxtLogo /> },
  { name: "PostgreSQL", logo: <PostgresLogo /> },
  { name: "Laravel", logo: <LaravelLogo /> },
  { name: "Vue", logo: <VueLogo /> },
  { name: "MongoDB", logo: <MongoLogo /> },
  { name: "Docker", logo: <DockerLogo /> },
  { name: "Kubernetes", logo: <KubernetesLogo /> },
  { name: "Redis", logo: <RedisLogo /> },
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
  Icon: LucideIcon;
  title: string;
  desc: string;
  color: string;
};

export const features: FeatureData[] = [
  {
    Icon: FolderKanban,
    title: "Project management",
    desc: "Create, list, and filter projects. Access Rollback, Redeploy, View Logs, Deploy Version, Repository, and Environment/Domain setup.",
    color: brandColors.primary,
  },
  {
    Icon: Rocket,
    title: "Deployment",
    desc: "List and search/filter all active deployments, including failed ones.",
    color: "#ef4444",
  },
  {
    Icon: ScrollText,
    title: "Logs",
    desc: "View, search, and filter logs across all projects.",
    color: brandColors.primary,
  },
  {
    Icon: BarChart2,
    title: "Monitoring",
    desc: "Visualize project usage and display alerts.",
    color: "#22c55e",
  },
  {
    Icon: BookOpen,
    title: "Guide Page",
    desc: "Step-by-step guides for setting up Domain, Environment, Alerts, and more.",
    color: "#3b82f6",
  },
  {
    Icon: UserCircle,
    title: "User Profile",
    desc: "Click to edit and update personal account information.",
    color: brandColors.primary,
  },
  {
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
