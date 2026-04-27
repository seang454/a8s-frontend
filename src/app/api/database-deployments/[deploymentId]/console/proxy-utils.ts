import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";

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
    "details" in payload &&
    typeof payload.details === "string" &&
    payload.details.trim().length > 0
  ) {
    return payload.details.trim();
  }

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

type ProxyDatabaseConsoleOptions = {
  backendPath: string;
  fallbackMessage: string;
  method: "GET" | "POST";
  request: Request;
};

export async function proxyDatabaseConsoleRequest({
  backendPath,
  fallbackMessage,
  method,
  request,
}: ProxyDatabaseConsoleOptions) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message:
          "You need an active authenticated session before using the database console.",
      },
      { status: 401 },
    );
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id,
  );
  if (!keycloakAccessToken) {
    return NextResponse.json(
      {
        message:
          "A Keycloak access token is required before using the database console.",
      },
      { status: 401 },
    );
  }

  try {
    const requestUrl = new URL(request.url);
    const backendUrl = `${getBackendApiBaseUrl()}${backendPath}${
      requestUrl.search || ""
    }`;
    const requestBody = method === "POST" ? await request.text() : undefined;
    const backendResponse = await fetch(backendUrl, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
        ...(method === "POST"
          ? {
              "Content-Type":
                request.headers.get("content-type") || "application/json",
            }
          : {}),
      },
      body: method === "POST" ? requestBody : undefined,
      cache: "no-store",
    });
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(backendPayload, fallbackMessage),
        },
        {
          status: backendResponse.status,
        },
      );
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : fallbackMessage;

    console.error("Database console proxy failed", error);

    return NextResponse.json(
      {
        message,
      },
      {
        status: 502,
      },
    );
  }
}
