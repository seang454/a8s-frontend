import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id } = await context.params;
  const bridge = new URL(request.url).searchParams.get("bridge");
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}/argocd-agent/connect${
    bridge ? `?bridge=${encodeURIComponent(bridge)}` : ""
  }`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });

    const payload = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: payload?.message || "Failed to connect cluster to Central Argo CD" },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Failed to connect Argo CD agent:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
