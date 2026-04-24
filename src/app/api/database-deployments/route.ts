import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

type DatabaseDeploymentPayload = {
  projectName?: string;
  engine?: string;
  deploymentMode?: string;
  databaseName?: string;
  username?: string;
  password?: string;
  version?: string;
  sizeProfile?: string;
  storageSize?: string;
  storageClassName?: string;
  environment?: string;
  existingAuthSecretName?: string;
  networkPolicyEnabled?: boolean;
  tls?: {
    enabled?: boolean;
    requireSsl?: boolean;
    existingSecretName?: string;
    includeCa?: boolean;
  };
};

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
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/database-deployments`,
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

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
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
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/database-deployments`,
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
            "The backend rejected the database deployment list request.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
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
