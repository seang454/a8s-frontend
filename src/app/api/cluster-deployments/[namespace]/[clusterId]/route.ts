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

export async function GET(
  request: Request,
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
        message: "You need an active authenticated session before viewing the cluster.",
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
        message: "A Keycloak access token is required before loading the cluster.",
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
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters/${encodeURIComponent(clusterId)}`,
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
            "The backend rejected the cluster detail request.",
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
        : "Could not reach the backend cluster detail endpoint.";

    console.error("Cluster detail proxy failed", error);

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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { namespace, clusterId } = await params;
  const payload = (await request.json().catch(() => null)) as unknown;

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before updating.",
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
        message: "A Keycloak access token is required before updating.",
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
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters/${encodeURIComponent(clusterId)}`,
      {
        method: "PATCH",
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
        "The backend rejected the cluster update request.",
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
        : "Could not reach the backend cluster update endpoint.";

    console.error("Cluster update proxy failed", error);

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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { namespace, clusterId } = await params;

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before deleting.",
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
        message: "A Keycloak access token is required before deleting.",
      },
      { status: 401 },
    );
  }

  try {
    const resolvedNamespace = await resolveEffectiveClusterNamespace(
      keycloakAccessToken,
      namespace,
    );
    const requestUrl = new URL(request.url);
    const deleteData = requestUrl.searchParams.get("deleteData") === "true";
    const backendUrl = new URL(
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters/${encodeURIComponent(clusterId)}`,
    );

    if (deleteData) {
      backendUrl.searchParams.set("deleteData", "true");
    }

    const backendResponse = await fetch(
      backendUrl,
      {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
      },
    );
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      const finalMessage = extractErrorMessage(
        backendPayload,
        "The backend rejected the cluster deletion request.",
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

    return NextResponse.json({
      disksDeleted: (backendPayload as { disksDeleted?: boolean } | null)?.disksDeleted !== false,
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
        : "Could not reach the backend cluster deletion endpoint.";

    console.error("Cluster deletion proxy failed", error);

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
