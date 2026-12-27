import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import {
  normalizeDatabaseDeploymentList,
  normalizeDatabaseDeploymentRecord,
} from "@/lib/database-deployment-normalize";

type DatabaseDeploymentPayload = {
  workspaceId?: string;
  workspaceNamespace?: string;
  name?: string;
  projectName?: string;
  engine?: string;
  deploymentMode?: string;
  topology?: string;
  databaseName?: string;
  username?: string;
  password?: string;
  version?: string;
  sizeProfile?: string;
  profile?: string;
  storageSize?: string;
  storageClassName?: string;
  environment?: string;
  targetClusterId?: string;
  targetClusterName?: string;
  existingAuthSecretName?: string;
  networkPolicyEnabled?: boolean;
  tls?: {
    enabled?: boolean;
    requireSsl?: boolean;
    existingSecretName?: string;
    includeCa?: boolean;
  };
};

function normalizeEngine(raw: string | undefined): string {
  const normalized = (raw ?? "").trim().toUpperCase();
  switch (normalized) {
    case "POSTGRES":
    case "POSTGRESQL":
    case "PG":
      return "POSTGRESQL";
    case "MYSQL":
    case "MARIADB":
      return "MYSQL";
    case "MONGO":
    case "MONGODB":
      return "MONGODB";
    case "REDIS":
      return "REDIS";
    case "CASSANDRA":
      return "CASSANDRA";
    default:
      return normalized || "POSTGRESQL";
  }
}

function normalizeTopology(raw: string | undefined): string {
  const normalized = (raw ?? "").trim().toUpperCase().replace(/-/g, "_");
  switch (normalized) {
    case "SINGLE":
    case "STANDALONE":
      return "STANDALONE";
    case "PRIMARY_REPLICA":
    case "REPLICA":
      return "PRIMARY_REPLICA";
    case "CLUSTER":
    case "HA":
    case "HA_CLUSTER":
      return "HA_CLUSTER";
    default:
      return "STANDALONE";
  }
}

function normalizeResourceProfile(raw: string | undefined): string {
  const normalized = (raw ?? "").trim().toUpperCase().replace(/-/g, "_");
  switch (normalized) {
    case "DEV":
    case "DEV_SHARED":
    case "FREE":
      return "DEV_SHARED";
    case "SMALL":
    case "SMALL_1C_2G":
      return "SMALL_1C_2G";
    case "MEDIUM":
    case "MEDIUM_2C_4G":
      return "MEDIUM_2C_4G";
    case "LARGE":
    case "LARGE_4C_8G":
      return "LARGE_4C_8G";
    case "XLARGE":
    case "XLARGE_8C_16G":
      return "XLARGE_8C_16G";
    default:
      return "SMALL_1C_2G";
  }
}

function defaultStorageForProfile(profile: string): string {
  switch (profile) {
    case "DEV_SHARED":
    case "SMALL_1C_2G":
      return "10Gi";
    case "MEDIUM_2C_4G":
      return "20Gi";
    case "LARGE_4C_8G":
      return "50Gi";
    case "XLARGE_8C_16G":
      return "100Gi";
    default:
      return "10Gi";
  }
}

async function resolveActiveWorkspace(
  backendBase: string,
  keycloakAccessToken: string,
): Promise<{ workspaceId: string | null; namespace: string | null }> {
  const authHeaders = {
    Accept: "application/json",
    Authorization: `Bearer ${keycloakAccessToken}`,
  };

  try {
    const bootstrapRes = await fetch(`${backendBase}/api/v1/workspaces/bootstrap`, {
      method: "GET",
      headers: authHeaders,
      cache: "no-store",
    });
    if (bootstrapRes.ok) {
      const data = (await bootstrapRes.json().catch(() => null)) as Record<string, unknown> | null;
      const wsId =
        typeof data?.workspaceId === "string"
          ? data.workspaceId
          : typeof data?.id === "string"
            ? data.id
            : null;
      const ns = typeof data?.namespace === "string" ? data.namespace : null;
      if (wsId) {
        return { workspaceId: wsId, namespace: ns };
      }
    }
  } catch {
    // Fall through to workspace list lookup
  }

  try {
    const listRes = await fetch(`${backendBase}/api/v1/workspaces`, {
      method: "GET",
      headers: authHeaders,
      cache: "no-store",
    });
    if (listRes.ok) {
      const data = await listRes.json().catch(() => null);
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : Array.isArray(data?.data)
            ? data.data
            : [];
      const first = list[0] as Record<string, unknown> | undefined;
      const wsId =
        typeof first?.id === "string"
          ? first.id
          : typeof first?.workspaceId === "string"
            ? first.workspaceId
            : null;
      const ns = typeof first?.namespace === "string" ? first.namespace : null;
      return { workspaceId: wsId, namespace: ns };
    }
  } catch {
    // Ignore
  }

  return { workspaceId: null, namespace: null };
}

function hasNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidDeploymentPayload(value: unknown): value is DatabaseDeploymentPayload {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as DatabaseDeploymentPayload;
  return (
    hasNonEmptyString(payload.projectName) &&
    hasNonEmptyString(payload.engine) &&
    hasNonEmptyString(payload.deploymentMode) &&
    hasNonEmptyString(payload.databaseName) &&
    hasNonEmptyString(payload.version) &&
    (hasNonEmptyString(payload.sizeProfile) ||
      hasNonEmptyString(payload.storageSize))
  );
}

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

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const payload = (await request.json().catch(() => null)) as unknown;
  if (!isValidDeploymentPayload(payload)) {
    return NextResponse.json(
      {
        message: "A complete single-database deployment payload is required.",
      },
      { status: 400 },
    );
  }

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
    const backendBase = getBackendApiBaseUrl();
    const resolvedWorkspace =
      hasNonEmptyString(payload.workspaceId)
        ? {
            workspaceId: payload.workspaceId.trim(),
            namespace: hasNonEmptyString(payload.workspaceNamespace)
              ? payload.workspaceNamespace.trim()
              : null,
          }
        : await resolveActiveWorkspace(backendBase, keycloakAccessToken);

    if (!resolvedWorkspace.workspaceId) {
      return NextResponse.json(
        {
          message: "Could not resolve an active workspace for database deployment.",
        },
        { status: 400 },
      );
    }

    const normalizedProfile = normalizeResourceProfile(
      payload.profile ?? payload.sizeProfile,
    );
    const normalizedStorageSize = hasNonEmptyString(payload.storageSize)
      ? payload.storageSize.trim()
      : defaultStorageForProfile(normalizedProfile);

    const deployRequestBody = {
      workspaceId: resolvedWorkspace.workspaceId,
      name: (payload.name ?? payload.projectName ?? payload.databaseName ?? "").trim(),
      engine: normalizeEngine(payload.engine),
      version: payload.version!.trim(),
      topology: normalizeTopology(payload.topology ?? payload.deploymentMode),
      profile: normalizedProfile,
      storageSize: normalizedStorageSize,
      ...(hasNonEmptyString(payload.targetClusterId)
        ? { targetClusterId: payload.targetClusterId.trim() }
        : {}),
      ...(hasNonEmptyString(payload.targetClusterName)
        ? { targetClusterName: payload.targetClusterName.trim() }
        : {}),
      ...(hasNonEmptyString(payload.workspaceNamespace)
        ? { workspaceNamespace: payload.workspaceNamespace.trim() }
        : resolvedWorkspace.namespace
          ? { workspaceNamespace: resolvedWorkspace.namespace }
          : {}),
      ...(hasNonEmptyString(payload.databaseName)
        ? { databaseName: payload.databaseName.trim() }
        : {}),
      ...(hasNonEmptyString(payload.username)
        ? { username: payload.username.trim() }
        : {}),
      ...(hasNonEmptyString(payload.password)
        ? { password: payload.password }
        : {}),
    };

    const backendResponse = await fetch(
      `${backendBase}/api/v1/database-deployments`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(deployRequestBody),
        cache: "no-store",
      },
    );
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      const finalMessage = extractErrorMessage(
        backendPayload,
        "The backend rejected the database deployment request.",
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

    return NextResponse.json(
      normalizeDatabaseDeploymentRecord(backendPayload, resolvedWorkspace.namespace),
      {
        status: backendResponse.status,
      },
    );
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : "Could not reach the backend database deployment endpoint.";

    console.error("Database deployment proxy failed", error);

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

export async function GET() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before viewing deployments.",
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
        message: "A Keycloak access token is required before loading deployments.",
      },
      { status: 401 },
    );
  }

  try {
    const backendBase = getBackendApiBaseUrl();
    const authHeaders = {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    };
    const resolvedWorkspace = await resolveActiveWorkspace(backendBase, keycloakAccessToken);
    if (!resolvedWorkspace.workspaceId) {
      return NextResponse.json([], { status: 200 });
    }

    const wsId = encodeURIComponent(resolvedWorkspace.workspaceId);
    let backendResponse = await fetch(
      `${backendBase}/api/v1/database-deployments/workspace/${wsId}`,
      {
        method: "GET",
        headers: authHeaders,
        cache: "no-store",
      },
    );

    // Fallback to dbaas-command if dbaas-query is unavailable or hasn't projected yet
    if (!backendResponse.ok && (backendResponse.status === 404 || backendResponse.status >= 500)) {
      const commandResponse = await fetch(
        `${backendBase}/api/v1/databases/workspace/${wsId}`,
        {
          method: "GET",
          headers: authHeaders,
          cache: "no-store",
        },
      );
      if (commandResponse.ok) {
        backendResponse = commandResponse;
      }
    }

    let backendPayload = await parsePayload(backendResponse);

    // Also fall back to dbaas-command if dbaas-query returned 200 [] (eventual consistency lag)
    if (backendResponse.ok && Array.isArray(backendPayload) && backendPayload.length === 0) {
      const commandResponse = await fetch(
        `${backendBase}/api/v1/databases/workspace/${wsId}`,
        {
          method: "GET",
          headers: authHeaders,
          cache: "no-store",
        },
      );
      if (commandResponse.ok) {
        const commandPayload = await parsePayload(commandResponse);
        if (Array.isArray(commandPayload) && commandPayload.length > 0) {
          backendResponse = commandResponse;
          backendPayload = commandPayload;
        }
      }
    }

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend rejected the database deployment list request.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(
      normalizeDatabaseDeploymentList(backendPayload, resolvedWorkspace.namespace),
      {
        status: backendResponse.status,
      },
    );
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : "Could not reach the backend database deployment list endpoint.";

    console.error("Database deployment list proxy failed", error);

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
