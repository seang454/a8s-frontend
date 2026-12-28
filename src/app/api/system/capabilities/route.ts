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
    // Without the login, the public address answers with the sign-in page instead of the list
    const session = await resolveBackendUserSession(await headers());
    if (!session.ok) {
      return session.response;
    }

    const response = await fetch(`${getBackendApiBaseUrl()}/api/v1/system/capabilities`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.data.keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    const payload = await parseBackendPayload(response);
    if (!response.ok) {
      return NextResponse.json(
        {
          capabilities: {},
          message: extractBackendErrorMessage(
            payload,
            "Could not load system capabilities.",
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        capabilities: {},
        message: "Gateway capabilities endpoint is temporarily unreachable.",
      },
      { status: 502 },
    );
  }
}
