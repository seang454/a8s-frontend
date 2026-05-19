import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
) {
  const backendUrl = getBackendApiBaseUrl();

  const sessionResult = await resolveBackendUserSession(request.headers);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { keycloakAccessToken, backendUserId } = sessionResult.data;

  try {
    const res = await fetch(`${backendUrl}/api/notifications/history/${backendUserId}`, {
      headers: {
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        { message: "Failed to fetch history" },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Error fetching notification history:", err);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}
