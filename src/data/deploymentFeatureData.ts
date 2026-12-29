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

type SupportedTech = {
  name: string;
  logoSrc: string | null;
};

type DeploymentFeatureTypeMeta = {
  key: DeploymentFeatureTypeKey;
  icon: "monolith" | "microservices" | "databaseSingle" | "databaseCluster";
  accent: string;
  supportedTechs: SupportedTech[];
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
  { key: "deploy", icon: "deploy", accent: "#5f7f98", stepNumber: "3" },
  { key: "monitor", icon: "monitor", accent: "#fdba74", stepNumber: "4" },
];

const deploymentFeatureTypeMeta: DeploymentFeatureTypeMeta[] = [
  {
    key: "monolith",
    icon: "monolith",
    accent: "#ff6a22",
    supportedTechs: [
      { name: "Next.js", logoSrc: "/deploy_icon/Next-js.svg" },
      { name: "React.js", logoSrc: "/deploy_icon/React_light_dark/React_dark.svg" },
      { name: "Vue.js", logoSrc: "/deploy_icon/vue.svg" },
      { name: "Angular", logoSrc: "/deploy_icon/angular.svg" },
      { name: "Node.js", logoSrc: "/deploy_icon/Node.js.svg" },
      { name: "NestJS", logoSrc: "/deploy_icon/nestjs.svg" },
      { name: "Python", logoSrc: "/Python-logo.svg" },
      { name: "FastAPI", logoSrc: "/deploy_icon/fastapi.svg" },
      { name: "Flask", logoSrc: "/deploy_icon/flask.svg" },
      { name: "Django", logoSrc: "/deploy_icon/django.svg" },
      { name: "PHP", logoSrc: "/Php-logo.svg" },
      { name: "Laravel", logoSrc: "/deploy_icon/laravel.svg" },
      { name: "Spring Boot", logoSrc: "/deploy_icon/spring.svg" },
      { name: "Go", logoSrc: "/deploy_icon/go.svg" },
      { name: ".NET", logoSrc: "/deploy_icon/dotnet.svg" },
      { name: "Static HTML", logoSrc: "/deploy_icon/html5.svg" },
    ],
  },
  {
    key: "microservices",
    icon: "microservices",
    accent: "#fb923c",
    supportedTechs: [{ name: "Spring Boot", logoSrc: "/deploy_icon/spring.svg" }],
  },
  {
    key: "databaseSingle",
    icon: "databaseSingle",
    accent: "#fdba74",
    supportedTechs: [
      { name: "PostgreSQL", logoSrc: "/project/postgresql.svg" },
      { name: "MySQL", logoSrc: "/deploy_icon/MySQL_light_dark/MySQL_dark.svg" },
      { name: "MongoDB", logoSrc: "/project/MongoDB.svg" },
      { name: "Redis", logoSrc: "/project/redis.svg" },
      { name: "SQL Server", logoSrc: "/project/sql-server.svg" },
      { name: "Cassandra", logoSrc: "/project/apache-cassandra.svg" },
      { name: "Oracle", logoSrc: "/project/Oracle.svg" },
    ],
  },
  {
    key: "databaseCluster",
    icon: "databaseCluster",
    accent: "#facc15",
    supportedTechs: [
      { name: "PostgreSQL", logoSrc: "/project/postgresql.svg" },
      { name: "MySQL", logoSrc: "/deploy_icon/MySQL_light_dark/MySQL_dark.svg" },
      { name: "MongoDB", logoSrc: "/project/MongoDB.svg" },
      { name: "Cassandra", logoSrc: "/project/apache-cassandra.svg" },
    ],
  },
];

const deploymentFeatureCapabilityMeta: DeploymentFeatureCapabilityMeta[] = [
  { key: "oneClick", accent: "#ff6a22" },
  { key: "gitAutomation", accent: "#fb923c" },
  { key: "releaseControl", accent: "#5f7f98" },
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
  { key: "dev", accent: "#5f7f98" },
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
