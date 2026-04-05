export type DeploymentStatus = "ready" | "building" | "queued" | "failed";

export type ProjectDeployment = {
  id: string;
  environment: "Production" | "Preview" | "Staging";
  status: DeploymentStatus;
  branch: string;
  commit: string;
  message: string;
  createdAt: string;
  createdAtIso: string;
  duration: string;
  trigger: string;
  isCurrent?: boolean;
  url?: string;
};

export type DeploymentProject = {
  id: string;
  name: string;
  repo: string;
  domain: string;
  author: string;
  previewImage?: string;
  deployments: ProjectDeployment[];
};

export type FlattenedDeployment = ProjectDeployment & {
  projectId: string;
  projectName: string;
  repo: string;
  domain: string;
  author: string;
};
