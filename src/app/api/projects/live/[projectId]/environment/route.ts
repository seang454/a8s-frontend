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
  return `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}/environment`;
}

async function resolveSession(projectId: string) {
  if (!projectIdPattern.test(projectId.trim())) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          message: "Project link is invalid.",
        },
        { status: 400 },
      ),
    };
  }

  const requestHeaders = await headers();
  const backendUserSession = await resolveBackendUserSession(requestHeaders);

  if (!backendUserSession.ok) {
    return {
      ok: false as const,
      response: backendUserSession.response,
    };
  }

  return {
    ok: true as const,
    token: backendUserSession.data.keycloakAccessToken,
  };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const session = await resolveSession(projectId);

    if (!session.ok) {
      return session.response;
    }

    const backendResponse = await fetch(backendPath(projectId), {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.token}`,
      },
      cache: "no-store",
    });
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not load the project environment.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the project environment route right now." },
      { status: 502 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const payload = await request.json().catch(() => null);
    const session = await resolveSession(projectId);

    if (!session.ok) {
      return session.response;
    }

    const backendResponse = await fetch(backendPath(projectId), {
      method: "PUT",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.token}`,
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
            "Could not save the project environment.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the project environment route right now." },
      { status: 502 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const session = await resolveSession(projectId);

    if (!session.ok) {
      return session.response;
    }

    const backendResponse = await fetch(backendPath(projectId), {
      method: "PUT",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ envVars: [] }),
      cache: "no-store",
    });
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not clear the project environment.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the project environment route right now." },
      { status: 502 },
    );
  }
}
