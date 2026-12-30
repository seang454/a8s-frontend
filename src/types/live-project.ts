type MonolithAutoDeployTrigger = "BRANCH" | "RELEASE" | "POLLING";
type MicroserviceReleaseTriggerMode = "PUBLISHED_RELEASE" | "TAG_PUSH" | "BOTH";

type GitRepositoryBranchRecord = {
  name: string;
  commitSha: string | null;
  protectedBranch: boolean;
};

type DomainRecordTargetRecord = {
  recordType: string | null;
  recordValue: string | null;
};

type LiveProjectListItemRecord = {
   kind: "database" | "monolith" | "microservices" | "dbcluster";

  id: string;
  name: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  engine: string | null;
  deploymentMode: string | null;
  version: string | null;
  projectName: string | null;
  databaseName: string | null;
  namespace: string | null;
  deploymentCount: number;
  databaseDeploymentIds: string[];
  architectureType: string | null;
  repoUrl: string | null;
  repoFullName: string | null;
  repoProvider: string | null;
  branch: string | null;
  framework: string | null;
  appPort: number | null;
  deployUrl: string | null;
  currentReleaseId: string | null;
  autoDeployEnabled: boolean;
  autoDeployTrigger: MonolithAutoDeployTrigger;
  releaseTagPattern: string | null;
  deletable: boolean;
  clusterReleaseName?: string | null;
  targetClusterName?: string | null;
  protectFromDelete?: boolean;
  maintenanceMode?: boolean;
  engineLogoSrc?: string | null;
  statusMessage?: string | null;
  groupKey?: string | null;
  queueItemId?: string | number | null | undefined;
  jenkinsJobName?: string | null | undefined;
};


type LiveMonolithProjectRecord = {
  id: string;
  name: string;
  architectureType: string;
  repoUrl: string | null;
  repoFullName: string | null;
  repoProvider: string | null;
  branch: string | null;
  framework: string | null;
  appPort: number | null;
  customDomain: string | null;
  domainRecordTarget: DomainRecordTargetRecord | null;
  alias?: string | null;
  operatorNote?: string | null;
  failureAlerts?: boolean;
  maintenanceMode?: boolean;
  protectFromDelete?: boolean;
  status: string;
  deployUrl: string | null;
  currentReleaseId: string | null;
  autoDeployEnabled: boolean;
  autoDeployTrigger: MonolithAutoDeployTrigger;
  releaseTagPattern: string | null;
  createdAt: string;
  updatedAt: string;
};

type LiveMonolithProjectReleaseRecord = {
  id: string;
  projectId: string;
  appName: string;
  versionNumber: number | null;
  versionName: string | null;
  versionTag: string | null;
  branch: string | null;
  framework: string | null;
  appPort: number | null;
  customDomain: string | null;
  url: string | null;
  repoUrl: string | null;
  repoFullName: string | null;
  triggerType: string | null;
  status: string;
  statusMessage: string | null;
  /** Set for a rollback: the build whose version it put online again. */
  rollbackTo?: number | null;
  buildNumber: number | null;
  queueItemId: string | null;
  jenkinsJobName: string | null;
  logText: string | null;
  createdAt: string;
  updatedAt: string;
  deployedAt: string | null;
};

type LiveMonolithProjectDetailRecord = {
  project: LiveMonolithProjectRecord;
  releases: LiveMonolithProjectReleaseRecord[];
};

type LiveMonolithDomainRecord = {
  projectId: string;
  workspace: string | null;
  defaultHost: string | null;
  customDomain: string | null;
  url: string | null;
  domainRecordTarget: DomainRecordTargetRecord | null;
};

type LiveMicroserviceProjectServiceRecord = {
  id: string;
  name: string;
  repoFullName: string | null;
  repoUrl: string | null;
  repoProvider: string | null;
  path: string | null;
  manifest: string | null;
  branch: string | null;
  appPort: number | null;
  serviceType: string | null;
  framework: string | null;
  exposePublic: boolean;
  primaryPublic: boolean;
  customDomain: string | null;
  platformSubdomain: string | null;
  repoCredentialsId: string | null;
  canvasPositionX: number | null;
  canvasPositionY: number | null;
  env: Array<{
    name: string;
    value: string | null;
    secret?: boolean | null;
  }>;
  runtimeConfigFile: {
    fileName: string;
    content: string;
    mountPath: string | null;
  } | null;
  relationships: Array<{
    name: string;
    value: string | null;
  }>;
  dependsOn: string[];
};

type LiveMicroserviceProjectPublicUrlRecord = {
  serviceName: string;
  serviceType?: string | null;
  url?: string | null;
  primary: boolean;
};

type LiveMicroserviceProjectReadinessServiceRecord = {
  name: string;
  runtimeServiceName: string | null;
  serviceType: string | null;
  appPort: number | null;
  deploymentPresent: boolean;
  deploymentReady: boolean;
  desiredReplicas: number;
  availableReplicas: number;
  servicePresent: boolean;
  ready: boolean;
};

type LiveMicroserviceProjectReadinessRecord = {
  projectId: string;
  namespace: string | null;
  projectStatus: string | null;
  ready: boolean;
  kubernetesReachable: boolean;
  message: string | null;
  expectedServices: number;
  readyServices: number;
  presentServices: number;
  services: LiveMicroserviceProjectReadinessServiceRecord[];
};

export type LiveMicroserviceRuntimePodRecord = {
  name: string;
  phase: string | null;
  podIP: string | null;
  nodeName: string | null;
};

export type LiveMicroserviceRuntimePodServiceRecord = {
  serviceId: string;
  serviceName: string;
  runtimeServiceName: string | null;
  pods: LiveMicroserviceRuntimePodRecord[];
};

export type LiveMicroserviceRuntimePodsRecord = {
  projectId: string;
  namespace: string | null;
  services: LiveMicroserviceRuntimePodServiceRecord[];
};

type LiveMicroserviceProjectRollbackServiceVersionRecord = {
  serviceName: string;
  imageTag: string | null;
};

type LiveMicroserviceProjectRollbackOptionRecord = {
  snapshotId: string;
  createdAt: string;
  deployUrl: string | null;
  serviceVersions: LiveMicroserviceProjectRollbackServiceVersionRecord[];
};

type LiveMicroserviceDeploymentHistoryRecord = {
  projectId: string;
  history: LiveMicroserviceProjectRollbackOptionRecord[];
};

type LiveMicroserviceServiceEnvironmentRecord = {
  projectId: string;
  serviceId: string;
  serviceName: string;
  envVars: Array<{
    name: string;
    value: string | null;
    secret?: boolean | null;
  }>;
  runtimeConfigFile: {
    fileName: string;
    content: string;
    mountPath: string | null;
  } | null;
};

type LiveMonolithProjectEnvironmentRecord = {
  projectId: string;
  envCount: number;
  envVars: Array<{
    name: string;
    value: string | null;
    secret?: boolean | null;
  }>;
  envJson: string;
};

type LiveMicroserviceProjectRecord = {
  id: string;
  name: string;
  architectureType: string;
  alias?: string | null;
  operatorNote?: string | null;
  failureAlerts?: boolean;
  maintenanceMode?: boolean;
  protectFromDelete?: boolean;
  status: string;
  deployUrl: string | null;
  autoDeployEnabled: boolean;
  repoProvider: string | null;
  branch: string | null;
  workspaceId: string | null;
  workspaceNamespace: string | null;
  createdAt: string;
  updatedAt: string;
  publicUrls: LiveMicroserviceProjectPublicUrlRecord[];
  domainRecordTarget: DomainRecordTargetRecord | null;
  services: LiveMicroserviceProjectServiceRecord[];
  platformDomain: string | null;
  readiness: LiveMicroserviceProjectReadinessRecord | null;
  rollbackAvailable: boolean;
  rollbackTargetCreatedAt: string | null;
  rollbackUnavailableReason: string | null;
  rollbackOptions: LiveMicroserviceProjectRollbackOptionRecord[];
  queueItemId: string | null;
  jenkinsJobName: string | null;
};

type LiveApplicationProjectDetailRecord =
  | {
      kind: "monolith";
      project: LiveMonolithProjectRecord;
      releases: LiveMonolithProjectReleaseRecord[];
    }
  | {
      kind: "microservices";
      project: LiveMicroserviceProjectRecord;
    };

type LiveMonolithWebhookRecord = {
  projectId: string;
  repoProvider: string | null;
  repoFullName: string | null;
  branch: string | null;
  name: string | null;
  autoDeployEnabled: boolean;
  autoDeployTrigger: MonolithAutoDeployTrigger;
  releaseTagPattern: string | null;
  releaseTriggerMode: MicroserviceReleaseTriggerMode | null;
  webhookConfigured: boolean;
  webhookProviderId: string | null;
  webhookAutoCreated: boolean;
  syncedProvider: boolean;
  /** What the last message from the repository did, e.g. "triggered (main)". */
  lastDeliveryStatus?: string | null;
  lastDeliveryAt?: string | null;
  webhook: {
    events: string | null;
    secret: string | null;
    url: string | null;
  } | null;
};

type LiveSonarQubeQualityGateConditionRecord = {
  metricKey: string | null;
  comparator: string | null;
  errorThreshold: string | null;
  actualValue: string | null;
  status: string | null;
};

type LiveSonarQubeMetricRecord = {
  metric: string;
  value: string | null;
  bestValue: boolean | null;
};

type LiveSonarQubeProjectSummaryRecord = {
  projectId: string;
  projectName: string | null;
  projectKey: string;
  dashboardUrl: string | null;
  configured: boolean;
  available: boolean;
  qualityGateStatus: string | null;
  caycStatus: string | null;
  ignoredConditions: boolean | null;
  conditions: LiveSonarQubeQualityGateConditionRecord[];
  measures: Record<string, LiveSonarQubeMetricRecord>;
  message: string | null;
  fetchedAt: string | null;
};

type LiveSonarQubeDashboardAccessRecord = {
  projectId: string;
  projectName: string | null;
  projectKey: string;
  dashboardUrl: string | null;
  login: string;
  temporaryPassword: string | null;
  createdAccount: boolean;
  passwordGenerated: boolean;
  projectPrivate: boolean;
  permissionGranted: boolean;
  message: string | null;
  provisionedAt: string | null;
};

type LiveDefectDojoDashboardAccessRecord = {
  projectId: string;
  projectName: string | null;
  dashboardUrl: string | null;
  username: string | null;
  productId: number | null;
  userId: number | null;
  configured: boolean;
  available: boolean;
  tokenConfigured: boolean;
  jenkinsCredentialId: string | null;
  passwordManagedExternally: boolean;
  message: string | null;
  provisionedAt: string | null;
  password: string | null;
};

type MonolithAutoDeployUpdate = {
  enabled: boolean;
  branch?: string;
  autoDeployTrigger?: MonolithAutoDeployTrigger;
  releaseTagPattern?: string;
};

type MonolithWebhookUpdate = MicroserviceWebhookUpdate;

type MicroserviceWebhookUpdate = {
  name: string;
  branch?: string;
  autoDeployEnabled?: boolean;
  autoDeployTrigger?: MonolithAutoDeployTrigger;
  releaseTagPattern?: string;
  releaseTriggerMode?: MicroserviceReleaseTriggerMode;
};

export type {
  DomainRecordTargetRecord,
  GitRepositoryBranchRecord,
  MonolithAutoDeployTrigger,
  MicroserviceReleaseTriggerMode,
  MonolithAutoDeployUpdate,
  MonolithWebhookUpdate,
  MicroserviceWebhookUpdate,
  LiveProjectListItemRecord,
  LiveMicroserviceProjectPublicUrlRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithDomainRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
  LiveMonolithProjectEnvironmentRecord,
  LiveMonolithWebhookRecord,
  LiveSonarQubeMetricRecord,
  LiveSonarQubeDashboardAccessRecord,
  LiveSonarQubeProjectSummaryRecord,
  LiveSonarQubeQualityGateConditionRecord,
  LiveDefectDojoDashboardAccessRecord,
  LiveMicroserviceProjectRecord,
  LiveMicroserviceDeploymentHistoryRecord,
  LiveMicroserviceProjectServiceRecord,
  LiveMicroserviceProjectRollbackOptionRecord,
  LiveMicroserviceProjectRollbackServiceVersionRecord,
  LiveMicroserviceServiceEnvironmentRecord,
  LiveMicroserviceProjectReadinessRecord,
  LiveMicroserviceProjectReadinessServiceRecord,
  LiveApplicationProjectDetailRecord,
};
