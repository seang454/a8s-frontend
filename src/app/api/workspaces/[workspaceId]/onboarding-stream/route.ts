import { headers } from "next/headers";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await params;
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id
  );

  if (!keycloakAccessToken) {
    return new Response("Unauthorized: Missing Keycloak token", { status: 401 });
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/workspaces/${workspaceId}/onboarding-stream`;

  try {
    const upstream = await fetch(backendUrl, {
      method: "GET",
      headers: {
        Accept: "text/event-stream",
        Authorization: `Bearer ${keycloakAccessToken}`,
        "Cache-Control": "no-cache",
      },
      cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => "");
      return new Response(text || "Failed to start onboarding log stream.", {
        status: upstream.status,
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("Failed to proxy onboarding stream request:", error);
    return new Response("Could not reach the backend onboarding stream endpoint.", {
      status: 502,
    });
  }
}
