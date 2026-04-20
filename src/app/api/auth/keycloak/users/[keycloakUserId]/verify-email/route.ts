import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

function buildBackendUrl(keycloakUserId: string) {
  return `${getBackendApiBaseUrl()}/api/v1/auth/keycloak/users/${encodeURIComponent(keycloakUserId)}/verify-email`;
}

async function proxyOnboardingRequest(
  method: "GET" | "POST",
  keycloakUserId: string,
) {
  try {
    const backendResponse = await fetch(buildBackendUrl(keycloakUserId), {
      method,
      headers: {
        Accept: "application/json",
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
    console.warn("Backend onboarding proxy request failed.", error);

    return NextResponse.json(
      {
        message: "Could not reach the backend onboarding endpoint right now.",
      },
      { status: 502 },
    );
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ keycloakUserId: string }> },
) {
  const { keycloakUserId } = await context.params;
  return proxyOnboardingRequest("GET", keycloakUserId);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ keycloakUserId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { keycloakUserId } = await context.params;
  return proxyOnboardingRequest("POST", keycloakUserId);
}
