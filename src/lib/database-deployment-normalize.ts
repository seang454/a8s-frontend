import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

function defaultPortForEngine(engine: string): number {
  switch (engine.toLowerCase()) {
    case "postgresql":
    case "postgres":
      return 5432;
    case "mysql":
    case "mariadb":
      return 3306;
    case "mongodb":
    case "mongo":
      return 27017;
    case "redis":
      return 6379;
    case "cassandra":
      return 9042;
    case "sqlserver":
      return 1433;
    case "oracle":
      return 1521;
    default:
      return 5432;
  }
}

function normalizeEngineId(raw: unknown): string {
  const val = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (val === "postgres" || val === "pg") return "postgresql";
  if (val === "mongo") return "mongodb";
  return val || "postgresql";
}

function normalizeDeploymentMode(rawMode: unknown, rawTopology: unknown): string {
  if (typeof rawMode === "string" && rawMode.trim().length > 0) {
    return rawMode.trim();
  }
  const topo = typeof rawTopology === "string" ? rawTopology.trim().toUpperCase() : "";
  if (topo.includes("CLUSTER") || topo.includes("HA") || topo.includes("REPLICA")) {
    return "cluster";
  }
  return "single-instance";
}

function asOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function normalizeDatabaseDeploymentRecord(
  raw: unknown,
  fallbackNamespace?: string | null,
): DatabaseDeploymentRecord | unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return raw;
  }

  const obj = raw as Record<string, unknown>;
  const id = asOptionalString(obj.id);
  if (!id) {
    return raw;
  }

  const name =
    asOptionalString(obj.projectName) ??
    asOptionalString(obj.name) ??
    asOptionalString(obj.releaseName) ??
    asOptionalString(obj.databaseName) ??
    `db-${id.slice(0, 8)}`;

  const engine = normalizeEngineId(obj.engine);
  const deploymentMode = normalizeDeploymentMode(obj.deploymentMode, obj.topology);
  const namespace =
    asOptionalString(obj.namespace) ??
    asOptionalString(obj.workspaceNamespace) ??
    (fallbackNamespace && fallbackNamespace.trim().length > 0 ? fallbackNamespace.trim() : "default");

  // What the backend does not know stays empty: a guessed address or state is worse than none.
  const createdAt = asOptionalString(obj.createdAt) ?? "";
  const updatedAt = asOptionalString(obj.updatedAt) ?? createdAt;

  const status = asOptionalString(obj.status) ?? "UNKNOWN";
  const version = asOptionalString(obj.version) ?? asOptionalString(obj.engineVersion) ?? "";
  const storageSize = asOptionalString(obj.storageSize) ?? "";

  return {
    ...obj,
    id,
    releaseName: asOptionalString(obj.releaseName) ?? name,
    namespace,
    engine,
    deploymentMode,
    projectName: name,
    databaseName: asOptionalString(obj.databaseName) ?? "",
    username: asOptionalString(obj.username) ?? "",
    version,
    storageSize,
    storageClassName: asOptionalString(obj.storageClassName),
    environment: asOptionalString(obj.environment) ?? "production",
    status,
    statusMessage: asOptionalString(obj.statusMessage),
    statusReason: asOptionalString(obj.statusReason),
    statusLog: asOptionalString(obj.statusLog),
    serviceName: asOptionalString(obj.serviceName) ?? name,
    // Oracle clients ask for the database by this name, not for the Kubernetes service
    connectionServiceName:
      asOptionalString(obj.connectionServiceName) ??
      (engine === "oracle" ? asOptionalString(obj.databaseName) : name),
    serviceHost: asOptionalString(obj.serviceHost),
    publicHostnames: Array.isArray(obj.publicHostnames) ? (obj.publicHostnames as string[]) : [],
    publicPort: typeof obj.publicPort === "number" ? obj.publicPort : null,
    targetClusterName: asOptionalString(obj.targetClusterName),
    publicReady: typeof obj.publicReady === "boolean" ? obj.publicReady : null,
    servicePort: typeof obj.servicePort === "number" ? obj.servicePort : defaultPortForEngine(engine),
    authSecretName: asOptionalString(obj.authSecretName) ?? `${name}-auth`,
    tlsSecretName: asOptionalString(obj.tlsSecretName),
    tlsEnabled: typeof obj.tlsEnabled === "boolean" ? obj.tlsEnabled : false,
    requireSsl: typeof obj.requireSsl === "boolean" ? obj.requireSsl : false,
    connectionTlsEnabled: typeof obj.connectionTlsEnabled === "boolean" ? obj.connectionTlsEnabled : false,
    networkPolicyEnabled: typeof obj.networkPolicyEnabled === "boolean" ? obj.networkPolicyEnabled : false,
    createdAt,
    updatedAt,
  } as DatabaseDeploymentRecord;
}

export function normalizeDatabaseDeploymentList(
  raw: unknown,
  fallbackNamespace?: string | null,
): unknown {
  if (Array.isArray(raw)) {
    return raw.map((item) => normalizeDatabaseDeploymentRecord(item, fallbackNamespace));
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.content)) {
      return obj.content.map((item) => normalizeDatabaseDeploymentRecord(item, fallbackNamespace));
    }
    if (Array.isArray(obj.data)) {
      return obj.data.map((item) => normalizeDatabaseDeploymentRecord(item, fallbackNamespace));
    }
  }
  return raw;
}
