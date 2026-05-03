import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

function backendPath(projectId: string, serviceId: string) {
  return `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceId)}/environment`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string; serviceId: string }> },
) {
  try {
    const { projectId, serviceId } = await params;
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(backendPath(projectId, serviceId), {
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
            "Could not load the service environment.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the service environment route right now." },
      { status: 502 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ projectId: string; serviceId: string }> },
) {
  try {
    const { projectId, serviceId } = await params;
    const payload = await request.json().catch(() => null);
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(backendPath(projectId, serviceId), {
      method: "PUT",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not save the service environment.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the service environment route right now." },
      { status: 502 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ projectId: string; serviceId: string }> },
) {
  try {
    const { projectId, serviceId } = await params;
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(backendPath(projectId, serviceId), {
      method: "DELETE",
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
            "Could not clear the service environment.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the service environment route right now." },
      { status: 502 },
    );
  }
}
