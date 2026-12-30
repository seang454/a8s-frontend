import type {
  DatabaseDeploymentSizeProfile,
  DatabaseDeploymentRecord,
  DatabaseEngineId,
  DatabaseProjectSummary,
} from "@/types/database-deployment";

export function toProjectSlug(projectName: string) {
  return projectName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export const APP_DISPLAY_TIME_ZONE = "Asia/Phnom_Penh";

function formatKnownTimestamp(
  value: string,
  options: Intl.DateTimeFormatOptions,
) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return new Intl.DateTimeFormat("en-US", {
    timeZone: APP_DISPLAY_TIME_ZONE,
    ...options,
  }).format(date);
}

export function formatDeploymentTimestamp(value: string) {
  return formatKnownTimestamp(value, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDetailedDeploymentTimestamp(value: string) {
  return formatKnownTimestamp(value, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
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
  const normalized = status.trim().toUpperCase();

  switch (normalized) {
    case "READY":
    case "SUCCESS":
    case "COMPLETED":
    case "RUNNING":
    case "DEPLOYED":
      return {
        label: "Ready",
        text: "var(--success-fg)",
        dot: "var(--success-fg)",
        border: "color-mix(in srgb, var(--success-fg) 24%, transparent)",
        background: "var(--success-bg)",
      };
    case "FAILED":
    case "FAIL":
    case "ERROR":
    case "ABORTED":
    case "TIMED_OUT":
    case "CRASHED":
    case "UNHEALTHY":
      return {
        label: "Failed",
        text: "var(--danger-fg)",
        dot: "var(--danger-fg)",
        border: "color-mix(in srgb, var(--danger-fg) 24%, transparent)",
        background: "var(--danger-bg)",
      };
    case "UNKNOWN":
      return {
        label: "Unknown",
        text: "var(--app-text-muted)",
        dot: "var(--app-text-muted)",
        border: "var(--app-border)",
        background: "color-mix(in srgb, var(--app-text-muted) 12%, transparent)",
      };
    default:
      return {
        label: "Pending",
        text: "var(--warning-fg)",
        dot: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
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

export function normalizeDatabaseEngineLabel(engine: string | null | undefined) {
  if (!engine) return "Database";
  switch (engine.toLowerCase()) {

    case "mongodb":
      return "MongoDB";
    case "postgresql":
      return "PostgreSQL";
    case "mysql":
      return "MySQL";
    case "redis":
      return "Redis";
    case "cassandra":
      return "Cassandra";
    case "oracle":
      return "Oracle Database";
    case "sqlserver":
      return "Microsoft SQL Server";
    default:
      return engine;
  }
}

export function normalizeDatabaseEngineId(
  engine: DatabaseEngineId | string | null | undefined,
): DatabaseEngineId {
  switch ((engine || "").trim().toLowerCase()) {
    case "mongo":
    case "mongodb":
      return "mongodb";
    case "postgres":
    case "postgresql":
      return "postgresql";
    case "mysql":
      return "mysql";
    case "redis":
      return "redis";
    case "cassandra":
      return "cassandra";
    case "oracle":
    case "oracle-database":
    case "oracledatabase":
      return "oracle";
    case "sqlserver":
    case "sql-server":
    case "mssql":
    case "microsoft-sql-server":
      return "sqlserver";
    default:
      return "postgresql";
  }
}

export function getDatabaseDeploymentSizeLabel(
  sizeProfile: DatabaseDeploymentSizeProfile,
) {
  switch (sizeProfile) {
    case "small":
      return "Small";
    case "medium":
      return "Medium";
    case "large":
      return "Large";
  }
}

export function getDatabaseDeploymentPresetStorage(
  engine: DatabaseEngineId | string,
  sizeProfile: DatabaseDeploymentSizeProfile,
) {
  const normalizedEngine = normalizeDatabaseEngineId(engine);

  switch (normalizedEngine) {
    case "cassandra":
      return sizeProfile === "small"
        ? "2Gi"
        : sizeProfile === "medium"
          ? "5Gi"
          : "10Gi";
    case "oracle":
      return sizeProfile === "small"
        ? "5Gi"
        : sizeProfile === "medium"
          ? "8Gi"
          : "10Gi";
    case "sqlserver":
      return sizeProfile === "small"
        ? "2Gi"
        : sizeProfile === "medium"
          ? "5Gi"
          : "10Gi";
    case "redis":
      return sizeProfile === "small"
        ? "1Gi"
        : sizeProfile === "medium"
          ? "2Gi"
          : "5Gi";
    default:
      return sizeProfile === "small"
        ? "1Gi"
        : sizeProfile === "medium"
          ? "5Gi"
          : "10Gi";
  }
}

export function getDatabaseDeploymentSizeDescription(
  engine: DatabaseEngineId | string,
  sizeProfile: DatabaseDeploymentSizeProfile,
) {
  const storage = getDatabaseDeploymentPresetStorage(engine, sizeProfile);

  switch (sizeProfile) {
    case "small":
      return `${storage} starter footprint`;
    case "medium":
      return `${storage} balanced capacity`;
    case "large":
      return `${storage} higher-capacity setup`;
  }
}

export function resolveDatabaseEngineLogoSrc(engine: string | null | undefined) {
  switch ((engine || "").trim().toLowerCase()) {
    case "mongodb":
      return "/project/MongoDB.svg";
    case "postgres":
    case "postgresql":
      return "/project/postgresql.svg";
    case "mysql":
      return "/deploy_icon/MySQL_light_dark/MySQL_light.svg";
    case "redis":
      return "/project/redis.svg";
    case "cassandra":
      return "/project/apache-cassandra.svg";
    case "oracle":
      return "/project/Oracle.svg";
    case "sqlserver":
    case "sql-server":
    case "mssql":
      return "/project/sql-server.svg";
    default:
      return null;
  }
}

export type { DatabaseDeploymentRecord, DatabaseProjectSummary };
