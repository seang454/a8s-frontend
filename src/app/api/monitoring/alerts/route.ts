import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export interface AlertmanagerAlertItem {
  fingerprint: string;
  alertname: string;
  severity: "critical" | "warning" | "info" | string;
  state: string;
  namespace: string;
  service: string;
  summary: string;
  startsAt: string;
  receiver: string;
}

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Authentication required to view active alerts." },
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
  for (const key of ["namespace", "cluster"]) {
    const val = (searchParams.get(key) || "").trim();
    if (val) query.set(key, val);
  }
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/monitoring/alerts${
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
        source: "alertmanager",
        activeCount: 0,
        criticalCount: 0,
        warningCount: 0,
        alerts: [],
        notice:
          (data && typeof data === "object" && "message" in data && String(data.message)) ||
          `Monitoring backend returned HTTP ${response.status}. Ensure a8s-monitoring-metrics-service is running.`,
      });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return NextResponse.json({
      source: "alertmanager",
      activeCount: 0,
      criticalCount: 0,
      warningCount: 0,
      alerts: [],
      notice:
        err instanceof Error
          ? `Unable to reach monitoring service: ${err.message}`
          : "Unable to reach monitoring service.",
    });
  }
}
