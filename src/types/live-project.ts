type LiveProjectListItemRecord = {
  kind: "database" | "monolith";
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

export type {
  LiveProjectListItemRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
};
