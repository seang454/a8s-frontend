import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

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

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}/rollback`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not trigger rollback for this microservice project.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(
      {
        kind: "microservices",
        project: backendPayload,
      },
      { status: backendResponse.status },
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the rollback route right now.",
      },
      { status: 502 },
    );
  }
}
