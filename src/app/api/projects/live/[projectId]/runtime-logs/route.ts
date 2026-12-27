import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const requestUrl = new URL(request.url);
    const podName = requestUrl.searchParams.get("podName")?.trim();
    const container = requestUrl.searchParams.get("container")?.trim();
    const tailLines = requestUrl.searchParams.get("tailLines")?.trim() || "200";

    if (!podName) {
      return NextResponse.json(
        { message: "podName query parameter is required." },
        { status: 400 },
      );
    }

    const backendUrl = new URL(
      `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}/runtime-logs`,
    );
    backendUrl.searchParams.set("podName", podName);
    backendUrl.searchParams.set("tailLines", tailLines);
    if (container) {
      backendUrl.searchParams.set("container", container);
    }

    const backendResponse = await fetch(backendUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not load runtime logs for this pod.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the runtime logs route right now." },
      { status: 502 },
    );
  }
}
