export type ImageScannerSourceKind = "harbor" | "external" | "git";

export type ImageScannerStage = "source" | "scanning" | "results" | "deploy";

export type ImageScannerHarborFilter =
  | "all"
  | "production"
  | "staging"
  | "alpine"
  | "never-scanned";

export type ImageScannerSeverity = "critical" | "high" | "medium" | "low";

export type HarborImageRecord = {
  id: string;
  name: string;
  tag: string;
  repository: string;
  architecture: string;
  distro: string;
  sizeLabel: string;
  layerCount: number;
  vulnerabilityCount: number;
  environment: "production" | "staging";
  updatedLabel: string;
  port: number;
  digest: string;
  lastScannedAtIso: string | null;
};

export type ExternalRegistryDraft = {
  registryUrl: string;
  imageName: string;
  imageTag: string;
  privateRegistry: boolean;
  username: string;
  password: string;
};

export type GitRepositoryDraft = {
  repositoryUrl: string;
  branchOrTag: string;
  dockerfilePath: string;
  buildContext: string;
  targetImageName: string;
  imageTag: string;
  privateRepository: boolean;
  username: string;
  password: string;
};

export type ImageScannerVulnerabilityRecord = {
  id: string;
  cveId: string;
  packageName: string;
  packageVersion: string;
  severity: ImageScannerSeverity;
  fixedIn: string;
  cvssScore: number;
  fixable: boolean;
};

export type ImageScannerResultRecord = {
  id: string;
  sourceKind: ImageScannerSourceKind;
  imageName: string;
  imageTag: string;
  fullReference: string;
  registryLabel: string;
  digest: string;
  architecture: string;
  distro: string;
  sizeLabel: string;
  layerCount: number;
  environmentLabel: string;
  scannerName: string;
  scannerVersion: string;
  durationSeconds: number;
  scannedAtIso: string;
  vulnerabilities: ImageScannerVulnerabilityRecord[];
  containerPort: number;
  reusedResult?: boolean;
  statusMessage?: string | null;
};

export type ImageScannerEnvironmentVariable = {
  id: string;
  key: string;
  value: string;
};

export type ImageScannerDeployDraft = {
  deploymentName: string;
  namespace: string;
  replicas: number;
  containerPort: number;
  envVars: ImageScannerEnvironmentVariable[];
};

export type ImageScannerWorkspaceState = {
  stage: ImageScannerStage;
  activeSource: ImageScannerSourceKind;
  selectedHarborImageId: string | null;
  externalDraft: ExternalRegistryDraft;
  gitDraft: GitRepositoryDraft;
  scanProgress: number;
  completedLogCount: number;
  result: ImageScannerResultRecord | null;
  deployDraft: ImageScannerDeployDraft;
  deployedAtIso: string | null;
};
