import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export interface CentralizedLogItem {
  timestamp: string;
  level: "error" | "warn" | "info" | "debug" | string;
  service: string;
  namespace: string;
  traceId: string;
  message: string;
  source: "loki" | "opensearch" | string;
}

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Authentication required to query centralized logs." },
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
  const query = new URLSearchParams();
  for (const key of ["namespace", "cluster", "query", "level", "traceId", "source", "limit"]) {
    const val = (searchParams.get(key) || "").trim();
    if (val) query.set(key, val);
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/monitoring/logs${
    query.toString() ? `?${query.toString()}` : ""
  }`;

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
        source: searchParams.get("source") || "all",
        total: 0,
        logs: [],
        notice:
          (data && typeof data === "object" && "message" in data && String(data.message)) ||
          `Monitoring backend returned HTTP ${response.status}. Ensure a8s-monitoring-metrics-service is running.`,
      });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return NextResponse.json({
      source: searchParams.get("source") || "all",
      total: 0,
      logs: [],
      notice:
        err instanceof Error
          ? `Unable to reach monitoring service: ${err.message}`
          : "Unable to reach monitoring service.",
    });
  }
}
