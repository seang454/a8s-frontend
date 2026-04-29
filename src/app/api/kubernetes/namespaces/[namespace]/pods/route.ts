import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ namespace: string }> },
) {
  try {
    const { namespace } = await params;
    const normalizedNamespace = namespace.trim();

    if (!normalizedNamespace) {
      return NextResponse.json(
        {
          message: "The namespace path parameter is required.",
        },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const podsUrl = `${getBackendApiBaseUrl()}/api/kubernetes/namespaces/${encodeURIComponent(normalizedNamespace)}/pods`;
    const podsResponse = await fetch(podsUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const podsPayload = await parseBackendPayload(podsResponse);

    if (!podsResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            podsPayload,
            "Could not load Kubernetes pods for this namespace.",
          ),
        },
        { status: podsResponse.status },
      );
    }

    return NextResponse.json(podsPayload, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the Kubernetes pod list route right now.",
      },
      { status: 502 },
    );
  }
}
