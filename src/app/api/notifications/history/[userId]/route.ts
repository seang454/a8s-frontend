import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveFreshOAuthAccessToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  const backendUrl = getBackendApiBaseUrl();

  const tokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    userId,
  );

  if (!tokenResult.accessToken) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const res = await fetch(`${backendUrl}/api/notifications/history/${userId}`, {
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
      },
    });

    if (!res.ok) {
      return NextResponse.json({ message: "Failed to fetch history" }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Error fetching notification history:", err);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
