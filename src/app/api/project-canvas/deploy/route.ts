import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import { callBackendProfileGet } from "@/lib/profile-api";
import type { CanvasDeployPayload } from "@/types/project-canvas";

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (
    payload
    && typeof payload === "object"
    && "error" in payload
    && typeof payload.error === "string"
    && payload.error.trim().length > 0
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

function extractBackendUserId(payload: unknown) {
  if (
    payload
    && typeof payload === "object"
    && "userId" in payload
    && typeof payload.userId === "string"
    && payload.userId.trim().length > 0
  ) {
    return payload.userId.trim();
  }

  return null;
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as CanvasDeployPayload | null;

  if (!payload) {
    return NextResponse.json(
      {
        message: "A deployment payload is required.",
      },
      { status: 400 },
    );
  }

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before deploying.",
      },
      { status: 401 },
    );
  }

  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    requestHeaders,
    "keycloak",
    session.user.id,
  );
  if (!keycloakTokenResult.accessToken) {
    return NextResponse.json(
      {
        message: "A Keycloak access token is required before deploying.",
      },
      { status: 401 },
    );
  }

  let backendUserId: string | null = null;
  try {
    const backendProfileResult = await callBackendProfileGet(keycloakTokenResult.accessToken);
    const resolvedBackendUserId = extractBackendUserId(backendProfileResult.payload);

    if (!backendProfileResult.response.ok || !resolvedBackendUserId) {
      return NextResponse.json(
        {
          message: !backendProfileResult.response.ok
            ? backendProfileResult.message
            : "Could not resolve the backend user profile before deploying.",
        },
        { status: backendProfileResult.response.status },
      );
    }

    backendUserId = resolvedBackendUserId;
  } catch {
    return NextResponse.json(
      {
        message: "Could not reach the backend profile endpoint before deploying.",
      },
      { status: 502 },
    );
  }

  const normalizedPayload: CanvasDeployPayload = {
    ...payload,
    userId: backendUserId,
  };

  try {
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}/api/v1/projects/microservices`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakTokenResult.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalizedPayload),
      cache: "no-store",
    });
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend rejected the microservice deployment request.",
          ),
        },
        {
          status: backendResponse.status,
        },
      );
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch {
    return NextResponse.json(
      {
        message: "Could not reach the backend deployment endpoint.",
      },
      {
        status: 502,
      },
    );
  }
}
