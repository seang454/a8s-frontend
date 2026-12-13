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

  const { keycloakAccessToken } = sessionResult.data;

  try {
    const res = await fetch(`${backendUrl}/api/v1/notifications/me`, {
      headers: {
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { message: "Failed to fetch history" },
        { status: res.status },
      );
    }

    const raw = await res.json();
    const list = Array.isArray(raw)
      ? raw.map((item: Record<string, unknown>) => ({
          ...item,
          tone: typeof item.tone === "string" ? item.tone.toLowerCase() : "info",
        }))
      : [];
    return NextResponse.json(list);
  } catch (err) {
    console.error("Error fetching notification history:", err);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}
