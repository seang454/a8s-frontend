import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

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
  const backendUserSession = await resolveBackendUserSession(request.headers);

  if (!backendUserSession.ok) {
    return backendUserSession.response;
  }

  return NextResponse.json(
    {
      token: backendUserSession.data.keycloakAccessToken,
      wsBaseUrl: resolveBackendWebSocketBaseUrl(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
