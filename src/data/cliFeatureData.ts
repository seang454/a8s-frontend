import type {
  CliFeatureCommandKey,
  CliFeatureOperationItemKey,
  CliFeatureSetupItemKey,
  CliFeatureStepKey,
} from "@/types/cliFeature";

type CliFeatureCommandMeta = {
  key: CliFeatureCommandKey;
  accent: string;
  icon:
    | "rocket"
    | "logs"
    | "key"
    | "boxes"
    | "rollback"
    | "status";
};

type CliFeatureStepMeta = {
  key: CliFeatureStepKey;
  accent: string;
  number: string;
};

type CliFeatureSetupMeta = {
  key: CliFeatureSetupItemKey;
  accent: string;
};

type CliFeatureOperationMeta = {
  key: CliFeatureOperationItemKey;
  accent: string;
};

const cliFeatureCommandMeta: CliFeatureCommandMeta[] = [
  { key: "deploy", accent: "#ff6a22", icon: "rocket" },
  { key: "logs", accent: "#fb923c", icon: "logs" },
  { key: "secrets", accent: "#f59e0b", icon: "key" },
  { key: "services", accent: "#60a5fa", icon: "boxes" },
  { key: "rollback", accent: "#fb7185", icon: "rollback" },
  { key: "status", accent: "#4ade80", icon: "status" },
];

const cliFeatureStepMeta: CliFeatureStepMeta[] = [
  { key: "authenticate", accent: "#ff6a22", number: "1" },
  { key: "initialize", accent: "#60a5fa", number: "2" },
  { key: "secrets", accent: "#f59e0b", number: "3" },
  { key: "deploy", accent: "#fb923c", number: "4" },
];

const cliFeatureSetupMeta: CliFeatureSetupMeta[] = [
  { key: "npm", accent: "#ff6a22" },
  { key: "homebrew", accent: "#60a5fa" },
  { key: "go", accent: "#f59e0b" },
  { key: "pnpm", accent: "#8b5cf6" },
  { key: "yarn", accent: "#ec4899" },
  { key: "bun", accent: "#22c55e" },
];

const cliFeatureOperationMeta: CliFeatureOperationMeta[] = [
  { key: "deploy", accent: "#ff6a22" },
  { key: "redeploy", accent: "#fb923c" },
  { key: "rollback", accent: "#fb7185" },
  { key: "logs", accent: "#4ade80" },
];

export {
  cliFeatureCommandMeta,
  cliFeatureOperationMeta,
  cliFeatureSetupMeta,
  cliFeatureStepMeta,
};
