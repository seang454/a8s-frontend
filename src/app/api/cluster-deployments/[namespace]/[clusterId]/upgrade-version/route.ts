import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import {
  resolveEffectiveClusterNamespace,
  WorkspaceNamespaceResolutionError,
} from "@/lib/server-cluster-namespace";

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }
  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object") {
    if ("details" in payload && typeof payload.details === "string" && payload.details.trim()) {
      return payload.details.trim();
    }
    if ("message" in payload && typeof payload.message === "string" && payload.message.trim()) {
      return payload.message.trim();
    }
  }
  return typeof payload === "string" && payload.trim() ? payload.trim() : fallback;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { namespace, clusterId } = await params;
  const payload = await request.json().catch(() => null);
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    return NextResponse.json({ message: "Authenticated session required" }, { status: 401 });
  }

  const token = await resolveFreshKeycloakBearerToken(requestHeaders, session.user.id);
  if (!token) {
    return NextResponse.json({ message: "Access token required" }, { status: 401 });
  }

  try {
    const resolvedNamespace = await resolveEffectiveClusterNamespace(token, namespace);
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/cluster/namespaces/${encodeURIComponent(resolvedNamespace)}/clusters/${encodeURIComponent(clusterId)}/upgrade-version`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: extractErrorMessage(backendPayload, "The backend rejected the cluster version upgrade request.") },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch (error) {
    if (error instanceof WorkspaceNamespaceResolutionError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error("Cluster version upgrade proxy failed", error);
    return NextResponse.json({ message: "Could not reach the backend cluster version upgrade endpoint." }, { status: 502 });
  }
}
