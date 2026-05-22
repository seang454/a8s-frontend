import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const backendUrl = getBackendApiBaseUrl();

  const sessionResult = await resolveBackendUserSession(request.headers);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { keycloakAccessToken, backendUserId } = sessionResult.data;

  try {
    const res = await fetch(
      `${backendUrl}/api/notifications/preferences/${backendUserId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${keycloakAccessToken}`,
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
  const backendUrl = getBackendApiBaseUrl();

  const sessionResult = await resolveBackendUserSession(request.headers);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { keycloakAccessToken, backendUserId } = sessionResult.data;

  try {
    const body = await request.json();

    const res = await fetch(
      `${backendUrl}/api/notifications/preferences/${backendUserId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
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