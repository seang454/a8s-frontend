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
      console.warn("[live-projects-route] backend user session could not be resolved");
      return backendUserSession.response;
    }

    const { keycloakAccessToken, backendUserId } = backendUserSession.data;
    console.info("[live-projects-route] loading combined live projects", {
      backendUserId,
    });
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/live?userId=${encodeURIComponent(backendUserId)}`,
      {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
      },
    );
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      console.error("[live-projects-route] backend live-projects request failed", {
        status: backendResponse.status,
        payload: backendPayload,
      });
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not load live projects from the backend.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    console.info("[live-projects-route] combined live projects loaded", {
      count: Array.isArray(backendPayload) ? backendPayload.length : null,
      backendUserId,
    });

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error("[live-projects-route] unexpected route failure", error);
    return NextResponse.json(
      {
        message: "Could not resolve the live projects route right now.",
      },
      { status: 502 },
    );
  }
}
