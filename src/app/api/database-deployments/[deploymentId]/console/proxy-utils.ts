import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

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
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const requestUrl = new URL(request.url);
    const backendUrl = `${getBackendApiBaseUrl()}${backendPath}${
      requestUrl.search || ""
    }`;
    const requestBody = method === "POST" ? await request.text() : undefined;
    const backendResponse = await fetch(backendUrl, {
      method,
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
        ...(method === "POST"
          ? {
              "Content-Type":
                request.headers.get("content-type") || "application/json",
            }
          : {}),
      }),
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
