import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export interface TraceSpanItem {
  spanId: string;
  serviceName: string;
  operationName: string;
  startOffsetMs: number;
  durationMs: number;
  hasError: boolean;
}

export interface TraceSummaryItem {
  traceId: string;
  source?: "jaeger" | "tempo" | string;
  serviceName: string;
  operationName: string;
  durationMs: number;
  spanCount: number;
  hasError: boolean;
  startTimeIso: string;
  spans?: TraceSpanItem[];
}

export interface TraceAnalyticsSummary {
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  errorRatePercent: number;
  avgSpansPerTrace: number;
  timeSeries: Array<{
    time: string;
    p50Ms: number;
    p95Ms: number;
    count: number;
    errors: number;
  }>;
  topOperations: Array<{
    operation: string;
    avgDurationMs: number;
    count: number;
  }>;
}

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Authentication required to view distributed traces." },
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
  for (const key of ["service", "namespace", "cluster", "source", "lookback", "limit"]) {
    const val = (searchParams.get(key) || "").trim();
    if (val) query.set(key, val);
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/monitoring/traces${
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
      signal: AbortSignal.timeout(10000),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      return NextResponse.json({
        source: searchParams.get("source") || "all",
        services: [],
        traces: [],
        notice:
          (data && typeof data === "object" && "message" in data && String(data.message)) ||
          `Monitoring backend returned HTTP ${response.status}. Ensure a8s-monitoring-metrics-service is running.`,
      });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return NextResponse.json({
      source: searchParams.get("source") || "all",
      services: [],
      traces: [],
      notice:
        err instanceof Error
          ? `Unable to reach monitoring service: ${err.message}`
          : "Unable to reach monitoring service.",
    });
  }
}
