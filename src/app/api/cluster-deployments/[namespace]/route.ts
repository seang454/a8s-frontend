import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { getClusterResourceProfile } from "@/lib/cluster-deployment-resources";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import {
  resolveEffectiveClusterNamespace,
  WorkspaceNamespaceResolutionError,
} from "@/lib/server-cluster-namespace";

export const maxDuration = 300;


// Unset, the backend takes the shared cluster.
const clusterDefaultTargetName =
  process.env.A8S_DEFAULT_TARGET_CLUSTER?.trim() || undefined;

function resolveTargetClusterName(rawPayload: Record<string, unknown>) {
  const explicitTargetName = toOptionalTrimmedString(rawPayload.targetClusterName);
  if (explicitTargetName) {
    return explicitTargetName;
  }
  const targetClusterId = toOptionalTrimmedString(rawPayload.targetClusterId);
  if (targetClusterId) {
    return targetClusterId.startsWith("cluster-")
      ? targetClusterId
      : `cluster-${targetClusterId}`;
  }
  return clusterDefaultTargetName;
}
const allowedRedisAclPermissions = new Set([
  "+@read",
  "+@write",
  "+@keyspace",
  "+@pubsub",
  "+@scripting",
  "+@transaction",
  "+@connection",
  "+@admin",
  "+@dangerous",
  "+@all",
]);
const clusterWildcardZone = "cluster-db.seang.shop";

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "details" in payload &&
    typeof payload.details === "string" &&
    payload.details.trim().length > 0
  ) {
    return payload.details.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    payload.error.trim().length > 0
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

function normalizeClusterProjectName(value: string | null | undefined) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/g, "")
    .replace(/-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toOptionalTrimmedString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function toOptionalInteger(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return Math.trunc(parsed);
    }
  }

  return null;
}

function normalizeClusterHostname(value: string) {
  const normalized = value.trim().toLowerCase();
  if (normalized.length === 0) {
    return null;
  }

  if (normalized.includes(".")) {
    return normalized;
  }

  return `${normalized}.${clusterWildcardZone}`;
}

function toStringArray(value: unknown) {
  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\n]/)
      : [];

  return items
    .filter((item): item is string => typeof item === "string")
    .map((item) => normalizeClusterHostname(item))
    .filter((item): item is string => Boolean(item))
    .filter((item, index, collection) => collection.indexOf(item) === index);
}

function hasStructuredClusterPayload(value: unknown) {
  return isRecord(value) && isRecord(value.cluster) && isRecord(value.database);
}

function backendDeploymentDatabase(payload: unknown) {
  if (!isRecord(payload) || !isRecord(payload.database)) {
    return null;
  }

  return payload.database;
}

function backendDeploymentPublicHostnames(payload: unknown) {
  const database = backendDeploymentDatabase(payload);
  const directHostnames = isRecord(payload)
    ? toStringArray(payload.publicHostnames)
    : [];
  const databaseHostnames = database
    ? toStringArray(database.publicHostnames)
    : [];

  return databaseHostnames.length > 0 ? databaseHostnames : directHostnames;
}

function backendDeploymentServicePort(payload: unknown) {
  const database = backendDeploymentDatabase(payload);
  const databasePort = database ? toOptionalInteger(database.port) : null;
  if (databasePort != null) {
    return databasePort;
  }

  return isRecord(payload) ? toOptionalInteger(payload.servicePort) : null;
}

function buildSimpleClusterDeploymentPayload(
  rawPayload: Record<string, unknown>,
  namespace: string,
) {
  const engine = toOptionalTrimmedString(rawPayload.engine)?.toUpperCase() || "POSTGRESQL";
  const supportedEngines = new Set([
    "POSTGRESQL",
    "MONGODB",
    "MYSQL",
    "REDIS",
    "CASSANDRA",
  ]);

  if (!supportedEngines.has(engine)) {
    return {
      error: `Database cluster currently supports PostgreSQL, MongoDB, MySQL, Redis, and Cassandra. '${engine}' is not supported yet.`,
      payload: null,
    };
  }

  const projectName = toOptionalTrimmedString(rawPayload.projectName);
  if (!projectName) {
    return {
      error: "A project name is required for database cluster deployment.",
      payload: null,
    };
  }

  const normalizedSizeProfile =
    toOptionalTrimmedString(rawPayload.sizeProfile)?.toLowerCase() || "small";
  const selectedResourceProfile = getClusterResourceProfile(
    engine.toLowerCase(),
    normalizedSizeProfile,
  );
  const storageSize =
    toOptionalTrimmedString(rawPayload.storageSize) ||
    selectedResourceProfile.storageSize;
  const cpuRequest = selectedResourceProfile.cpuRequest;
  const cpuLimit = selectedResourceProfile.cpuLimit;
  const memoryRequest = selectedResourceProfile.memRequest;
  const memoryLimit = selectedResourceProfile.memLimit;

  const defaultDatabase =
    toOptionalTrimmedString(rawPayload.databaseName) ||
    (engine === "REDIS" ? "0" : engine === "CASSANDRA" ? "app_keyspace" : "appdb");
  const defaultUsername =
    toOptionalTrimmedString(rawPayload.username) ||
    (engine === "POSTGRESQL"
      ? "app_postgres"
      : engine === "MONGODB"
        ? "databaseAdmin"
        : engine === "MYSQL"
          ? "appuser"
          : engine === "REDIS"
            ? "default"
            : engine === "CASSANDRA"
              ? "cassandra"
              : "app_user");
  const publicHostnames = toStringArray(rawPayload.publicHostnames);
  const redisAclPermissions = toStringArray(rawPayload.redisAclPermissions)
    .map((permission) => permission.trim())
    .filter((permission) => allowedRedisAclPermissions.has(permission));
  const redisFollowersEnabled =
    typeof rawPayload.redisFollowersEnabled === "boolean"
      ? rawPayload.redisFollowersEnabled
      : undefined;
  const requestedExternalPort = toOptionalInteger(
    rawPayload.externalPort ?? rawPayload.port,
  );
  const backupEnabled =
    typeof rawPayload.backupEnabled === "boolean"
      ? rawPayload.backupEnabled
      : undefined;
  const backupSchedule = toOptionalTrimmedString(rawPayload.backupSchedule);
  const backupRetentionPolicy = toOptionalTrimmedString(
    rawPayload.backupRetentionPolicy,
  );
  const backup =
    backupEnabled !== undefined ||
    backupSchedule !== null ||
    backupRetentionPolicy !== null
      ? {
          enabled: backupEnabled ?? true,
          schedule: backupSchedule,
          retentionPolicy: backupRetentionPolicy,
        }
      : undefined;

  const payload = {
    releaseName: toOptionalTrimmedString(rawPayload.releaseName) || projectName,
    namespace,
    externalAccess: rawPayload.externalAccess === true,
    cluster: {
      name: projectName,
      clusterKey: toOptionalTrimmedString(rawPayload.clusterKey),
      workspaceId: toOptionalTrimmedString(rawPayload.workspaceId),
      environment:
        toOptionalTrimmedString(rawPayload.environment) || "DEVELOPMENT",
      domain: toOptionalTrimmedString(rawPayload.domain),
      externalIp: toOptionalTrimmedString(rawPayload.externalIp),
      notes: toOptionalTrimmedString(rawPayload.notes) || "",
      platformConfig: {
        targetClusterName: resolveTargetClusterName(rawPayload),
        cloudflareEnabled:
          typeof rawPayload.cloudflareEnabled === "boolean"
            ? rawPayload.cloudflareEnabled
            : undefined,
        sharedGatewayEnabled:
          typeof rawPayload.sharedGatewayEnabled === "boolean"
            ? rawPayload.sharedGatewayEnabled
            : undefined,
      },
    },
    database: {
      engine,
      enabled: true,
      instances: 3,
      storageSize,
      storageClass: toOptionalTrimmedString(rawPayload.storageClassName),
      port: requestedExternalPort,
      publicHostnames: publicHostnames.length > 0 ? publicHostnames : undefined,
      monitoringEnabled:
        typeof rawPayload.monitoringEnabled === "boolean"
          ? rawPayload.monitoringEnabled
          : undefined,
      notes: toOptionalTrimmedString(rawPayload.databaseNotes) || "",
      resource: {
        cpuRequest,
        cpuLimit,
        memRequest: memoryRequest,
        memLimit: memoryLimit,
        resourceProfile: normalizedSizeProfile.toUpperCase(),
      },
      backup,
      version: toOptionalTrimmedString(rawPayload.version),
      databaseName: defaultDatabase,
      username: defaultUsername,
      postgresql:
        engine === "POSTGRESQL"
          ? {
              walEnabled: false,
              bootstrapDatabase: defaultDatabase,
              bootstrapOwner: defaultUsername,
            }
          : undefined,
      mongo:
        engine === "MONGODB"
          ? {
              replicaSetHorizonsEnabled:
                publicHostnames.length > 0 ? publicHostnames.length >= 3 : undefined,
              clusterServiceDNSSuffix: toOptionalTrimmedString(
                rawPayload.clusterServiceDNSSuffix,
              ),
            }
          : undefined,
      mysql:
        engine === "MYSQL"
          ? {
              haproxySize: 2,
            }
          : undefined,
      redis:
        engine === "REDIS"
          ? {
              exporterEnabled: false,
              followersEnabled: redisFollowersEnabled,
              aclPermissions:
                redisAclPermissions.length > 0
                  ? Array.from(new Set(redisAclPermissions))
                  : ["+@read", "+@write", "+@keyspace", "+@connection"],
            }
          : undefined,
      cassandra:
        engine === "CASSANDRA"
          ? {
              clusterName: projectName,
              datacenter: "dc1",
              requireClientAuth: false,
            }
          : undefined,
    },
    secrets: {
      pgPassword: engine === "POSTGRESQL" ? rawPayload.password : null,
      mongoPassword: engine === "MONGODB" ? rawPayload.password : null,
      mysqlPassword: engine === "MYSQL" ? rawPayload.password : null,
      redisPassword: engine === "REDIS" ? rawPayload.password : null,
      cassandraPassword: engine === "CASSANDRA" ? rawPayload.password : null,
      cloudflareApiToken: toOptionalTrimmedString(rawPayload.cloudflareApiToken),
    },
  };

  return {
    error: null,
    payload,
  };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ namespace: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { namespace } = await params;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawPayload = (await request.json().catch(() => null)) as any;

  if (!rawPayload || typeof rawPayload !== "object") {
    return NextResponse.json(
      { message: "A complete cluster deployment payload is required." },
      { status: 400 },
    );
  }

  const preparedPayload = hasStructuredClusterPayload(rawPayload)
    ? {
        ...rawPayload,
        namespace,
      }
    : buildSimpleClusterDeploymentPayload(rawPayload, namespace);

  if ("error" in preparedPayload && preparedPayload.error) {
    return NextResponse.json(
      { message: preparedPayload.error },
      { status: 400 },
    );
  }

  const payload =
    "payload" in preparedPayload ? preparedPayload.payload : preparedPayload;
  const payloadEngine =
    isRecord(payload) &&
    isRecord(payload.database) &&
    typeof payload.database.engine === "string"
      ? payload.database.engine
      : null;

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before deploying.",
      },
      { status: 401 },
    );
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id,
  );
  if (!keycloakAccessToken) {
    return NextResponse.json(
      {
        message: "A Keycloak access token is required before deploying.",
      },
      { status: 401 },
    );
  }

  try {
    const resolvedNamespace = await resolveEffectiveClusterNamespace(
      keycloakAccessToken,
      namespace,
    );
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/cluster-deployments`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      console.error("Backend rejected deployment:", backendResponse.status, JSON.stringify(backendPayload, null, 2));
      const finalMessage = extractErrorMessage(
        backendPayload,
        "The backend rejected the cluster deployment request.",
      );

      return NextResponse.json(
        {
          message: finalMessage,
        },
        {
          status: backendResponse.status,
        },
      );
    }

    const clusterListResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );
    const clusterListPayload = await parsePayload(clusterListResponse);

    const freshPublicHostnames = backendDeploymentPublicHostnames(backendPayload);
    const freshServicePort = backendDeploymentServicePort(backendPayload);
    let responsePayload: unknown =
      isRecord(backendPayload)
        ? {
            ...backendPayload,
            publicHostnames: freshPublicHostnames,
            serviceHost:
              (typeof backendPayload.serviceHost === "string"
                ? backendPayload.serviceHost
                : null) || freshPublicHostnames[0],
            servicePort:
              freshServicePort ??
              toOptionalInteger(backendPayload.servicePort),
          }
        : backendPayload;
    if (Array.isArray(clusterListPayload)) {
      const requestedName = typeof rawPayload.projectName === "string"
        ? rawPayload.projectName.trim()
        : "";
      const requestedSlug = normalizeClusterProjectName(requestedName);
      const matchedCluster = clusterListPayload.find((item) => {
        if (!item || typeof item !== "object") {
          return false;
        }

        const clusterName =
          "name" in item && typeof item.name === "string" ? item.name.trim() : "";
        return (
          clusterName === requestedName ||
          normalizeClusterProjectName(clusterName) === requestedSlug
        );
      });

      if (matchedCluster && typeof matchedCluster === "object") {
        responsePayload = {
          ...(backendPayload && typeof backendPayload === "object" ? backendPayload : {}),
          clusterId:
            "clusterId" in matchedCluster ? matchedCluster.clusterId : null,
          name: "name" in matchedCluster ? matchedCluster.name : requestedName,
          namespace:
            "namespace" in matchedCluster ? matchedCluster.namespace : resolvedNamespace,
          releaseName:
            "releaseName" in matchedCluster ? matchedCluster.releaseName : rawPayload.projectName,
          targetClusterName:
            "targetClusterName" in matchedCluster
              ? matchedCluster.targetClusterName
              : null,
          engine:
            "engine" in matchedCluster ? matchedCluster.engine : payloadEngine,
          status:
            "status" in matchedCluster ? matchedCluster.status : "INSTALLING",
          statusMessage:
            "statusMessage" in matchedCluster ? matchedCluster.statusMessage : null,
          readyPods:
            "readyPods" in matchedCluster ? matchedCluster.readyPods : null,
          totalPods:
            "totalPods" in matchedCluster ? matchedCluster.totalPods : null,
          publicHostnames:
            freshPublicHostnames.length > 0
              ? freshPublicHostnames
              : "publicHostnames" in matchedCluster
                ? matchedCluster.publicHostnames
                : [],
          serviceHost:
            ("serviceHost" in matchedCluster ? matchedCluster.serviceHost : null) ||
            freshPublicHostnames[0],
          servicePort:
            freshServicePort ??
            ("servicePort" in matchedCluster ? matchedCluster.servicePort : null),
          tlsEnabled:
            "tlsEnabled" in matchedCluster ? matchedCluster.tlsEnabled : null,
          tlsMode:
            "tlsMode" in matchedCluster ? matchedCluster.tlsMode : null,
        };
      }
    }

    return NextResponse.json(responsePayload, {
      status: backendResponse.status,
    });
  } catch (error) {
    if (error instanceof WorkspaceNamespaceResolutionError) {
      return NextResponse.json(
        {
          message: error.message,
        },
        {
          status: error.status,
        },
      );
    }

    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : "Could not reach the backend cluster deployment endpoint.";

    console.error("Cluster deployment proxy failed", error);

    return NextResponse.json(
      {
        message,
      },
      {
        status: 502,
      },
    );
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ namespace: string }> },
) {
  const { namespace } = await params;
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before viewing clusters.",
      },
      { status: 401 },
    );
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id,
  );
  if (!keycloakAccessToken) {
    return NextResponse.json(
      {
        message: "A Keycloak access token is required before loading clusters.",
      },
      { status: 401 },
    );
  }

  try {
    const resolvedNamespace = await resolveEffectiveClusterNamespace(
      keycloakAccessToken,
      namespace,
    );
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend rejected the cluster list request.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch (error) {
    if (error instanceof WorkspaceNamespaceResolutionError) {
      return NextResponse.json(
        {
          message: error.message,
        },
        {
          status: error.status,
        },
      );
    }

    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : "Could not reach the backend cluster list endpoint.";

    console.error("Cluster list proxy failed", error);

    return NextResponse.json(
      {
        message,
      },
      {
        status: 502,
      },
    );
  }
}
