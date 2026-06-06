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

type CliFeatureSetupItemKey =
  | "npm"
  | "homebrew"
  | "go"
  | "pnpm"
  | "yarn"
  | "bun";

type CliFeatureOperationItemKey =
  | "deploy"
  | "redeploy"
  | "rollback"
  | "logs";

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
  terminalTitle: string;

  terminalStatus: string;
  terminalLines: string[];
};

type CliFeatureCommandItemCopy = {
  key: CliFeatureCommandKey;
  accent: string;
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

type CliFeatureSetupItemCopy = {
  eyebrow: string;
  title: string;
  description: string;
  command: string;
};

type CliFeatureSetupCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  flowLabel: string;
  flowDescription: string;
  items: Record<CliFeatureSetupItemKey, CliFeatureSetupItemCopy>;
};

type CliFeatureOperationItemCopy = {
  title: string;
  description: string;
  detail: string;
};

type CliFeatureOperationsCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  featuredBadge: string;
  featuredRailLabel: string;
  featuredFlow: {
    environment: {
      title: string;
      detail: string;
    };
    command: {
      title: string;
      detail: string;
    };
    feedback: {
      title: string;
      detail: string;
    };
  };
  items: Record<CliFeatureOperationItemKey, CliFeatureOperationItemCopy>;
};

type CliFeatureExamplesCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  description: string;
  helperText: string;
  terminalTitle: string;
  lines: string[];
  chips: string[];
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
  setup: CliFeatureSetupCopy;
  commands: CliFeatureCommandsCopy;
  operations: CliFeatureOperationsCopy;
  examples: CliFeatureExamplesCopy;
  steps: CliFeatureStepsCopy;
};

export type {
  CliFeatureCommandItemCopy,
  CliFeatureCommandKey,
  CliFeatureCommandsCopy,
  CliFeatureExamplesCopy,
  CliFeatureHeroCopy,
  CliFeatureOperationItemCopy,
  CliFeatureOperationItemKey,
  CliFeatureOperationsCopy,
  CliFeaturePageCopy,
  CliFeatureSetupCopy,
  CliFeatureSetupItemCopy,
  CliFeatureSetupItemKey,
  CliFeatureStepItemCopy,
  CliFeatureStepKey,
  CliFeatureStepsCopy,
};
