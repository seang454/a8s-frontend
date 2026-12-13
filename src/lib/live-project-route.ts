import { NextResponse } from "next/server";
import { getFrontBffServerUrl } from "@/lib/front-bff";
import { callBackendProfileGet } from "@/lib/profile-api";

type BackendUserSession = {
  keycloakAccessToken: string;
  backendUserId: string;
};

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

async function parseBackendPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractBackendErrorMessage(payload: unknown, fallback: string) {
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

  if (
    payload &&
    typeof payload === "object" &&
    "detail" in payload &&
    typeof payload.detail === "string" &&
    payload.detail.trim().length > 0
  ) {
    return payload.detail.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

async function resolveBackendUserSession(requestHeaders: Headers) {
  try {
    const cookie = requestHeaders.get("cookie") || "";
    if (!cookie) {
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: "An authenticated front-bff session is required.",
          },
          { status: 401 },
        ),
      };
    }

    const tokenRes = await fetch(`${getFrontBffServerUrl()}/auth/token`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });

    if (!tokenRes.ok) {
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: "An authenticated front-bff session is required.",
          },
          { status: 401 },
        ),
      };
    }

    const tokenJson = (await tokenRes.json().catch(() => null)) as {
      accessToken?: string;
      userId?: string;
    } | null;

    const keycloakAccessToken = tokenJson?.accessToken?.trim() || "";
    if (!keycloakAccessToken) {
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: "An access token from front-bff is required.",
          },
          { status: 401 },
        ),
      };
    }

    let backendUserId: string | null = tokenJson?.userId?.trim() || null;
    try {
      const backendProfileResult = await callBackendProfileGet(keycloakAccessToken);
      if (backendProfileResult.response.ok) {
        backendUserId = extractBackendUserId(backendProfileResult.payload) || backendUserId;
      }
    } catch {
      // Backend profile endpoint may not be implemented yet; fall back to front-bff user id
    }

    if (!backendUserId) {
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: "Could not determine user identity from front-bff session.",
          },
          { status: 401 },
        ),
      };
    }

    return {
      ok: true as const,
      data: {
        keycloakAccessToken,
        backendUserId,
      } satisfies BackendUserSession,
    };
  } catch (error) {
    console.error("[live-projects] unexpected error while resolving front-bff session", error);
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          message: "Could not resolve the authenticated backend session.",
        },
        { status: 502 },
      ),
    };
  }
}

export {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
};
