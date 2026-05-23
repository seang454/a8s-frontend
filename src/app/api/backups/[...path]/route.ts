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
  if (payload && typeof payload === "object") {
    if ("details" in payload && typeof payload.details === "string" && payload.details.trim().length > 0) {
      return payload.details.trim();
    }
    if ("message" in payload && typeof payload.message === "string" && payload.message.trim().length > 0) {
      return payload.message.trim();
    }
  }
  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }
  return fallback;
}

async function proxyRequest(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const isBlobDownload = path[0] === "blob";
  const backendPath = isBlobDownload ? ["download", ...path.slice(1)] : path;
  const pathString = backendPath.join("/");
  const url = new URL(request.url);
  const searchParams = url.searchParams.toString();
  
  const backendUrl = `${getBackendApiBaseUrl()}/api/backups/${pathString}${searchParams ? `?${searchParams}` : ""}`;
  
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json({ message: "Authenticated session required" }, { status: 401 });
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(requestHeaders, session.user.id);
  if (!keycloakAccessToken) {
    return NextResponse.json({ message: "Access token required" }, { status: 401 });
  }

  try {
    const isDownload = backendPath.includes("download");
    
    const body = (request.method !== "GET" && request.method !== "HEAD" && request.method !== "DELETE") 
      ? await request.blob() 
      : undefined;

    const backendResponse = await fetch(backendUrl, {
      method: request.method,
      headers: {
        "Accept": isDownload ? "*/*" : "application/json",
        "Authorization": `Bearer ${keycloakAccessToken}`,
        "Content-Type": request.headers.get("content-type") || "application/json",
      },
      body,
      cache: "no-store",
    });

    if (!backendResponse.ok) {
      const backendPayload = await parsePayload(backendResponse);
      return NextResponse.json(
        { message: extractErrorMessage(backendPayload, "Backend backup request failed") },
        { status: backendResponse.status }
      );
    }

    if (isDownload) {
      const responseHeaders = new Headers();
      const contentDisposition = backendResponse.headers.get("content-disposition");
      const contentType = backendResponse.headers.get("content-type");
      const contentLength = backendResponse.headers.get("content-length");

      if (isBlobDownload) {
        if (contentDisposition) responseHeaders.set("X-A8S-Content-Disposition", contentDisposition);
        responseHeaders.set("Content-Type", "application/x-a8s-backup-stream");
      } else {
        if (contentDisposition) responseHeaders.set("Content-Disposition", contentDisposition);
        if (contentType) responseHeaders.set("Content-Type", contentType);
        if (contentLength) responseHeaders.set("Content-Length", contentLength);
      }

      return new NextResponse(backendResponse.body, {
        status: backendResponse.status,
        headers: responseHeaders,
      });
    }

    if (backendResponse.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const backendPayload = await parsePayload(backendResponse);
    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch (error) {
    console.error("Backup proxy failed", error);
    return NextResponse.json({ message: "Could not reach backup service" }, { status: 502 });
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
