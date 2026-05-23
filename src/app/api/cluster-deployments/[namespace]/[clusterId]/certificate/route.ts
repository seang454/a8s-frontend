import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import {
  resolveEffectiveClusterNamespace,
  WorkspaceNamespaceResolutionError,
} from "@/lib/server-cluster-namespace";

async function parseErrorPayload(response: Response) {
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const { namespace, clusterId } = await params;
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before downloading the certificate.",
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
        message: "A Keycloak access token is required before downloading the certificate.",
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
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters/${encodeURIComponent(clusterId)}/certificate`,
      {
        method: "GET",
        headers: {
          Accept: "application/x-pem-file,text/plain",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );

    if (!backendResponse.ok) {
      const backendPayload = await parseErrorPayload(backendResponse);

      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend rejected the certificate download request.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    const certificate = await backendResponse.text();
    return new NextResponse(certificate, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition":
          backendResponse.headers.get("content-disposition") ||
          `attachment; filename="${clusterId}-ca.crt"`,
        "Content-Type":
          backendResponse.headers.get("content-type") ||
          "application/x-pem-file; charset=utf-8",
      },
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
        : "Could not reach the backend certificate endpoint.";

    console.error("Cluster certificate proxy failed", error);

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
