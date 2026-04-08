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
        text: "#45d0bd",
        dot: "#45d0bd",
        border: "color-mix(in srgb, #45d0bd 26%, var(--dashboard-border) 74%)",
        background: "color-mix(in srgb, #45d0bd 10%, transparent)",
      };
    case "building":
      return {
        label: "Building",
        text: "var(--dashboard-accent)",
        dot: "var(--dashboard-accent)",
        border:
          "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
        background: "var(--dashboard-accent-soft)",
      };
    case "queued":
      return {
        label: "Queued",
        text: "#f3b23c",
        dot: "#f3b23c",
        border: "color-mix(in srgb, #f3b23c 28%, var(--dashboard-border) 72%)",
        background: "color-mix(in srgb, #f3b23c 12%, transparent)",
      };
    case "failed":
      return {
        label: "Failed",
        text: "#ff6b6b",
        dot: "#ff6b6b",
        border: "color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
        background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
      };
  }
}
