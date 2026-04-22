type DatabaseEngineId = "mongodb" | "postgresql" | "mysql";

type DatabaseDeploymentMode = "single-instance" | "cluster";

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
  serviceHost: string | null;
  servicePort: number | null;
  authSecretName: string | null;
  tlsSecretName: string | null;
  tlsEnabled: boolean;
  requireSsl: boolean;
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
  storageSize: string;
};

type DatabaseDeploymentCredentialsRecord = {
  releaseName: string;
  namespace: string;
  engine: string;
  databaseName: string;
  username: string;
  password: string;
  serviceName: string | null;
  serviceHost: string | null;
  servicePort: number | null;
  authSecretName: string | null;
};

export type {
  DatabaseEngineId,
  DatabaseDeploymentMode,
  DatabaseDeployStatus,
  DatabaseDeploymentRecord,
  DatabaseProjectSummary,
  CreateDatabaseDeploymentInput,
  DatabaseDeploymentCredentialsRecord,
};
