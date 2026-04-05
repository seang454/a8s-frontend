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

export const deploymentProjects: DeploymentProject[] = [
  {
    id: "project-1",
    name: "shopping-pinkpink",
    repo: "eric/shopping-pinkpink",
    domain: "shopping-pinkpink.autonomous.cloud",
    author: "Por Keat",
    previewImage: "/feature/deployment-detail.png",
    deployments: [
      {
        id: "J8nXJKiPr",
        environment: "Production",
        status: "ready",
        branch: "main",
        commit: "7ad21c1",
        message: "checkout speed improvements",
        createdAt: "Apr 5",
        createdAtIso: "2026-04-05T21:18:00+07:00",
        duration: "31s",
        trigger: "Git push",
        isCurrent: true,
        url: "https://shopping-pinkpink.autonomous.cloud",
      },
      {
        id: "BuvvSPD4X",
        environment: "Preview",
        status: "building",
        branch: "campaign/red-ribbon",
        commit: "3b9f120",
        message: "campaign banner preview",
        createdAt: "Apr 5",
        createdAtIso: "2026-04-05T20:54:00+07:00",
        duration: "Building",
        trigger: "Pull request",
        url: "https://campaign-red-ribbon-shopping-pinkpink.autonomous.cloud",
      },
      {
        id: "DpNfG6fVK",
        environment: "Staging",
        status: "ready",
        branch: "release/staging",
        commit: "10fe2ac",
        message: "release candidate sync",
        createdAt: "Apr 4",
        createdAtIso: "2026-04-04T19:08:00+07:00",
        duration: "32s",
        trigger: "Manual deploy",
      },
    ],
  },
  {
    id: "project-2",
    name: "a8s-frontend-deploy",
    repo: "eric/a8s-frontend",
    domain: "a8s-frontend.autonomous.cloud",
    author: "Por Keat",
    previewImage: "/feature/deployment-detail.png",
    deployments: [
      {
        id: "tmTnUHZel",
        environment: "Production",
        status: "ready",
        branch: "main",
        commit: "81cb665",
        message: "auth callback refinement",
        createdAt: "Apr 5",
        createdAtIso: "2026-04-05T19:41:00+07:00",
        duration: "32s",
        trigger: "Git push",
        isCurrent: true,
        url: "https://a8s-frontend.autonomous.cloud",
      },
      {
        id: "7faRk3q8N",
        environment: "Preview",
        status: "queued",
        branch: "feat/profile-shell",
        commit: "ef9b21d",
        message: "sidebar polish round",
        createdAt: "Apr 5",
        createdAtIso: "2026-04-05T18:57:00+07:00",
        duration: "Queued",
        trigger: "Pull request",
      },
      {
        id: "CnisxfVpQ",
        environment: "Preview",
        status: "ready",
        branch: "feat/deployment-page",
        commit: "b803cc1",
        message: "deployment feed redesign",
        createdAt: "Apr 4",
        createdAtIso: "2026-04-04T16:22:00+07:00",
        duration: "30s",
        trigger: "Pull request",
      },
    ],
  },
  {
    id: "project-3",
    name: "fluent-flow-api",
    repo: "eric/fluent-flow-api",
    domain: "api.fluent-flow.autonomous.cloud",
    author: "Por Keat",
    previewImage: "/feature/deployment-detail.png",
    deployments: [
      {
        id: "CfJACzJJe",
        environment: "Production",
        status: "failed",
        branch: "main",
        commit: "c41ef02",
        message: "webhook auth regression",
        createdAt: "Apr 4",
        createdAtIso: "2026-04-04T14:44:00+07:00",
        duration: "2m 18s",
        trigger: "Git push",
      },
      {
        id: "4HFC866m1",
        environment: "Preview",
        status: "ready",
        branch: "fix/webhook-auth",
        commit: "91eb08a",
        message: "signature header recovery",
        createdAt: "Apr 4",
        createdAtIso: "2026-04-04T12:30:00+07:00",
        duration: "32s",
        trigger: "Pull request",
        url: "https://fix-webhook-auth-fluent-flow-api.autonomous.cloud",
      },
      {
        id: "n7Lc9BT3t",
        environment: "Staging",
        status: "ready",
        branch: "release/candidate",
        commit: "7cc07d4",
        message: "candidate verification",
        createdAt: "Apr 3",
        createdAtIso: "2026-04-03T17:12:00+07:00",
        duration: "31s",
        trigger: "Manual promote",
      },
    ],
  },
];

export const deploymentRows: FlattenedDeployment[] = deploymentProjects.flatMap((project) =>
  project.deployments.map((deployment) => ({
    ...deployment,
    projectId: project.id,
    projectName: project.name,
    repo: project.repo,
    domain: project.domain,
    author: project.author,
  })),
).sort((left, right) => {
  return new Date(right.createdAtIso).getTime() - new Date(left.createdAtIso).getTime();
});

export function getDeploymentById(deploymentId: string) {
  return deploymentRows.find((row) => row.id === deploymentId);
}

export function getProjectById(projectId: string) {
  return deploymentProjects.find((project) => project.id === projectId);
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
