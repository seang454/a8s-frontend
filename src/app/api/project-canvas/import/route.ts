import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import type { CanvasImportResponse } from "@/types/project-canvas";

type ImportPayload = {
  repoUrl?: string;
  branch?: string;
  githubToken?: string;
};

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

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const payload = (await request.json().catch(() => null)) as ImportPayload | null;
  if (!payload?.repoUrl?.trim()) {
    return NextResponse.json(
      {
        message: "A GitHub repository URL is required before scanning.",
      },
      { status: 400 },
    );
  }

  const session = await getAuth().api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        code: "AUTH_SESSION_REQUIRED" satisfies ImportErrorCode,
        message: "You need an active authenticated session before scanning a repository.",
      },
      { status: 401 },
    );
  }

  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  );
  if (!keycloakTokenResult.accessToken) {
    return NextResponse.json(
      {
        code: "KEYCLOAK_TOKEN_REQUIRED" satisfies ImportErrorCode,
        message: "A Keycloak access token is required before scanning a repository.",
      },
      { status: 401 },
    );
  }

  const manualGithubToken = payload.githubToken?.trim() || "";
  const githubTokenResult = manualGithubToken
    ? { accessToken: manualGithubToken }
    : await resolveFreshOAuthAccessToken(
      request.headers,
      "github",
      session.user.id,
    );

  try {
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}/api/v1/projects/microservices/detect`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakTokenResult.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        branch: payload.branch,
        githubToken: githubTokenResult.accessToken || "",
        repoUrl: payload.repoUrl,
      }),
      cache: "no-store",
    });

    const backendPayload = await parsePayload(backendResponse);
    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          code:
            backendResponse.status === 401
              ? ("KEYCLOAK_TOKEN_REQUIRED" satisfies ImportErrorCode)
              : undefined,
          message: extractErrorMessage(
            backendPayload,
            "The backend could not scan this repository.",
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
        message: "Could not reach the backend repository detection endpoint.",
      },
      { status: 502 },
    );
  }
}
