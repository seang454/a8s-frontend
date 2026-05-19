import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeOptionalText(value: string | null) {
  const trimmedValue = value?.trim();
  return trimmedValue && trimmedValue.length > 0 ? trimmedValue : null;
}

function normalizePositiveInteger(value: string | null) {
  if (!value) {
    return null;
  }

  const parsedValue = Number.parseInt(value.trim(), 10);
  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    return null;
  }

  return parsedValue;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ namespace: string; podName: string }> },
) {
  try {
    const { namespace, podName } = await params;
    const normalizedNamespace = namespace.trim();
    const normalizedPodName = podName.trim();

    if (!normalizedNamespace || !normalizedPodName) {
      return NextResponse.json(
        {
          message: "Both namespace and pod name are required.",
        },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const requestUrl = new URL(request.url);
    const container = normalizeOptionalText(requestUrl.searchParams.get("container"));
    const tailLines = normalizePositiveInteger(requestUrl.searchParams.get("tailLines"));
    const targetClusterName = normalizeOptionalText(
      requestUrl.searchParams.get("targetClusterName"),
    );

    const { keycloakAccessToken } = backendUserSession.data;
    const streamUrl = new URL(
      `${getBackendApiBaseUrl()}/api/kubernetes/namespaces/${encodeURIComponent(normalizedNamespace)}/pods/${encodeURIComponent(normalizedPodName)}/logs/stream`,
    );

    if (container) {
      streamUrl.searchParams.set("container", container);
    }
    if (tailLines) {
      streamUrl.searchParams.set("tailLines", String(tailLines));
    }
    if (targetClusterName) {
      streamUrl.searchParams.set("targetClusterName", targetClusterName);
    }

    const upstream = await fetch(streamUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "text/event-stream",
        Authorization: `Bearer ${keycloakAccessToken}`,
        "Cache-Control": "no-cache",
      },
      cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => "");
      return new Response(text || "Failed to start the Kubernetes pod log stream.", {
        status: upstream.status,
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the Kubernetes pod log stream route right now.",
      },
      { status: 502 },
    );
  }
}
