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
  status: string;
  statusMessage?: string | null;
  readyPods?: number | null;
  totalPods?: number | null;
  version?: string;
  storage?: string;
  storageType?: string;
  port?: number;
  instances?: number;
  publicHostnames?: string[];
  /** Only with internet access. */
  publicPort?: number | null;
  /** Whether the public address was seen working; missing when unknown. */
  publicReady?: boolean | null;
  statusReason?: string | null;
  databaseName?: string | null;
  username?: string | null;
  publicUrls?: Array<{ serviceName: string; serviceType: string; url: string; primary: boolean }>;
  tlsEnabled?: boolean;
  tlsMode?: string | null;
  serviceHost?: string;
  servicePort?: number;
  createdAt: string;
  updatedAt: string;
  alias?: string | null;
  operatorNote?: string | null;
  failureAlerts?: boolean;
  maintenanceMode?: boolean;
  protectFromDelete?: boolean;
  /** e.g. SMALL_1C_2G; missing when it was never saved. */
  profile?: string | null;
};

export type KubernetesDeploymentResult = {
  releaseName: string;
  namespace: string;
  clusterId?: string;
  name?: string;
  targetClusterName?: string;
  engine?: DatabaseEngineId;
  status?: string;
  statusMessage?: string | null;
  readyPods?: number | null;
  totalPods?: number | null;
  publicHostnames?: string[];
  serviceHost?: string | null;
  servicePort?: number | null;
  tlsEnabled?: boolean | null;
  tlsMode?: string | null;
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
  redisAclPermissions?: string[];
  redisFollowersEnabled?: boolean;
  version?: string;
  sizeProfile: DatabaseDeploymentSizeProfile;
  storageSize?: string;
  targetClusterName?: string;
  publicHostnames?: string[];
  externalPort?: number | string;
  sharedGatewayEnabled?: boolean;
  externalAccess?: boolean;
  backupEnabled?: boolean;
  backupSchedule?: string;
  backupCredentialSecret?: string;
  backupRetentionPolicy?: string;
};

export type UpdateClusterDeploymentInput = {
  sizeProfile?: DatabaseDeploymentSizeProfile;
  highAvailability?: boolean;
};
