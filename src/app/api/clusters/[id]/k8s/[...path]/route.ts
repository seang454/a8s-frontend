import { NextRequest, NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; path: string[] }> };
type ProxyMethod = "GET" | "DELETE" | "PUT" | "POST";

async function proxyK8sRequest(
  request: NextRequest,
  context: RouteContext,
  method: ProxyMethod
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id, path } = await context.params;
  const subPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const search = request.nextUrl.search || "";
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}/k8s/${subPath}${search}`;

  const extraHeaders: Record<string, string> = {
    Accept: "application/json",
  };
  let body: string | undefined;
  if (method === "PUT" || method === "POST") {
    body = await request.text();
    extraHeaders["Content-Type"] = request.headers.get("content-type") || "application/json";
  }

  try {
    const res = await fetch(backendUrl, {
      method,
      headers: backendAuthorizationHeaders(sessionResult.data, extraHeaders),
      body,
      cache: "no-store",
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("content-type") || "application/json" },
    });
  } catch (error) {
    console.error("Failed to proxy cluster K8s request:", error);
    return NextResponse.json(
      { message: "Cluster backend service unreachable" },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyK8sRequest(request, context, "GET");
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyK8sRequest(request, context, "DELETE");
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyK8sRequest(request, context, "PUT");
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyK8sRequest(request, context, "POST");
}
