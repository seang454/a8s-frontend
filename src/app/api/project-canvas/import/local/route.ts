import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import type { CanvasImportResponse } from "@/types/project-canvas";

type ImportErrorCode =
  | "AUTH_SESSION_REQUIRED"
  | "KEYCLOAK_TOKEN_REQUIRED";

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    payload.error.trim().length > 0
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const session = await getAuth().api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        code: "AUTH_SESSION_REQUIRED" satisfies ImportErrorCode,
        message: "You need an active authenticated session before scanning local source files.",
      },
      { status: 401 },
    );
  }

  const keycloakBearerToken = await resolveFreshKeycloakBearerToken(
    request.headers,
    session.user.id,
  );
  if (!keycloakBearerToken) {
    return NextResponse.json(
      {
        code: "KEYCLOAK_TOKEN_REQUIRED" satisfies ImportErrorCode,
        message: "A Keycloak access token is required before scanning local source files.",
      },
      { status: 401 },
    );
  }
  const contentType = request.headers.get("content-type");
  if (!contentType) {
    return NextResponse.json(
      {
        message: "The local-source upload is missing a multipart content type.",
      },
      { status: 400 },
    );
  }

  try {
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/microservices/detect/upload`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakBearerToken}`,
          "Content-Type": contentType,
        },
        body: request.body,
        duplex: "half",
        cache: "no-store",
      } as RequestInit & { duplex: "half" },
    );

    const backendPayload = await parsePayload(backendResponse);
    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend could not scan this local source upload.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload as CanvasImportResponse, {
      status: backendResponse.status,
    });
  } catch {
    return NextResponse.json(
      {
        message: "Could not reach the backend local-source detection endpoint.",
      },
      { status: 502 },
    );
  }
}
