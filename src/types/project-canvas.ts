import type { Edge, Node } from "@xyflow/react";

export type CanvasImportMode = "mono-repo" | "multi-repo";

export type CanvasEnvVar = {
  id: string;
  name: string;
  value: string;
  secret?: boolean;
};

export type CanvasRuntimeConfigFile = {
  fileName: string;
  content: string;
  mountPath?: string | null;
};

export type CanvasExtraPort = {
  name: string;
  port: number;
  protocol?: "TCP" | "UDP";
};

export type CanvasLocalhostFinding = {
  key: string;
  url: string;
  sourceFile: string;
  kind: "service" | "infra";
};

export type CanvasRelationship = {
  id: string;
  name: string;
  value: string;
};

export type CanvasImportedService = {
  id: string;
  name: string;
  serviceModule?: string;
  hasDockerfile?: boolean;
  dockerfilePath?: string;
  path: string;
  manifest: string;
  repoProvider: string;
  repoUrl: string;
  repoFullName: string;
  branch: string;
  serviceType: string;
  framework: string;
  appPort: number;
  extraPorts?: CanvasExtraPort[];
  healthPath?: string | null;
  exposePublic: boolean;
  primaryPublic: boolean;
  repoCredentialsId: string;
  env: CanvasEnvVar[];
  suggestedEnvKeys?: string[];
  localhostFindings?: CanvasLocalhostFinding[];
  runtimeConfigFile: CanvasRuntimeConfigFile | null;
  relationships: CanvasRelationship[];
  dependsOn: string[];
};

export type CanvasImportRepository = {
  provider?: string;
  fullName: string;
  htmlUrl: string;
  defaultBranch: string;
  visibility: "public" | "private";
};

export type CanvasSelectedRepository = {
  provider: "github" | "gitlab";
  id: string | null;
  name: string;
  fullName: string;
  htmlUrl: string;
  defaultBranch: string;
  privateRepo: boolean;
};

export type CanvasImportResponse = {
  repository: CanvasImportRepository;
  services: CanvasImportedService[];
};

export type ServiceCanvasNodeData = CanvasImportedService & {
  summary: string;
};

export type CanvasEdgeData = {
  kind: string;
};

export type CanvasFlowNode = Node<ServiceCanvasNodeData, "serviceCard">;
export type CanvasFlowEdge = Edge<CanvasEdgeData>;

export type CanvasDeployServicePayload = {
  name: string;
  repoProvider: string;
  repoUrl: string;
  repoFullName: string;
  serviceModule?: string;
  path?: string;
  manifest?: string;
  branch: string;
  appPort: number;
  serviceType: string;
  framework: string;
  exposePublic: boolean;
  primaryPublic: boolean;
  repoCredentialsId?: string;
  canvasPositionX?: number;
  canvasPositionY?: number;
  env: Array<{
    name: string;
    value: string;
    secret?: boolean;
  }>;
  runtimeConfigFile?: {
    fileName: string;
    content: string;
  } | null;
  relationships: Array<{
    name: string;
    value: string;
  }>;
  dependsOn: string[];
};

export type CanvasDeployPayload = {
  projectId?: string;
  userId: string;
  projectName: string;
  branch: string;
  targetClusterId?: string;
  targetClusterName?: string;
  enableCodeQualityScan?: boolean;
  enableSecurityReport?: boolean;
  services: CanvasDeployServicePayload[];
};

export type CanvasDeployResponse = {
  projectId: string;
  name: string;
  architectureType: string;
  status: string;
  autoDeployEnabled: boolean;
  deployUrl: string | null;
  queueUrl?: string | null;
  queueItemId: string;
  jenkinsJobName: string;
  webhook?: {
    url: string;
    events: string;
    secret: string;
  } | null;
  publicUrls: Array<{
    serviceName: string;
    serviceType: string;
    url: string;
    primary: boolean;
  }>;
  services: Array<{
    id: string;
    name: string;
    repoFullName: string;
    branch: string;
    appPort: number;
    serviceType: string;
    framework: string;
    exposePublic: boolean;
    primaryPublic: boolean;
    dependsOn: string[];
  }>;
};
