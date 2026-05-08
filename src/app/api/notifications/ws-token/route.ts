import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveBackendWebSocketBaseUrl() {
  const backendApiUrl = new URL(getBackendApiBaseUrl());
  backendApiUrl.protocol = backendApiUrl.protocol === "https:" ? "wss:" : "ws:";
  return backendApiUrl.origin;
}

export async function GET(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before receiving notifications.",
      },
      { status: 401 },
    );
  }

  // Get a fresh Keycloak token for backend authentication
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  );

  if (!keycloakTokenResult.accessToken) {
    return NextResponse.json(
      {
        message: "A Keycloak access token is required for notifications.",
      },
      { status: 401 },
    );
  }

  return NextResponse.json(
    {
      token: keycloakTokenResult.accessToken,
      wsBaseUrl: resolveBackendWebSocketBaseUrl(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
