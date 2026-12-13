import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id } = await context.params;
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}/argocd-agent/status`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "GET",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });

    const payload = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: payload?.message || "Failed to fetch Argo CD agent status" },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Failed to fetch Argo CD agent status:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
