import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

function buildBackendUrl() {
  return `${getBackendApiBaseUrl()}/api/v1/workspaces/bootstrap`;
}

async function proxyWorkspaceBootstrapRequest(request: Request, method: "GET" | "POST") {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const backendResponse = await fetch(buildBackendUrl(), {
      method,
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
    console.warn("Backend workspace bootstrap proxy request failed.", error);

    return NextResponse.json(
      {
        message: "Could not reach the backend workspace bootstrap endpoint right now.",
      },
      { status: 502 },
    );
  }
}

export async function GET(request: Request) {
  return proxyWorkspaceBootstrapRequest(request, "GET");
}

export async function POST(request: Request) {
  return proxyWorkspaceBootstrapRequest(request, "POST");
}
