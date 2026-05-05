export type ClusterDeploymentMode = "cluster";
export type DatabaseEngineId = "mongodb" | "postgresql" | "mysql" | "redis" | "cassandra" | "oracle" | "sqlserver";
export type DatabaseDeploymentSizeProfile = "small" | "medium" | "large";
export type DatabaseDeployStatus = "idle" | "loading" | "success" | "error";

export type ClusterConfigRecord = {
  clusterId: string;
  name: string;
  environment: string;
  engine: DatabaseEngineId;
  releaseName: string;
  namespace: string;
  targetClusterName: string;
  port?: number;
  instances?: number;
  publicHostnames?: string[];
  tlsEnabled?: boolean;
  tlsMode?: string | null;
  serviceHost?: string;
  servicePort?: number;
};

export type KubernetesDeploymentResult = {
  releaseName: string;
  namespace: string;
  command: string[];
  exitCode: number;
  successful: boolean;
  valuesFile: string;
  stdout: string;
  stderr: string;
  startedAt: string;
  finishedAt: string;
};

export type DeploymentRecordResponse = {
  id: string;
  clusterId: string;
  releaseName: string;
  namespace: string;
  engine: DatabaseEngineId;
  status: string;
  deployedAt: string;
};

export type CreateClusterDeploymentInput = {
  projectName: string;
  engine: DatabaseEngineId;
  deploymentMode?: ClusterDeploymentMode;
  databaseName?: string;
  username?: string;
  password: string;
  sizeProfile: DatabaseDeploymentSizeProfile;
  targetClusterName?: string;
  publicHostnames?: string[];
  externalPort?: number | string;
  sharedGatewayEnabled?: boolean;
  backupEnabled?: boolean;
  backupSchedule?: string;
  backupRetentionPolicy?: string;
};

export type UpdateClusterDeploymentInput = {
  sizeProfile?: DatabaseDeploymentSizeProfile;
  highAvailability?: boolean;
};
