import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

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

export async function GET(request: Request) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const incomingUrl = new URL(request.url);
  const includeManaged = incomingUrl.searchParams.get("includeManaged");
  const backendUrl =
    includeManaged === "true"
      ? `${getBackendApiBaseUrl()}/api/v1/clusters?includeManaged=true`
      : `${getBackendApiBaseUrl()}/api/v1/clusters`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "GET",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });

    const payload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: extractErrorMessage(payload, "Failed to load clusters") },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error("Failed to reach clusters backend:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters`;
  const body = await request.text();

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
        "Content-Type": "application/json",
      }),
      body,
      cache: "no-store",
    });

    const payload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: extractErrorMessage(payload, "Failed to import cluster") },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: backendResponse.status });
  } catch (error) {
    console.error("Failed to send cluster import request to backend:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
