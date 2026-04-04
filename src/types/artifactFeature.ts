type ArtifactFeatureBenefitKey =
  | "trivy"
  | "rbac"
  | "webhooks"
  | "audit";

type ArtifactFeatureRbacPanelKey =
  | "roles"
  | "policies";

type ArtifactFeatureHeroCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  titleAccent: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
};

type ArtifactFeatureBenefitItemCopy = {
  title: string;
  description: string;
};

type ArtifactFeatureRegistryCopy = {
  title: string;
  description: string;
  items: Record<ArtifactFeatureBenefitKey, ArtifactFeatureBenefitItemCopy>;
};

type ArtifactFeatureScansCopy = {
  titleLineOne: string;
  titleLineTwo: string;
  subtitle: string;
  description: string;
  points: string[];
  windowTitle: string;
  generatedAt: string;
};

type ArtifactFeatureVersionRowCopy = {
  tag: string;
  digest: string;
  time: string;
  size: string;
  status: string;
};

type ArtifactFeatureVersioningCopy = {
  title: string;
  description: string;
  bodyTitle: string;
  bodyDescription: string;
  points: string[];
  browserTitle: string;
  browserSubtitle: string;
  rows: ArtifactFeatureVersionRowCopy[];
};

type ArtifactFeatureDeployCardKey =
  | "deploy"
  | "rollback"
  | "external";

type ArtifactFeatureDeployCardCopy = {
  badge: string;
  title: string;
  description: string;
};

type ArtifactFeatureDeployCopy = {
  title: string;
  description: string;
  cards: Record<ArtifactFeatureDeployCardKey, ArtifactFeatureDeployCardCopy>;
  flowSteps: string[];
};

type ArtifactFeatureIntegrationsPanelKey =
  | "registry"
  | "metadata";

type ArtifactFeatureIntegrationsPanelCopy = {
  title: string;
  description: string;
  points: string[];
};

type ArtifactFeatureMetadataRowCopy = {
  label: string;
  value: string;
};

type ArtifactFeatureIntegrationsCopy = {
  title: string;
  description: string;
  panels: Record<ArtifactFeatureIntegrationsPanelKey, ArtifactFeatureIntegrationsPanelCopy>;
  credentials: {
    registryUrlLabel: string;
    registryUrlValue: string;
    usernameLabel: string;
    usernameValue: string;
    tokenLabel: string;
    tokenValue: string;
  };
  metadataRows: ArtifactFeatureMetadataRowCopy[];
};

type ArtifactFeatureRbacPanelCopy = {
  title: string;
  description: string;
  points: string[];
};

type ArtifactFeatureRbacMatrixRowCopy = {
  action: string;
  user: string;
  admin: string;
};

type ArtifactFeatureRbacCopy = {
  title: string;
  description: string;
  panels: Record<ArtifactFeatureRbacPanelKey, ArtifactFeatureRbacPanelCopy>;
  matrix: {
    title: string;
    description: string;
    actionHeader: string;
    roleHeaders: {
      user: string;
      admin: string;
    };
    rows: ArtifactFeatureRbacMatrixRowCopy[];
  };
};

type ArtifactFeaturePageCopy = {
  hero: ArtifactFeatureHeroCopy;
  registry: ArtifactFeatureRegistryCopy;
  scans: ArtifactFeatureScansCopy;
  versioning: ArtifactFeatureVersioningCopy;
  deployment: ArtifactFeatureDeployCopy;
  integrations: ArtifactFeatureIntegrationsCopy;
  rbac: ArtifactFeatureRbacCopy;
};

export type {
  ArtifactFeatureBenefitItemCopy,
  ArtifactFeatureBenefitKey,
  ArtifactFeatureHeroCopy,
  ArtifactFeatureIntegrationsCopy,
  ArtifactFeatureIntegrationsPanelCopy,
  ArtifactFeatureIntegrationsPanelKey,
  ArtifactFeatureMetadataRowCopy,
  ArtifactFeaturePageCopy,
  ArtifactFeatureDeployCardCopy,
  ArtifactFeatureDeployCardKey,
  ArtifactFeatureDeployCopy,
  ArtifactFeatureRbacCopy,
  ArtifactFeatureRbacMatrixRowCopy,
  ArtifactFeatureRbacPanelCopy,
  ArtifactFeatureRbacPanelKey,
  ArtifactFeatureRegistryCopy,
  ArtifactFeatureScansCopy,
  ArtifactFeatureVersioningCopy,
  ArtifactFeatureVersionRowCopy,
};
