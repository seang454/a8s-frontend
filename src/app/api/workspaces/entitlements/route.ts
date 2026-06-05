import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  backendAuthorizationHeaders,
  requireBackendApiSession,
} from "@/lib/api-security";

function buildBackendUrl() {
  return `${getBackendApiBaseUrl()}/api/v1/workspaces/entitlements`;
}

export async function GET(request: Request) {
  const sessionResult = await requireBackendApiSession(request, {
    requireTrustedMutation: false,
  });
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const backendResponse = await fetch(buildBackendUrl(), {
      method: "GET",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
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
    console.warn("Backend workspace entitlements proxy request failed.", error);

    return NextResponse.json(
      {
        message: "Could not reach the backend workspace entitlements endpoint right now.",
      },
      { status: 502 },
    );
  }
}
