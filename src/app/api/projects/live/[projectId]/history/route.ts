import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;

    if (!projectIdPattern.test(projectId.trim())) {
      return NextResponse.json(
        {
          message: "Project link is invalid.",
        },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const historyUrl = `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}/history`;
    const historyResponse = await fetch(historyUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const historyPayload = await parseBackendPayload(historyResponse);

    if (!historyResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            historyPayload,
            "Could not load the requested microservice deployment history.",
          ),
        },
        { status: historyResponse.status },
      );
    }

    return NextResponse.json(historyPayload, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the project deployment history route right now.",
      },
      { status: 502 },
    );
  }
}
