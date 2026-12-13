import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

async function proxyWorkspaceRequest(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { path } = await context.params;
  const subPath = path.map((seg) => encodeURIComponent(seg)).join("/");
  const incomingUrl = new URL(request.url);
  const query = incomingUrl.search || "";
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/workspaces/${subPath}${query}`;

  const method = request.method.toUpperCase();
  const hasBody = method === "POST" || method === "PUT" || method === "PATCH";
  const body = hasBody ? await request.text() : undefined;

  try {
    const backendResponse = await fetch(backendUrl, {
      method,
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      }),
      body,
      cache: "no-store",
    });

    if (backendResponse.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const text = await backendResponse.text();
    return new NextResponse(text, {
      status: backendResponse.status,
      headers: {
        "Content-Type": backendResponse.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    console.error("Failed to reach workspace team backend:", error);
    return NextResponse.json({ message: "Workspace service unreachable" }, { status: 502 });
  }
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyWorkspaceRequest(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyWorkspaceRequest(request, context);
}

export async function PATCH(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyWorkspaceRequest(request, context);
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyWorkspaceRequest(request, context);
}
