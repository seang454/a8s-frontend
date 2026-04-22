import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

function buildBackendUrl() {
  return `${getBackendApiBaseUrl()}/api/v1/workspaces/bootstrap`;
}

async function proxyWorkspaceBootstrapRequest(method: "GET" | "POST") {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before workspace bootstrap.",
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
        message: "A Keycloak access token is required before workspace bootstrap.",
      },
      { status: 401 },
    );
  }

  try {
    const backendResponse = await fetch(buildBackendUrl(), {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    const contentType = backendResponse.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await backendResponse.json().catch(() => null)
      : await backendResponse.text().catch(() => null);

    return NextResponse.json(payload, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.warn("Backend workspace bootstrap proxy request failed.", error);

    return NextResponse.json(
      {
        message: "Could not reach the backend workspace bootstrap endpoint right now.",
      },
      { status: 502 },
    );
  }
}

export async function GET() {
  return proxyWorkspaceBootstrapRequest("GET");
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  return proxyWorkspaceBootstrapRequest("POST");
}
