import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }
  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
    return payload.message;
  }
  return fallback;
}

async function proxyRequest(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json({ message: "Authenticated session required" }, { status: 401 });
  }

  const token = await resolveFreshKeycloakBearerToken(requestHeaders, session.user.id);
  if (!token) {
    return NextResponse.json({ message: "Access token required" }, { status: 401 });
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/alerts/${path}`;
  const method = request.method;
  const body = ["POST", "PUT", "PATCH"].includes(method) ? await request.text() : undefined;

  try {
    const backendResponse = await fetch(backendUrl, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body,
      cache: "no-store",
    });

    if (!backendResponse.ok) {
      console.error(`Alerts backend error: ${backendResponse.status} for ${backendUrl}`);
    }

    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: extractErrorMessage(backendPayload, "Backend error") },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch (error) {
    console.error(`Alerts proxy failed for ${path}`, error);
    return NextResponse.json({ message: "Backend unreachable" }, { status: 502 });
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
