import type {
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
} from "@/types/database-deployment";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";

function normalizeEngine(value: string | null | undefined) {
  return (value || "").trim().toLowerCase();
}

function inferClusterServiceName(
  engine: string | null | undefined,
  releaseName: string | null | undefined,
) {
  const normalizedRelease = (releaseName || "").trim();
  if (!normalizedRelease) {
    return null;
  }

  switch (normalizeEngine(engine)) {
    case "postgresql":
      return `${normalizedRelease}-postgresql`;
    case "mongodb":
      return `${normalizedRelease}-mongodb`;
    case "mysql":
      return `${normalizedRelease}-mysql`;
    case "redis":
      return `${normalizedRelease}-redis`;
    case "cassandra":
      return `${normalizedRelease}-cassandra`;
    default:
      return normalizedRelease;
  }
}

function inferClusterServicePort(engine: string | null | undefined) {
  switch (normalizeEngine(engine)) {
    case "postgresql":
      return 5432;
    case "mongodb":
      return 27017;
    case "mysql":
      return 3306;
    case "redis":
      return 6379;
    case "cassandra":
      return 9042;
    case "oracle":
      return 1521;
    case "sqlserver":
      return 1433;
    default:
      return null;
  }
}

function inferClusterServiceHost(
  serviceName: string | null,
  namespace: string | null | undefined,
  providedHost?: string,
  publicHostnames?: string[] | null,
) {
  if (providedHost) {
    return providedHost;
  }
  const firstPublicHostname =
    publicHostnames?.find(
      (hostname) => typeof hostname === "string" && hostname.trim().length > 0,
    ) || null;
  if (firstPublicHostname) {
    return firstPublicHostname.trim();
  }
  const s = (serviceName || "").trim();
  const n = (namespace || "").trim();
  if (!s || !n) return null;
  return `${s}.${n}.svc`;
}

export function buildClusterConnectionArtifacts({
  cluster,
  databaseName,
  username,
  password,
  version,
}: {
  cluster: ClusterConfigRecord | null;
  databaseName?: string | null;
  username?: string | null;
  password?: string | null;
  version?: string | null;
}) {
  if (!cluster) {
    return {
      deployment: null,
      credentials: null,
    };
  }

  const serviceName = inferClusterServiceName(cluster.engine, cluster.releaseName);
  const servicePort =
    cluster.servicePort || cluster.port || inferClusterServicePort(cluster.engine);
  const serviceHost = inferClusterServiceHost(
    serviceName,
    cluster.namespace,
    cluster.serviceHost,
    cluster.publicHostnames,
  );
  const connectionTlsEnabled = Boolean(cluster.tlsEnabled);
  const now = new Date().toISOString();
  // What the backend really created comes before a guess.
  const resolvedDatabaseName = cluster.databaseName || databaseName?.trim() || cluster.name;
  const resolvedUsername = cluster.username || username?.trim() || `app_${cluster.name}`;

  const deployment: DatabaseDeploymentRecord = {
    id: cluster.clusterId,
    releaseName: cluster.releaseName,
    namespace: cluster.namespace,
    engine: cluster.engine,
    deploymentMode: "cluster",
    projectName: cluster.name,
    databaseName: resolvedDatabaseName,
    username: resolvedUsername,
    version: version?.trim() || "Pending",
    storageSize: "Managed by cluster",
    storageClassName: null,
    environment: cluster.environment,
    status: cluster.status,
    statusMessage: null,
    statusLog: null,
    serviceName,
    connectionServiceName: serviceName,
    serviceHost,
    publicHostnames: cluster.publicHostnames,
    publicPort: cluster.publicPort ?? null,
    targetClusterName: cluster.targetClusterName,
    publicReady: cluster.publicReady ?? null,
    servicePort,
    authSecretName: null,
    tlsSecretName: null,
    tlsEnabled: connectionTlsEnabled,
    requireSsl: connectionTlsEnabled,
    connectionTlsEnabled,
    networkPolicyEnabled: true,
    createdAt: now,
    updatedAt: now,
  };

  const credentials: DatabaseDeploymentCredentialsRecord = {
    releaseName: cluster.releaseName,
    namespace: cluster.namespace,
    engine: cluster.engine,
    databaseName: resolvedDatabaseName,
    username: resolvedUsername,
    password: password || "",
    serviceName,
    connectionServiceName: serviceName,
    serviceHost,
    servicePort,
    connectionTlsEnabled,
    authSecretName: null,
  };

  return {
    deployment,
    credentials,
  };
}
