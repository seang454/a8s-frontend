import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import { callBackendProfileGet } from "@/lib/profile-api";

type CreateMonolithicProjectPayload = {
  architectureType?: string;
  autoDeployEnabled?: boolean;
  autoDeployTrigger?: string;
  branch?: string;
  env?: MonolithicEnvVarPayload[];
  envFileContent?: string;
  envVars?: MonolithicEnvVarPayload[];
  environmentVariables?: MonolithicEnvVarPayload[];
  projectName?: string;
  releaseTagPattern?: string;
  repoFullName?: string;
  repoUrl?: string;
};

type MonolithicEnvVarPayload = {
  name?: unknown;
  value?: unknown;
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
    && "detail" in payload
    && typeof payload.detail === "string"
    && payload.detail.trim().length > 0
  ) {
    return payload.detail.trim();
  }

  if (
    payload
    && typeof payload === "object"
    && "title" in payload
    && typeof payload.title === "string"
    && payload.title.trim().length > 0
  ) {
    return payload.title.trim();
  }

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

function normalizeEnvVars(value: unknown) {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const envVars = value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || !("name" in entry)) {
      return [];
    }

    const rawName = entry.name;
    if (typeof rawName !== "string" || rawName.trim().length === 0) {
      return [];
    }

    const rawValue = "value" in entry ? entry.value : "";
    return [{
      name: rawName.trim(),
      value: rawValue == null ? "" : String(rawValue),
    }];
  });

  return envVars.length > 0 ? envVars : undefined;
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
  const payload = (await request.json().catch(() => null)) as CreateMonolithicProjectPayload | null;
  const backendApiBaseUrl = getBackendApiBaseUrl();

  if (!payload?.repoUrl?.trim()) {
    return NextResponse.json(
      {
        message: "A repository URL is required before deploying a monolithic project.",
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
  } catch (error) {
    console.error("[projects/monolithic] failed to resolve backend profile before deploy", {
      backendApiBaseUrl,
      error,
    });
    return NextResponse.json(
      {
        message: `Could not reach backend profile endpoint at ${backendApiBaseUrl}. Check BACKEND_API_BASE_URL/BACKEND_API_URL/API_URL runtime env.`,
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
    architectureType: normalizeOptionalText(payload.architectureType) || "monolithic",
    autoDeployEnabled: typeof payload.autoDeployEnabled === "boolean"
      ? payload.autoDeployEnabled
      : undefined,
    autoDeployTrigger: normalizeOptionalText(payload.autoDeployTrigger),
    releaseTagPattern: normalizeOptionalText(payload.releaseTagPattern),
    envFileContent: normalizeOptionalText(payload.envFileContent),
    envVars: normalizeEnvVars(payload.envVars ?? payload.environmentVariables ?? payload.env),
  };

  try {
    const backendResponse = await fetch(`${backendApiBaseUrl}/api/v1/projects`, {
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
  } catch (error) {
    console.error("[projects/monolithic] failed to reach backend deployment endpoint", {
      backendApiBaseUrl,
      error,
    });
    return NextResponse.json(
      {
        message: `Could not reach backend deployment endpoint at ${backendApiBaseUrl}. Check BACKEND_API_BASE_URL/BACKEND_API_URL/API_URL runtime env.`,
      },
      { status: 502 },
    );
  }
}
