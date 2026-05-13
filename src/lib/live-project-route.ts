import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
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
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      console.warn("[live-projects] no Better Auth session user was found");
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: "An authenticated session is required before loading projects.",
          },
          { status: 401 },
        ),
      };
    }

    const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
      requestHeaders,
      session.user.id,
    );

    if (!keycloakAccessToken) {
      console.warn("[live-projects] no Keycloak access token was resolved", {
        betterAuthUserId: session.user.id,
      });
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: "A Keycloak access token is required before loading projects.",
          },
          { status: 401 },
        ),
      };
    }

    const backendProfileResult = await callBackendProfileGet(keycloakAccessToken);
    const backendUserId = extractBackendUserId(backendProfileResult.payload);

    if (!backendProfileResult.response.ok || !backendUserId) {
      console.error("[live-projects] backend profile lookup failed", {
        status: backendProfileResult.response.status,
        message: backendProfileResult.message,
        payload: backendProfileResult.payload,
      });
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            message: !backendProfileResult.response.ok
              ? backendProfileResult.message
              : "Could not resolve the backend user profile before loading projects.",
          },
          { status: backendProfileResult.response.status },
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
    console.error("[live-projects] unexpected error while resolving backend session", error);
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          message: "Could not resolve the authenticated backend session before loading projects.",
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
