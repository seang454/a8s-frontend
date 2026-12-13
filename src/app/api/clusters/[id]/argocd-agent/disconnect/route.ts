import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id } = await context.params;
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}/argocd-agent/disconnect`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "DELETE",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });

    const payload = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: payload?.message || "Failed to disconnect Argo CD agent" },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Failed to disconnect Argo CD agent:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
