import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

async function proxyWebhookRequest(
  projectId: string,
  method: "GET" | "POST",
  keycloakAccessToken: string,
  payload?: unknown,
) {
  const backendResponse = await fetch(
    `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}/webhook`,
    {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
        ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
      },
      body: method === "POST" ? JSON.stringify(payload) : undefined,
      cache: "no-store",
    },
  );
  const backendPayload = await parseBackendPayload(backendResponse);

  if (!backendResponse.ok) {
    return NextResponse.json(
      {
        message: extractBackendErrorMessage(
          backendPayload,
          method === "POST"
            ? "Could not configure the monolith webhook."
            : "Could not load the monolith webhook settings.",
        ),
      },
      { status: backendResponse.status },
    );
  }

  return NextResponse.json(backendPayload, { status: backendResponse.status });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    return proxyWebhookRequest(
      projectId,
      "GET",
      backendUserSession.data.keycloakAccessToken,
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the webhook route right now.",
      },
      { status: 502 },
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const payload = await request.json().catch(() => null);
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    return proxyWebhookRequest(
      projectId,
      "POST",
      backendUserSession.data.keycloakAccessToken,
      payload,
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the webhook route right now.",
      },
      { status: 502 },
    );
  }
}
