import type {
  DeploymentFeatureChecklistKey,
  DeploymentFeatureSidebarItemKey,
  DeploymentFeatureStepKey,
} from "@/types/deploymentFeature";

type DeploymentFeatureSidebarItemMeta = {
  key: DeploymentFeatureSidebarItemKey;
  icon: "projects" | "deployments" | "logs" | "monitoring" | "settings";
};

type DeploymentFeatureChecklistMeta = {
  key: DeploymentFeatureChecklistKey;
  icon: "buildImage" | "healthChecks" | "reloadEdge";
  accent: string;
};

type DeploymentFeatureStepMeta = {
  key: DeploymentFeatureStepKey;
  icon: "importRepo" | "configure" | "deploy" | "monitor";
  accent: string;
  stepNumber: string;
};

const deploymentFeatureSidebarItemMeta: DeploymentFeatureSidebarItemMeta[] = [
  { key: "projects", icon: "projects" },
  { key: "deployments", icon: "deployments" },
  { key: "logs", icon: "logs" },
  { key: "monitoring", icon: "monitoring" },
  { key: "settings", icon: "settings" },
];

const deploymentFeatureChecklistMeta: DeploymentFeatureChecklistMeta[] = [
  { key: "buildImage", icon: "buildImage", accent: "#ff6a22" },
  { key: "healthChecks", icon: "healthChecks", accent: "#22c55e" },
  { key: "reloadEdge", icon: "reloadEdge", accent: "#60a5fa" },
];

const deploymentFeatureStepMeta: DeploymentFeatureStepMeta[] = [
  { key: "importRepo", icon: "importRepo", accent: "#ff6a22", stepNumber: "1" },
  { key: "configure", icon: "configure", accent: "#fb923c", stepNumber: "2" },
  { key: "deploy", icon: "deploy", accent: "#f97316", stepNumber: "3" },
  { key: "monitor", icon: "monitor", accent: "#fdba74", stepNumber: "4" },
];

const deploymentFeatureLogLines = [
  "$ git push origin main",
  "# Detecting Next.js application",
  "# Installing dependencies",
  "# npm run lint",
  "# npm run build",
  "# Building container image",
  "# Starting deployment container",
  "# Running health checks",
  "# Reloading nginx",
  "Deployment finished successfully",
  "user@a8s-vm:~$",
] as const;

export {
  deploymentFeatureChecklistMeta,
  deploymentFeatureLogLines,
  deploymentFeatureSidebarItemMeta,
  deploymentFeatureStepMeta,
};
