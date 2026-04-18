import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import type { CanvasDeployPayload } from "@/types/project-canvas";

type BackendProfilePayload = {
  userId?: string | null;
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

async function resolveBackendUserId(keycloakAccessToken: string) {
  try {
    const response = await fetch(`${getBackendApiBaseUrl()}/api/v1/profile/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    const payload = (await parsePayload(response)) as BackendProfilePayload | null;
    const userId =
      payload?.userId && typeof payload.userId === "string"
        ? payload.userId.trim()
        : "";

    return response.ok && userId ? userId : null;
  } catch {
    return null;
  }
}

async function resolveKeycloakUserId(sessionUserId: string) {
  try {
    const auth = getAuth();
    const authContext = await auth.$context;
    const accounts = await authContext.internalAdapter.findAccounts(sessionUserId);
    const keycloakAccount = accounts.find(
      (account) =>
        account.providerId === "keycloak" &&
        typeof account.accountId === "string" &&
        account.accountId.trim().length > 0,
    );

    return keycloakAccount?.accountId?.trim() || null;
  } catch {
    return null;
  }
}

async function triggerBackendOnboarding(keycloakUserId: string) {
  try {
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/auth/keycloak/users/${encodeURIComponent(keycloakUserId)}/verify-email`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    return response.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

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

  const backendUserId = await resolveBackendUserId(
    keycloakTokenResult.accessToken,
  );
  if (!backendUserId) {
    return NextResponse.json(
      {
        message:
          "Could not resolve the backend user profile for this session. Refresh your session and try deploying again.",
      },
      { status: 401 },
    );
  }

  const normalizedPayload: CanvasDeployPayload = {
    ...payload,
    userId: backendUserId,
  };

  try {
    const sendDeployRequest = () =>
      fetch(`${getBackendApiBaseUrl()}/api/v1/projects/microservices`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakTokenResult.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(normalizedPayload),
        cache: "no-store",
      });

    let backendResponse = await sendDeployRequest();
    let backendPayload = await parsePayload(backendResponse);

    const backendMessage = extractErrorMessage(
      backendPayload,
      "The backend rejected the microservice deployment request.",
    );

    if (
      backendResponse.status === 409 &&
      /workspace not found|complete onboarding first/i.test(backendMessage)
    ) {
      const keycloakUserId = await resolveKeycloakUserId(session.user.id);
      if (keycloakUserId) {
        const onboardTriggered = await triggerBackendOnboarding(keycloakUserId);
        if (onboardTriggered) {
          backendResponse = await sendDeployRequest();
          backendPayload = await parsePayload(backendResponse);
        }
      }
    }

    if (!backendResponse.ok) {
      const finalMessage = extractErrorMessage(
        backendPayload,
        "The backend rejected the microservice deployment request.",
      );

      return NextResponse.json(
        {
          message:
            backendResponse.status === 409 &&
            /workspace not found|complete onboarding first/i.test(finalMessage)
              ? "Your backend workspace is not ready yet. Finish onboarding from the dashboard once, then try the deployment again."
              : finalMessage,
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
