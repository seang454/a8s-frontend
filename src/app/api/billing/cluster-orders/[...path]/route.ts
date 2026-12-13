import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

async function proxyClusterOrderBilling(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { path } = await context.params;
  const incomingUrl = new URL(request.url);
  const subPath = path.map(encodeURIComponent).join("/");
  const targetUrl = `${getBackendApiBaseUrl()}/api/v1/billing/cluster-orders/${subPath}${incomingUrl.search}`;

  try {
    const method = request.method;
    const hasBody = method !== "GET" && method !== "HEAD";
    const body = hasBody ? await request.text() : undefined;

    const res = await fetch(targetUrl, {
      method,
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      }),
      body: hasBody && body ? body : undefined,
      cache: "no-store",
    });

    const text = await res.text();
    const contentType = res.headers.get("content-type") || "application/json";
    return new NextResponse(text, {
      status: res.status,
      headers: { "Content-Type": contentType },
    });
  } catch (error) {
    console.error("Cluster order billing proxy error:", error);
    return NextResponse.json({ message: "Billing service unreachable" }, { status: 502 });
  }
}

export const GET = proxyClusterOrderBilling;
export const POST = proxyClusterOrderBilling;
