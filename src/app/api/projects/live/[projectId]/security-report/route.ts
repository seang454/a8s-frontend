import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const GET_VIEWS = new Set([
  "overview",
  "posture",
  "findings",
  "finding",
  "dependencies",
  "scans",
  "risk-acceptances",
]);

function buildBackendGetPath(
  projectId: string,
  view: string,
  searchParams: URLSearchParams,
): string {
  const base = `/api/v1/projects/${encodeURIComponent(projectId)}/security-report`;
  const forwarded = new URLSearchParams();
  searchParams.forEach((value, key) => {
    if (key !== "view" && key !== "findingId") {
      forwarded.set(key, value);
    }
  });
  const qs = forwarded.toString();
  const suffix = qs ? `?${qs}` : "";

  if (view === "finding") {
    const findingId = searchParams.get("findingId") || "";
    return `${base}/findings/${encodeURIComponent(findingId)}${suffix}`;
  }
  return `${base}/${view}${suffix}`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    if (!projectIdPattern.test(projectId.trim())) {
      return NextResponse.json(
        { message: "Project identifier is invalid." },
        { status: 400 },
      );
    }

    const url = new URL(request.url);
    const view = (url.searchParams.get("view") || "overview").trim().toLowerCase();
    if (!GET_VIEWS.has(view)) {
      return NextResponse.json(
        { message: "Unsupported security report view." },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendPath = buildBackendGetPath(projectId, view, url.searchParams);
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}${backendPath}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    const payload = await parseBackendPayload(backendResponse);
    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            payload,
            `Security Report service returned HTTP ${backendResponse.status}.`,
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(payload ?? {}, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Failed to load security report data.",
      },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    if (!projectIdPattern.test(projectId.trim())) {
      return NextResponse.json(
        { message: "Project identifier is invalid." },
        { status: 400 },
      );
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.action !== "string") {
      return NextResponse.json(
        { message: "Action is required." },
        { status: 400 },
      );
    }

    const action = body.action.trim().toLowerCase();
    const projectBase = `/api/v1/projects/${encodeURIComponent(projectId)}/security-report`;
    let endpoint = "";

    if (action === "request-addon") {
      endpoint = `${projectBase}/request-addon`;
    } else {
      const findingId = Number(body.findingId);
      if (!Number.isFinite(findingId) || findingId <= 0) {
        return NextResponse.json(
          { message: "Valid findingId is required." },
          { status: 400 },
        );
      }
      const base = `${projectBase}/findings/${findingId}`;
      if (action === "triage") endpoint = `${base}/triage`;
      else if (action === "risk-accept") endpoint = `${base}/risk-accept`;
      else if (action === "note") endpoint = `${base}/notes`;
      else {
        return NextResponse.json(
          { message: "Unsupported security report mutation action." },
          { status: 400 },
        );
      }
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const forwardBody =
      action === "triage"
        ? {
            productName: body.productName ?? "",
            fallbackProjectName: body.fallbackProjectName ?? "",
            action: body.triageAction ?? "",
            comment: body.comment ?? "",
          }
        : body;

    const backendResponse = await fetch(`${getBackendApiBaseUrl()}${endpoint}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
      },
      body: JSON.stringify(forwardBody),
      cache: "no-store",
    });

    const payload = await parseBackendPayload(backendResponse);
    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            payload,
            `Security Report update failed (HTTP ${backendResponse.status}).`,
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(payload ?? {}, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Failed to update security finding.",
      },
      { status: 500 },
    );
  }
}
