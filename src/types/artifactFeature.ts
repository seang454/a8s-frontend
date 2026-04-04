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
  description: string;
  points: string[];
  windowTitle: string;
  streamLabel: string;
};

type ArtifactFeatureRbacPanelCopy = {
  title: string;
  description: string;
  points: string[];
};

type ArtifactFeatureRbacMatrixRowCopy = {
  action: string;
  developer: string;
  maintainer: string;
  owner: string;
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
      developer: string;
      maintainer: string;
      owner: string;
    };
    rows: ArtifactFeatureRbacMatrixRowCopy[];
  };
};

type ArtifactFeaturePageCopy = {
  hero: ArtifactFeatureHeroCopy;
  registry: ArtifactFeatureRegistryCopy;
  scans: ArtifactFeatureScansCopy;
  rbac: ArtifactFeatureRbacCopy;
};

export type {
  ArtifactFeatureBenefitItemCopy,
  ArtifactFeatureBenefitKey,
  ArtifactFeatureHeroCopy,
  ArtifactFeaturePageCopy,
  ArtifactFeatureRbacCopy,
  ArtifactFeatureRbacMatrixRowCopy,
  ArtifactFeatureRbacPanelCopy,
  ArtifactFeatureRbacPanelKey,
  ArtifactFeatureRegistryCopy,
  ArtifactFeatureScansCopy,
};
