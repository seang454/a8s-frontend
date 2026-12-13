import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveCurrentWorkspaceId(
  backendBase: string,
  headers: Record<string, string>
): Promise<string | null> {
  try {
    const res = await fetch(`${backendBase}/api/v1/workspaces`, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.content)
        ? data.content
        : Array.isArray(data?.data)
          ? data.data
          : [];
    const first = list[0];
    if (first && typeof first.id === "string") {
      return first.id;
    }
    return null;
  } catch {
    return null;
  }
}

async function handleProxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { path } = await context.params;
  const backendBase = getBackendApiBaseUrl();
  const authHeaders = backendAuthorizationHeaders(sessionResult.data, {
    Accept: "application/json",
  });

  const resolvedSegments = [...path];
  const currentIdx = resolvedSegments.indexOf("current");
  if (currentIdx >= 0) {
    const wsId = await resolveCurrentWorkspaceId(backendBase, authHeaders);
    if (!wsId) {
      return NextResponse.json(
        { message: "Could not resolve active workspace for email alerts." },
        { status: 400 }
      );
    }
    resolvedSegments[currentIdx] = wsId;
  }

  const targetUrl = `${backendBase}/api/v1/notifications/cluster-alerts/${resolvedSegments.join("/")}`;
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD" && method !== "DELETE";
  const bodyText = hasBody ? await request.text() : undefined;

  try {
    const backendResponse = await fetch(targetUrl, {
      method,
      headers: {
        ...authHeaders,
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      body: bodyText,
      cache: "no-store",
    });

    if (backendResponse.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const contentType = backendResponse.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await backendResponse.json().catch(() => null)
      : await backendResponse.text().catch(() => null);

    if (!backendResponse.ok) {
      const msg =
        payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
          ? payload.message
          : typeof payload === "string" && payload.trim()
            ? payload.trim()
            : `Backend request failed (${backendResponse.status})`;
      return NextResponse.json({ message: msg }, { status: backendResponse.status });
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Cluster email alerts proxy error:", error);
    return NextResponse.json(
      { message: "Failed to reach notification service." },
      { status: 502 }
    );
  }
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

export async function PUT(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}
