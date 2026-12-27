import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export interface ProfileHotspotItem {
  serviceName: string;
  namespace: string;
  cluster: string;
  profileType: string;
  status: "ACTIVE" | "IDLE";
}

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Authentication required to view continuous CPU profiles." },
      { status: 401 }
    );
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id
  );
  if (!keycloakAccessToken) {
    return NextResponse.json(
      { message: "Missing Keycloak access token. Please sign in again." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const namespace = (searchParams.get("namespace") || "").trim();
  const query = namespace ? `?namespace=${encodeURIComponent(namespace)}` : "";
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/monitoring/profiles${query}`;

  try {
    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${keycloakAccessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      return NextResponse.json({
        source: "pyroscope",
        profiles: [],
        notice:
          (data && typeof data === "object" && "message" in data && String(data.message)) ||
          `Monitoring backend returned HTTP ${response.status}. Ensure a8s-monitoring-metrics-service is running.`,
      });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return NextResponse.json({
      source: "pyroscope",
      profiles: [],
      notice:
        err instanceof Error
          ? `Unable to reach monitoring service: ${err.message}`
          : "Unable to reach monitoring service.",
    });
  }
}
