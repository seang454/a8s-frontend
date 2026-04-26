type LiveProjectListItemRecord = {
  kind: "database" | "monolith" | "microservices";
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
  deletable: boolean;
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
  status: string;
  deployUrl: string | null;
  currentReleaseId: string | null;
  autoDeployEnabled: boolean;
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
  buildNumber: number | null;
  createdAt: string;
  updatedAt: string;
  deployedAt: string | null;
};

type LiveMonolithProjectDetailRecord = {
  project: LiveMonolithProjectRecord;
  releases: LiveMonolithProjectReleaseRecord[];
};

type LiveMicroserviceProjectServiceRecord = {
  id: string;
  name: string;
  repoFullName: string | null;
  repoUrl: string | null;
  repoProvider: string | null;
  branch: string | null;
  appPort: number | null;
  serviceType: string | null;
  framework: string | null;
  exposePublic: boolean;
  primaryPublic: boolean;
  dependsOn: string[];
};

type LiveMicroserviceProjectPublicUrlRecord = {
  serviceName: string;
  serviceType: string | null;
  url: string | null;
  primary: boolean;
};

type LiveMicroserviceProjectReadinessServiceRecord = {
  name: string;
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

type LiveMicroserviceProjectRecord = {
  id: string;
  name: string;
  architectureType: string;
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
  services: LiveMicroserviceProjectServiceRecord[];
  readiness: LiveMicroserviceProjectReadinessRecord | null;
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

export type {
  LiveApplicationProjectDetailRecord,
  LiveMicroserviceProjectPublicUrlRecord,
  LiveMicroserviceProjectReadinessRecord,
  LiveMicroserviceProjectReadinessServiceRecord,
  LiveMicroserviceProjectRecord,
  LiveMicroserviceProjectServiceRecord,
  LiveProjectListItemRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
};
