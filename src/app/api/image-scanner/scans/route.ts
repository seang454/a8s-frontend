import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export async function GET() {
  try {
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/image-scanner/scans`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not load image scan history.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch (error) {
    console.error("[image-scanner/scans] history route failure", error);
    return NextResponse.json(
      { message: "Could not load image scan history right now." },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json().catch(() => null);
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/image-scanner/scans`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload ?? {}),
        cache: "no-store",
      },
    );
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not start this image scan.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch (error) {
    console.error("[image-scanner/scans] route failure", error);
    return NextResponse.json(
      { message: "Could not start the image scan right now." },
      { status: 502 },
    );
  }
}
