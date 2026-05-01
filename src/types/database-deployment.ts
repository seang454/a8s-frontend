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
  statusLog: string | null;
  serviceName: string | null;
  connectionServiceName: string | null;
  serviceHost: string | null;
  servicePort: number | null;
  authSecretName: string | null;
  tlsSecretName: string | null;
  tlsEnabled: boolean;
  requireSsl: boolean;
  connectionTlsEnabled: boolean;
  networkPolicyEnabled: boolean;
  createdAt: string;
  updatedAt: string;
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
};

type DatabaseDeploymentCredentialsRecord = {
  releaseName: string;
  namespace: string;
  engine: string;
  databaseName: string;
  username: string;
  password: string;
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
  lastBackupAt: string | null;
  lastBackupStatus: string | null;
  lastBackupMessage: string | null;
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

export type {
  DatabaseEngineId,
  DatabaseDeploymentMode,
  DatabaseDeploymentSizeProfile,
  DatabaseDeployStatus,
  DatabaseDeploymentRecord,
  DatabaseProjectSummary,
  CreateDatabaseDeploymentInput,
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentBackupRunRecord,
  DatabaseDeploymentBackupSettingsRecord,
  DatabaseDeploymentBackupTriggerRecord,
  DatabaseDeploymentBackupRestoreRecord,
};
