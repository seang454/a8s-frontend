import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import { callBackendProfileGet } from "@/lib/profile-api";

type CreateMonolithicProjectPayload = {
  architectureType?: string;
  appPort?: number;
  autoDeployEnabled?: boolean;
  autoDeployTrigger?: string;
  branch?: string;
  projectName?: string;
  releaseTagPattern?: string;
  repoFullName?: string;
  repoUrl?: string;
};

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

function normalizeOptionalText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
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

function normalizeAppPort(value: unknown) {
  if (value == null || value === "") {
    return undefined;
  }

  if (typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 65_535) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value.trim(), 10);

    if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65_535) {
      return parsed;
    }
  }

  return null;
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as CreateMonolithicProjectPayload | null;

  if (!payload?.repoUrl?.trim()) {
    return NextResponse.json(
      {
        message: "A repository URL is required before deploying a monolithic project.",
      },
      { status: 400 },
    );
  }

  const normalizedAppPort = normalizeAppPort(payload.appPort);
  if (normalizedAppPort === null) {
    return NextResponse.json(
      {
        message: "App port must be a valid number between 1 and 65535.",
      },
      { status: 400 },
    );
  }

  const requestHeaders = await headers();
  const auth = getAuth();
  const session = await auth.api.getSession({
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

  const backendBody = {
    userId: backendUserId,
    projectName: normalizeOptionalText(payload.projectName),
    repoUrl: payload.repoUrl.trim(),
    repoFullName: normalizeOptionalText(payload.repoFullName),
    branch: normalizeOptionalText(payload.branch),
    appPort: normalizedAppPort,
    architectureType: normalizeOptionalText(payload.architectureType) || "monolithic",
    autoDeployEnabled: typeof payload.autoDeployEnabled === "boolean"
      ? payload.autoDeployEnabled
      : undefined,
    autoDeployTrigger: normalizeOptionalText(payload.autoDeployTrigger),
    releaseTagPattern: normalizeOptionalText(payload.releaseTagPattern),
  };

  try {
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}/api/v1/projects`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakTokenResult.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(backendBody),
      cache: "no-store",
    });
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend rejected the monolithic deployment request.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch {
    return NextResponse.json(
      {
        message: "Could not reach the backend monolithic deployment endpoint.",
      },
      { status: 502 },
    );
  }
}
