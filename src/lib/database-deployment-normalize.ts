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

  const nowIso = new Date().toISOString();
  const createdAt = asOptionalString(obj.createdAt) ?? nowIso;
  const updatedAt = asOptionalString(obj.updatedAt) ?? createdAt;

  const status = asOptionalString(obj.status) ?? "PROVISIONING";
  const normalizedStatusUpper = status.toUpperCase();
  const version = asOptionalString(obj.version) ?? asOptionalString(obj.engineVersion) ?? "16";
  const storageSize = asOptionalString(obj.storageSize) ?? "10Gi";
  const defaultStatusMessage =
    normalizedStatusUpper === "RUNNING" || normalizedStatusUpper === "DEPLOYED" || normalizedStatusUpper === "READY"
      ? `Database ${name} (${engine} ${version}) is provisioned and ready.`
      : normalizedStatusUpper === "FAILED"
        ? `Database ${name} provisioning failed.`
        : `Provisioning ${engine} ${version} (${storageSize}) via GitOps (gitops-db-single + Argo CD)...`;
  const defaultStatusLog = [
    `[stage] Registered ${engine.toUpperCase()} ${version} deployment '${name}' in namespace '${namespace}'`,
    `[stage] Persisted deployment spec (storage: ${storageSize}, mode: ${deploymentMode})`,
    `[stage] Syncing Helm values.yaml to gitops-db-single for Argo CD reconciliation`,
    normalizedStatusUpper === "RUNNING" || normalizedStatusUpper === "DEPLOYED" || normalizedStatusUpper === "READY"
      ? `Database '${name}' is ready at ${name}.${namespace}.svc.cluster.local:${defaultPortForEngine(engine)}`
      : `Waiting for Argo CD ApplicationSet (user-single-databases) to reconcile '${name}'...`,
  ].join("\n");

  return {
    ...obj,
    id,
    releaseName: asOptionalString(obj.releaseName) ?? name,
    namespace,
    engine,
    deploymentMode,
    projectName: name,
    databaseName: asOptionalString(obj.databaseName) ?? name.replace(/[^a-zA-Z0-9_]/g, "_"),
    username: asOptionalString(obj.username) ?? "appuser",
    version,
    storageSize,
    storageClassName: asOptionalString(obj.storageClassName),
    environment: asOptionalString(obj.environment) ?? "production",
    status,
    statusMessage: asOptionalString(obj.statusMessage) ?? defaultStatusMessage,
    statusLog: asOptionalString(obj.statusLog) ?? defaultStatusLog,
    serviceName: asOptionalString(obj.serviceName) ?? name,
    connectionServiceName: asOptionalString(obj.connectionServiceName) ?? name,
    serviceHost: asOptionalString(obj.serviceHost) ?? `${name}.${namespace}.svc.cluster.local`,
    publicHostnames: Array.isArray(obj.publicHostnames) ? (obj.publicHostnames as string[]) : [],
    servicePort: typeof obj.servicePort === "number" ? obj.servicePort : defaultPortForEngine(engine),
    authSecretName: asOptionalString(obj.authSecretName) ?? `${name}-secret`,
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
