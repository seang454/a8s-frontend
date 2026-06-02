import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { request as httpsRequest } from "node:https";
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

function parseRawPayload(body: string, contentType: string | null) {
  if ((contentType || "").includes("application/json")) {
    try {
      return JSON.parse(body);
    } catch {
      return null;
    }
  }

  return body;
}

function isMeaningfulProxyMessage(value: string | null | undefined) {
  if (!value || value.trim().length < 4) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return ![
    "ok",
    "out",
    "stdout",
    "stderr",
    "null",
    "none",
    "done",
    "fail",
    "error",
  ].includes(normalized);
}

export function extractErrorMessage(
  payload: unknown,
  fallbackMessage: string,
): string {
  if (
    payload &&
    typeof payload === "object" &&
    "details" in payload &&
    typeof payload.details === "string" &&
    isMeaningfulProxyMessage(payload.details)
  ) {
    return payload.details.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    isMeaningfulProxyMessage(payload.message)
  ) {
    return payload.message.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    isMeaningfulProxyMessage(payload.error)
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && isMeaningfulProxyMessage(payload)) {
    return payload.trim();
  }

  return fallbackMessage;
}

type ProxyJsonOptions = {
  backendPath: string;
  fallbackMessage: string;
  method: "GET" | "PATCH" | "POST" | "DELETE";
  request: Request;
  timeoutMs?: number;
};

type RawBackendResponse = {
  status: number;
  headers: IncomingHttpHeaders;
  bodyText: string;
};

async function performLongRunningJsonRequest({
  url,
  method,
  headers: requestHeaders,
  body,
  timeoutMs,
}: {
  url: string;
  method: "GET" | "PATCH" | "POST" | "DELETE";
  headers: Record<string, string>;
  body?: string;
  timeoutMs: number;
}): Promise<RawBackendResponse> {
  const targetUrl = new URL(url);
  const requestImpl = targetUrl.protocol === "https:" ? httpsRequest : httpRequest;

  return new Promise((resolve, reject) => {
    const nodeRequest = requestImpl(
      targetUrl,
      {
        method,
        headers: requestHeaders,
      },
      (nodeResponse) => {
        const chunks: Buffer[] = [];

        nodeResponse.on("data", (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });

        nodeResponse.on("end", () => {
          resolve({
            status: nodeResponse.statusCode || 502,
            headers: nodeResponse.headers,
            bodyText: Buffer.concat(chunks).toString("utf8"),
          });
        });

        nodeResponse.on("error", reject);
      },
    );

    nodeRequest.setTimeout(timeoutMs, () => {
      nodeRequest.destroy(
        new Error(`Database backup proxy timed out after ${Math.round(timeoutMs / 1000)} seconds.`),
      );
    });

    nodeRequest.on("error", reject);

    if (body != null) {
      nodeRequest.write(body);
    }

    nodeRequest.end();
  });
}

export async function proxyBackupJsonRequest({
  backendPath,
  fallbackMessage,
  method,
  request,
  timeoutMs,
}: ProxyJsonOptions) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const requestUrl = request ? new URL(request.url) : null;
    const backendUrl = `${getBackendApiBaseUrl()}${backendPath}${
      requestUrl?.search || ""
    }`;
    const requestBody =
      method === "PATCH" || method === "POST"
        ? await request.text()
        : undefined;

    const backendHeaders = backendAuthorizationHeaders(sessionResult.data, {
      Accept: "application/json",
      ...(requestBody != null
        ? {
            "Content-Type":
              request.headers.get("content-type") || "application/json",
          }
        : {}),
    });

    if (timeoutMs && timeoutMs > 0) {
      const backendResponse = await performLongRunningJsonRequest({
        url: backendUrl,
        method,
        headers: backendHeaders,
        body: requestBody,
        timeoutMs,
      });
      const contentTypeHeader = Array.isArray(backendResponse.headers["content-type"])
        ? backendResponse.headers["content-type"][0]
        : backendResponse.headers["content-type"] || null;
      const backendPayload = parseRawPayload(
        backendResponse.bodyText,
        contentTypeHeader,
      );

      if (backendResponse.status < 200 || backendResponse.status >= 300) {
        return NextResponse.json(
          {
            message: extractErrorMessage(backendPayload, fallbackMessage),
          },
          {
            status: backendResponse.status,
          },
        );
      }

      if (backendResponse.status === 204) {
        return new Response(null, {
          status: 204,
        });
      }

      return NextResponse.json(backendPayload, {
        status: backendResponse.status,
      });
    }

    const backendResponse = await fetch(backendUrl, {
      method,
      headers: backendHeaders,
      body: requestBody,
      cache: "no-store",
    });
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(backendPayload, fallbackMessage),
        },
        {
          status: backendResponse.status,
        },
      );
    }

    if (backendResponse.status === 204) {
      return new Response(null, {
        status: 204,
      });
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : fallbackMessage;

    console.error("Database backup proxy failed", error);

    return NextResponse.json(
      {
        message,
      },
      {
        status: 502,
      },
    );
  }
}

export async function proxyBackupDownloadRequest(
  backendPath: string,
  fallbackMessage: string,
  request: Request,
) {
  const sessionResult = await requireBackendApiSession(
    request,
    { requireTrustedMutation: false },
  );
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}${backendPath}`, {
      method: "GET",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "*/*",
      }),
      cache: "no-store",
    });

    if (!backendResponse.ok) {
      const backendPayload = await parsePayload(backendResponse);
      return NextResponse.json(
        {
          message: extractErrorMessage(backendPayload, fallbackMessage),
        },
        {
          status: backendResponse.status,
        },
      );
    }

    const responseHeaders = new Headers();
    const contentType = backendResponse.headers.get("content-type");
    const contentDisposition = backendResponse.headers.get("content-disposition");
    const contentLength = backendResponse.headers.get("content-length");

    if (contentType) {
      responseHeaders.set("content-type", contentType);
    }
    if (contentDisposition) {
      responseHeaders.set("content-disposition", contentDisposition);
    }
    if (contentLength) {
      responseHeaders.set("content-length", contentLength);
    }

    return new Response(backendResponse.body, {
      status: backendResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : fallbackMessage;

    console.error("Database backup download proxy failed", error);

    return NextResponse.json(
      {
        message,
      },
      {
        status: 502,
      },
    );
  }
}
