export type DatabaseDeploymentRecord = {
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

export type DatabaseProjectSummary = {
  id: string;
  projectName: string;
  engine: string;
  namespace: string;
  databaseName: string;
  deploymentCount: number;
  latestDeployment: DatabaseDeploymentRecord;
};

export function toProjectSlug(projectName: string) {
  return projectName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function formatDeploymentTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatDeploymentAge(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  const elapsedMs = Date.now() - date.getTime();
  const elapsedMinutes = Math.max(1, Math.floor(elapsedMs / 60000));

  if (elapsedMinutes < 60) {
    return `${elapsedMinutes}m ago`;
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return `${elapsedHours}h ago`;
  }

  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays}d ago`;
}

export function getDatabaseDeploymentStatusPalette(status: string) {
  switch (status.toUpperCase()) {
    case "DEPLOYED":
      return {
        label: "Ready",
        text: "#45d0bd",
        dot: "#45d0bd",
        border: "color-mix(in srgb, #45d0bd 26%, var(--dashboard-border) 74%)",
        background: "color-mix(in srgb, #45d0bd 10%, transparent)",
      };
    case "FAILED":
      return {
        label: "Failed",
        text: "#ff6b6b",
        dot: "#ff6b6b",
        border: "color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
        background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
      };
    default:
      return {
        label: "Deploying",
        text: "var(--dashboard-accent)",
        dot: "var(--dashboard-accent)",
        border:
          "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
        background: "var(--dashboard-accent-soft)",
      };
  }
}

export function groupDeploymentsByProject(
  deployments: DatabaseDeploymentRecord[],
): DatabaseProjectSummary[] {
  const grouped = new Map<string, DatabaseDeploymentRecord[]>();

  for (const deployment of deployments) {
    const key = deployment.projectName.trim().toLowerCase();
    const current = grouped.get(key) ?? [];
    current.push(deployment);
    grouped.set(key, current);
  }

  return [...grouped.entries()]
    .map(([, records]) => {
      const sorted = [...records].sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      );
      const latestDeployment = sorted[0];

      return {
        id: toProjectSlug(latestDeployment.projectName),
        projectName: latestDeployment.projectName,
        engine: latestDeployment.engine,
        namespace: latestDeployment.namespace,
        databaseName: latestDeployment.databaseName,
        deploymentCount: sorted.length,
        latestDeployment,
      };
    })
    .sort((left, right) =>
      right.latestDeployment.createdAt.localeCompare(left.latestDeployment.createdAt),
    );
}

export function normalizeDatabaseEngineLabel(engine: string) {
  switch (engine.toLowerCase()) {
    case "postgresql":
      return "PostgreSQL";
    case "mysql":
      return "MySQL";
    default:
      return engine;
  }
}
