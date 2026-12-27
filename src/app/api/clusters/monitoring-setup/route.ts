import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function GET(request: Request) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}/api/v1/clusters/monitoring-setup`, {
      headers: backendAuthorizationHeaders(sessionResult.data, { Accept: "application/json" }),
      cache: "no-store",
    });
    const payload = await backendResponse.json().catch(() => null);
    return NextResponse.json(
      backendResponse.ok ? payload : { message: payload?.message || "Failed to load the monitoring setup" },
      { status: backendResponse.status },
    );
  } catch (error) {
    console.error("Failed to load monitoring setup:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
