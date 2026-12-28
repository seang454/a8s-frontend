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

export async function PUT(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await resolveBackendUserSession(requestHeaders);
    if (!session.ok) {
      return session.response;
    }

    const body = (await request.json()) as {
      featureKey?: string;
      enabled?: boolean;
      reason?: string;
    };

    const featureKey = String(body.featureKey || "").trim();
    if (!featureKey) {
      return NextResponse.json({ ok: false, message: "featureKey is required." }, { status: 400 });
    }

    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/admin/system/features/${encodeURIComponent(featureKey)}`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.data.keycloakAccessToken}`,
        },
        body: JSON.stringify({
          enabled: Boolean(body.enabled),
          reason: body.reason ?? "",
        }),
        cache: "no-store",
      },
    );

    const payload = await parseBackendPayload(response);
    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: extractBackendErrorMessage(
            payload,
            "Could not update feature flag (Admin role required).",
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Could not reach gateway to update feature flag." },
      { status: 502 },
    );
  }
}
