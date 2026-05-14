import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const backendUserSession = await resolveBackendUserSession(request.headers);

  if (!backendUserSession.ok) {
    return backendUserSession.response;
  }

  try {
    const res = await fetch(
      `${getBackendApiBaseUrl()}/api/notifications/preferences/${backendUserSession.data.backendUserId}`,
      {
        headers: {
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );

    if (!res.ok) {
      return NextResponse.json(
        { message: "Failed to fetch preferences" },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Error fetching notification preferences:", err);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const backendUserSession = await resolveBackendUserSession(request.headers);

  if (!backendUserSession.ok) {
    return backendUserSession.response;
  }

  const body = await request.json();

  try {
    const res = await fetch(
      `${getBackendApiBaseUrl()}/api/notifications/preferences/${backendUserSession.data.backendUserId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );

    if (!res.ok) {
      return NextResponse.json(
        { message: "Failed to update preferences" },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Error updating notification preferences:", err);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}
