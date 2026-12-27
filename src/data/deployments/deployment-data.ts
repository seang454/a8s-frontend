import { mockDeploymentProjects, mockDeploymentRows } from "@/data/deployments/deployment-mock-data";
import type { DeploymentStatus, RepoProvider } from "@/data/deployments/deployment-types";

export type {
  DeploymentProject,
  DeploymentStatus,
  FlattenedDeployment,
  ProjectDeployment,
  RepoProvider,
} from "@/data/deployments/deployment-types";

export const deploymentProjects = mockDeploymentProjects;
export const deploymentRows = mockDeploymentRows;

export function getDeploymentById(deploymentId: string) {
  return deploymentRows.find((row) => row.id === deploymentId);
}

export function getProjectById(projectId: string) {
  return deploymentProjects.find((project) => project.id === projectId);
}

export function buildRepositoryUrl(provider: RepoProvider, repo: string) {
  const baseUrl = provider === "gitlab" ? "https://gitlab.com" : "https://github.com";

  return `${baseUrl}/${repo}`;
}

export function getRepositoryProviderLabel(provider: RepoProvider) {
  return provider === "gitlab" ? "GitLab" : "GitHub";
}

export function getStatusPalette(status: DeploymentStatus) {
  switch (status) {
    case "ready":
      return {
        label: "Ready",
        text: "var(--success-fg)",
        dot: "var(--success-fg)",
        border: "color-mix(in srgb, var(--success-fg) 24%, transparent)",
        background: "var(--success-bg)",
      };
    case "building":
      return {
        label: "Building",
        text: "var(--warning-fg)",
        dot: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
      };
    case "queued":
      return {
        label: "Queued",
        text: "var(--warning-fg)",
        dot: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
      };
    case "failed":
      return {
        label: "Failed",
        text: "var(--danger-fg)",
        dot: "var(--danger-fg)",
        border: "color-mix(in srgb, var(--danger-fg) 24%, transparent)",
        background: "var(--danger-bg)",
      };
  }
}
