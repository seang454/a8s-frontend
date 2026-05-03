import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import {
  resolveEffectiveClusterNamespace,
  WorkspaceNamespaceResolutionError,
} from "@/lib/server-cluster-namespace";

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

  if (!rawPayload || typeof rawPayload !== 'object') {
    return NextResponse.json(
      { message: "A complete cluster deployment payload is required." },
      { status: 400 },
    );
  }

  // Translate simple payload to complex backend ClusterDeploymentRequest
  const engine = (rawPayload.engine || "POSTGRESQL").toUpperCase();
  const instances = rawPayload.deploymentMode === "cluster" ? 3 : 1;
  const storageSize = rawPayload.storageSize || (rawPayload.sizeProfile === "small" ? "10Gi" : rawPayload.sizeProfile === "medium" ? "50Gi" : "100Gi");
  const cpuRequest = rawPayload.sizeProfile === "small" ? "500m" : rawPayload.sizeProfile === "medium" ? "2000m" : "4000m";
  const cpuLimit = rawPayload.sizeProfile === "small" ? "1000m" : rawPayload.sizeProfile === "medium" ? "4000m" : "8000m";
  const memoryRequest = rawPayload.sizeProfile === "small" ? "512Mi" : rawPayload.sizeProfile === "medium" ? "4Gi" : "16Gi";
  const memoryLimit = rawPayload.sizeProfile === "small" ? "1Gi" : rawPayload.sizeProfile === "medium" ? "8Gi" : "32Gi";

  const safeProjectName = rawPayload.projectName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .substring(0, 30);
  const defaultDatabase = rawPayload.databaseName || safeProjectName || "app_database";
  const defaultUsername = rawPayload.username || (safeProjectName ? `app_${safeProjectName}`.substring(0, 32) : "app_user");

  const payload = {
    releaseName: rawPayload.projectName,
    namespace: namespace,
    cluster: {
      name: rawPayload.projectName,
      environment: rawPayload.environment || "DEVELOPMENT",
    },
    database: {
      engine: engine,
      enabled: true,
      instances: instances,
      storageSize: storageSize,
      storageClass: rawPayload.storageClassName || null,
      externalAccessEnabled: false,
      port: engine === "POSTGRESQL" ? 5432 : engine === "MYSQL" ? 3306 : engine === "MONGODB" ? 27017 : engine === "REDIS" ? 6379 : 9042,
      publicHostnames: [],
      tlsEnabled: false,
      tlsMode: null,
      tlsSecretName: null,
      tlsCaSecretName: null,
      monitoringEnabled: true,
      notes: "",
      resource: {
        cpuRequest,
        cpuLimit,
        memRequest: memoryRequest,
        memLimit: memoryLimit,
        resourceProfile: rawPayload.sizeProfile ? rawPayload.sizeProfile.toUpperCase() : "SMALL"
      },
      postgresql: engine === "POSTGRESQL" ? {
        walEnabled: false,
        bootstrapDatabase: defaultDatabase,
        bootstrapOwner: defaultUsername
      } : undefined,
      mongo: engine === "MONGODB" ? {
        replicaSetHorizonsEnabled: false
      } : undefined,
      cassandra: engine === "CASSANDRA" ? {
        clusterName: rawPayload.projectName,
        datacenter: "dc1",
        requireClientAuth: true
      } : undefined,
    },
    secrets: {
      pgPassword: engine === "POSTGRESQL" ? rawPayload.password : null,
      mongoPassword: engine === "MONGODB" ? rawPayload.password : null,
      mysqlPassword: engine === "MYSQL" ? rawPayload.password : null,
      redisPassword: engine === "REDIS" ? rawPayload.password : null,
      cassandraPassword: engine === "CASSANDRA" ? rawPayload.password : null,
    }
  };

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

    let responsePayload: unknown = backendPayload;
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
            "engine" in matchedCluster ? matchedCluster.engine : engine,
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
