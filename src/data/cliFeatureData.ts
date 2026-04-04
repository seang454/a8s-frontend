import type {
  CliFeatureCommandKey,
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

export {
  cliFeatureCommandMeta,
  cliFeatureStepMeta,
};
