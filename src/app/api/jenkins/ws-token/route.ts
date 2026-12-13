import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveBackendWebSocketBaseUrl() {
  const publicBase =
    process.env.NEXT_PUBLIC_BACKEND_API_BASE_URL?.trim()
    || process.env.NEXT_PUBLIC_SITE_URL?.trim()
    || getBackendApiBaseUrl();
  const backendApiUrl = new URL(publicBase);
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
        message: "You need an active authenticated session before streaming logs.",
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
        message: "A Keycloak access token is required before streaming logs.",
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
