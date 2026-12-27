import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }

  try {
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}/monitoring`,
      {
        method: "PATCH",
        headers: backendAuthorizationHeaders(sessionResult.data, {
          Accept: "application/json",
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({ mode: body.mode, host: body.host, port: body.port }),
        cache: "no-store",
      },
    );
    const payload = await backendResponse.json().catch(() => null);
    return NextResponse.json(
      backendResponse.ok ? payload : { message: payload?.message || "Failed to change monitoring" },
      { status: backendResponse.status },
    );
  } catch (error) {
    console.error("Failed to change cluster monitoring:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
