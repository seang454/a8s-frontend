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

function backendPath(projectId: string) {
  return `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}/environment/import`;
}

export async function POST(
  request: Request,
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

    const incomingFormData = await request.formData();
    const backendFormData = new FormData();
    const file = incomingFormData.get("file");
    if (file instanceof File) {
      backendFormData.append("file", file);
    }

    const backendResponse = await fetch(backendPath(projectId), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
      },
      body: backendFormData,
      cache: "no-store",
    });
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not import the project environment file.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the environment import route right now." },
      { status: 502 },
    );
  }
}
