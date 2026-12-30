type DatabaseEngineId =
  | "mongodb"
  | "postgresql"
  | "mysql"
  | "redis"
  | "cassandra"
  | "oracle"
  | "sqlserver";

type DatabaseDeploymentMode = "single-instance" | "cluster";
type DatabaseDeploymentSizeProfile = "small" | "medium" | "large";

type DatabaseDeployStatus = "idle" | "loading" | "success" | "error";

type DatabaseDeploymentRecord = {
  id: string;
  releaseName: string;
  namespace: string;
  engine: string;
  deploymentMode: string;
  projectName: string;
  databaseName: string;
  username: string;
  version: string;
  storageSize: string;
  storageClassName: string | null;
  environment: string | null;
  status: string;
  statusMessage: string | null;
  /** The reason as Kubernetes names it, e.g. CrashLoopBackOff. */
  statusReason?: string | null;
  statusLog: string | null;
  serviceName: string | null;
  connectionServiceName: string | null;
  serviceHost: string | null;
  publicHostnames?: string[];
  /** Only for a single database with internet access. */
  publicPort?: number | null;
  targetClusterName?: string | null;
  /** Whether the public address was seen working; null when unknown. */
  publicReady?: boolean | null;
  servicePort: number | null;
  authSecretName: string | null;
  tlsSecretName: string | null;
  tlsEnabled: boolean;
  requireSsl: boolean;
  connectionTlsEnabled: boolean;
  networkPolicyEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  alias?: string | null;
  operatorNote?: string | null;
  failureAlerts?: boolean;
  maintenanceMode?: boolean;
  protectFromDelete?: boolean;
};

type DatabaseProjectSummary = {
  id: string;
  projectName: string;
  engine: string;
  namespace: string;
  databaseName: string;
  deploymentCount: number;
  latestDeployment: DatabaseDeploymentRecord;
};

type CreateDatabaseDeploymentInput = {
  projectName: string;
  engine: string;
  deploymentMode: string;
  databaseName: string;
  username: string;
  password: string;
  version: string;
  sizeProfile: DatabaseDeploymentSizeProfile;
  storageSize?: string;
  targetClusterName?: string;
  externalAccess?: boolean;
  externalIp?: string;
  tls?: DatabaseDeploymentTlsInput;
};

type DatabaseDeploymentTlsInput = {
  enabled?: boolean;
  requireSsl?: boolean;
  existingSecretName?: string;
  includeCa?: boolean;
};

type UpdateDatabaseDeploymentInput = {
  sizeProfile?: DatabaseDeploymentSizeProfile;
  networkPolicyEnabled?: boolean;
  tls?: DatabaseDeploymentTlsInput;
};

type UpgradeDatabaseDeploymentVersionInput = {
  version: string;
};

type RotateDatabaseDeploymentPasswordInput = {
  password?: string;
};

type VerifyDatabaseDeploymentPasswordInput = {
  password: string;
};

type CloneDatabaseDeploymentFromBackupInput = {
  sourceDeploymentId: string;
  backupRunId: string;
  projectName: string;
  databaseName?: string;
  username?: string;
  password?: string;
  version?: string;
  sizeProfile?: DatabaseDeploymentSizeProfile;
  storageSize?: string;
  storageClassName?: string | null;
  environment?: string | null;
  networkPolicyEnabled?: boolean;
  tls?: DatabaseDeploymentTlsInput;
};

type DatabaseDeploymentCredentialsRecord = {
  releaseName: string;
  namespace: string;
  engine: string;
  databaseName: string;
  username: string;
  password: string | null;
  serviceName: string | null;
  connectionServiceName: string | null;
  serviceHost: string | null;
  servicePort: number | null;
  connectionTlsEnabled: boolean;
  authSecretName: string | null;
};

type DatabaseDeploymentBackupRunRecord = {
  id: string;
  triggerType: string;
  backupType: string;
  filePath: string | null;
  fileSizeBytes: number | null;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  message: string | null;
  restoreStatus: string | null;
  restoreStartedAt: string | null;
  restoreCompletedAt: string | null;
  restoreMessage: string | null;
};

type DatabaseDeploymentBackupSettingsRecord = {
  deploymentId: string;
  enabled: boolean;
  destinationPath: string | null;
  credentialSecret: string | null;
  retentionPolicy: string | null;
  schedule: string | null;
  scheduleStartAt: string | null;
  lastBackupAt: string | null;
  lastBackupStatus: string | null;
  lastBackupMessage: string | null;
  nextScheduledAt: string | null;
  recentBackups: DatabaseDeploymentBackupRunRecord[];
};

type DatabaseDeploymentBackupTriggerRecord = {
  deploymentId: string;
  status: string;
  message: string;
  backup: DatabaseDeploymentBackupRunRecord;
};

type DatabaseDeploymentBackupRestoreRecord = {
  deploymentId: string;
  backupRunId: string;
  status: string;
  message: string;
  restoredAt: string | null;
};

type DatabaseDeploymentMetricsRecord = {
  deploymentId: string;
  releaseName: string;
  namespace: string;
  serviceHost: string | null;
  servicePort: number | null;
  podName: string;
  podPhase: string;
  containerName: string;
  restartCount: number | null;
  readyReplicas: number | null;
  replicas: number | null;
  pvcName: string;
  pvcPhase: string;
  storageRequested: string;
  storageQuotaUsed: string;
  storageQuotaLimit: string;
  storageQuotaRemaining: string;
  cpuRequest: string;
  cpuLimit: string;
  cpuQuotaUsed: string;
  cpuQuotaLimit: string;
  cpuQuotaRemaining: string;
  memoryRequest: string;
  memoryLimit: string;
  memoryQuotaUsed: string;
  memoryQuotaLimit: string;
  memoryQuotaRemaining: string;
};

type DatabaseDeploymentPasswordRotationRecord = {
  deploymentId: string;
  username: string;
  password: string;
  authSecretName: string | null;
  status: string;
  message: string;
};

type DatabaseDeploymentPasswordVerificationRecord = {
  deploymentId: string;
  matches: boolean;
  status: string;
  message: string;
};

type DatabaseSetupStage = "database" | "configure" | "review" | "done";
type DatabaseDeploymentSizeSelection = DatabaseDeploymentSizeProfile | "";

export type {
  DatabaseSetupStage,
  DatabaseDeploymentSizeSelection,
  DatabaseEngineId,
  DatabaseDeploymentMode,
  DatabaseDeploymentSizeProfile,
  DatabaseDeployStatus,
  DatabaseDeploymentRecord,
  DatabaseProjectSummary,
  CreateDatabaseDeploymentInput,
  DatabaseDeploymentTlsInput,
  UpdateDatabaseDeploymentInput,
  UpgradeDatabaseDeploymentVersionInput,
  RotateDatabaseDeploymentPasswordInput,
  VerifyDatabaseDeploymentPasswordInput,
  CloneDatabaseDeploymentFromBackupInput,
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentBackupRunRecord,
  DatabaseDeploymentBackupSettingsRecord,
  DatabaseDeploymentBackupTriggerRecord,
  DatabaseDeploymentBackupRestoreRecord,
  DatabaseDeploymentMetricsRecord,
  DatabaseDeploymentPasswordRotationRecord,
  DatabaseDeploymentPasswordVerificationRecord,
};
