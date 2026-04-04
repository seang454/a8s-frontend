type CliFeatureCommandKey =
  | "deploy"
  | "logs"
  | "secrets"
  | "services"
  | "rollback"
  | "status";

type CliFeatureStepKey =
  | "authenticate"
  | "initialize"
  | "secrets"
  | "deploy";

type CliFeatureHeroCopy = {
  badge: string;
  previewNote: string;
  titleLineOne: string;
  titleLineTwo: string;
  titleAccent: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
  commandHint: string;
  terminalWindowTitle: string;
  terminalStatus: string;
  terminalLines: string[];
};

type CliFeatureCommandItemCopy = {
  label: string;
  navSummary: string;
  title: string;
  description: string;
  command: string;
  terminalLabel: string;
  terminalLines: string[];
  tags: string[];
};

type CliFeatureCommandsCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  items: Record<CliFeatureCommandKey, CliFeatureCommandItemCopy>;
};

type CliFeatureStepItemCopy = {
  title: string;
  description: string;
  commandLines: string[];
};

type CliFeatureStepsCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  items: Record<CliFeatureStepKey, CliFeatureStepItemCopy>;
};

type CliFeaturePageCopy = {
  hero: CliFeatureHeroCopy;
  commands: CliFeatureCommandsCopy;
  steps: CliFeatureStepsCopy;
};

export type {
  CliFeatureCommandItemCopy,
  CliFeatureCommandKey,
  CliFeatureCommandsCopy,
  CliFeatureHeroCopy,
  CliFeaturePageCopy,
  CliFeatureStepItemCopy,
  CliFeatureStepKey,
  CliFeatureStepsCopy,
};
