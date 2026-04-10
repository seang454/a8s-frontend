import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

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
  } catch {
    return NextResponse.json(
      {
        message: method === "POST"
          ? "Failed to trigger backend onboarding."
          : "Failed to load backend onboarding status.",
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
  _request: Request,
  context: { params: Promise<{ keycloakUserId: string }> },
) {
  const { keycloakUserId } = await context.params;
  return proxyOnboardingRequest("POST", keycloakUserId);
}
