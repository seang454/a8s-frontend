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
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}/bootstrap`;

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
        {
          message:
            payload?.message ||
            (backendResponse.status === 409
              ? "Agent is not connected yet. Run the kubectl apply command first."
              : "Failed to start cluster bootstrap"),
        },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Failed to trigger cluster bootstrap:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
