import type {
  DeploymentFeatureCapabilityKey,
  DeploymentFeatureChecklistKey,
  DeploymentFeatureEnvironmentKey,
  DeploymentFeatureFlowStageKey,
  DeploymentFeatureSidebarItemKey,
  DeploymentFeatureStepKey,
  DeploymentFeatureTypeKey,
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

type DeploymentFeatureTypeMeta = {
  key: DeploymentFeatureTypeKey;
  icon: "monolith" | "microservices" | "databaseSingle" | "databaseCluster";
  accent: string;
};

type DeploymentFeatureCapabilityMeta = {
  key: DeploymentFeatureCapabilityKey;
  accent: string;
};

type DeploymentFeatureFlowStageMeta = {
  key: DeploymentFeatureFlowStageKey;
  accent: string;
  stepNumber: string;
};

type DeploymentFeatureEnvironmentMeta = {
  key: DeploymentFeatureEnvironmentKey;
  accent: string;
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

const deploymentFeatureTypeMeta: DeploymentFeatureTypeMeta[] = [
  { key: "monolith", icon: "monolith", accent: "#ff6a22" },
  { key: "microservices", icon: "microservices", accent: "#fb923c" },
  { key: "databaseSingle", icon: "databaseSingle", accent: "#fdba74" },
  { key: "databaseCluster", icon: "databaseCluster", accent: "#facc15" },
];

const deploymentFeatureCapabilityMeta: DeploymentFeatureCapabilityMeta[] = [
  { key: "oneClick", accent: "#ff6a22" },
  { key: "gitAutomation", accent: "#fb923c" },
  { key: "releaseControl", accent: "#f97316" },
  { key: "secretConfig", accent: "#f59e0b" },
  { key: "kubernetes", accent: "#60a5fa" },
  { key: "edgeData", accent: "#fb7185" },
];

const deploymentFeatureFlowStageMeta: DeploymentFeatureFlowStageMeta[] = [
  { key: "push", accent: "#ff6a22", stepNumber: "1" },
  { key: "build", accent: "#fb923c", stepNumber: "2" },
  { key: "gitops", accent: "#f59e0b", stepNumber: "3" },
  { key: "sync", accent: "#60a5fa", stepNumber: "4" },
  { key: "verify", accent: "#4ade80", stepNumber: "5" },
];

const deploymentFeatureEnvironmentMeta: DeploymentFeatureEnvironmentMeta[] = [
  { key: "dev", accent: "#38bdf8" },
  { key: "staging", accent: "#f59e0b" },
  { key: "prod", accent: "#22c55e" },
];

const deploymentFeatureLogLines = [
  "[a8s] Received push event for my-app@main",
  "[git] Cloning repository into /workspace/my-app",
  "[build] Installing dependencies with npm ci",
  "[build] Running lint checks",
  "[build] Creating optimized production build",
  "[build] Build completed successfully",
  "[image] Building container image my-app:web-3ed5148",
  "[image] Pushing image to Harbor registry",
  "[deploy] Updating Kubernetes deployment/my-app",
  "[deploy] Waiting for rollout to complete...",
  "[health] /api/health responded with 200 OK",
  "[edge] Reloading ingress routes and cache",
  "[a8s] Deployment finished successfully",
  "user@a8s-vm:~$",
] as const;

export {
  deploymentFeatureCapabilityMeta,
  deploymentFeatureChecklistMeta,
  deploymentFeatureEnvironmentMeta,
  deploymentFeatureFlowStageMeta,
  deploymentFeatureLogLines,
  deploymentFeatureSidebarItemMeta,
  deploymentFeatureStepMeta,
  deploymentFeatureTypeMeta,
};
