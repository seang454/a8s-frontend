import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parsePositiveInteger(value: string | null) {
  if (!value) {
    return null;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

function normalizeOptionalText(value: string | null) {
  const trimmedValue = value?.trim();
  return trimmedValue && trimmedValue.length > 0 ? trimmedValue : null;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const build = parsePositiveInteger(requestUrl.searchParams.get("build"));
  const queueItem = parsePositiveInteger(requestUrl.searchParams.get("queueItem"));
  const job = normalizeOptionalText(requestUrl.searchParams.get("job"));
  const projectId = normalizeOptionalText(requestUrl.searchParams.get("projectId"));
  const pipelineId = normalizeOptionalText(requestUrl.searchParams.get("pipelineId"));

  if (!build && !queueItem) {
    return new Response("The build or queueItem query parameter must be a positive integer.", {
      status: 400,
    });
  }

  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  );
  if (!keycloakTokenResult.accessToken) {
    return new Response("Unauthorized", { status: 401 });
  }

  const streamUrl = new URL("/api/v1/jenkins/logs/stream", getBackendApiBaseUrl());
  if (build) {
    streamUrl.searchParams.set("build", String(build));
  } else if (queueItem) {
    streamUrl.searchParams.set("queueItem", String(queueItem));
  }
  if (job) {
    streamUrl.searchParams.set("job", job);
  }
  if (projectId) {
    streamUrl.searchParams.set("projectId", projectId);
  }
  if (pipelineId) {
    streamUrl.searchParams.set("pipelineId", pipelineId);
  }

  let upstream: Response;
  try {
    upstream = await fetch(streamUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "text/event-stream",
        Authorization: `Bearer ${keycloakTokenResult.accessToken}`,
        "Cache-Control": "no-cache",
      },
      cache: "no-store",
    });
  } catch {
    return new Response("Could not reach the backend Jenkins log stream endpoint.", {
      status: 502,
    });
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "");
    return new Response(text || "Failed to start Jenkins log stream.", {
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
}
