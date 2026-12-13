import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function POST(request: Request) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/agent-token`;
  const body = await request.text();

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
        "Content-Type": "application/json",
      }),
      body,
      cache: "no-store",
    });

    const payload = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message:
            payload?.message ||
            `Failed to generate agent install command (HTTP ${backendResponse.status})`,
        },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Failed to generate cluster agent token:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
