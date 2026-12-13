import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export async function GET(
  _request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await context.params;
    const trimmedProjectId = projectId?.trim();
    if (!trimmedProjectId) {
      return NextResponse.json(
        { message: "Project ID is required." },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/pipelines/project/${encodeURIComponent(trimmedProjectId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );

    const payload = await parseBackendPayload(response);
    if (!response.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            payload,
            "Could not load deployment runs for this project.",
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve deployment history right now." },
      { status: 502 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await context.params;
    const trimmedProjectId = projectId?.trim();
    if (!trimmedProjectId) {
      return NextResponse.json(
        { message: "Project ID is required." },
        { status: 400 },
      );
    }

    const requestUrl = new URL(request.url);
    const pipelineId = requestUrl.searchParams.get("pipelineId")?.trim();
    const scope = requestUrl.searchParams.get("scope")?.trim();

    if (!pipelineId && scope !== "failed") {
      return NextResponse.json(
        { message: "Specify pipelineId or scope=failed to delete." },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const targetUrl = pipelineId
      ? `${getBackendApiBaseUrl()}/api/v1/pipelines/${encodeURIComponent(pipelineId)}`
      : `${getBackendApiBaseUrl()}/api/v1/pipelines/project/${encodeURIComponent(trimmedProjectId)}/failed`;

    const response = await fetch(targetUrl, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const payload = await parseBackendPayload(response);
    if (!response.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            payload,
            "Could not delete deployment run.",
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload ?? { ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Could not reach deployment history service." },
      { status: 502 },
    );
  }
}
