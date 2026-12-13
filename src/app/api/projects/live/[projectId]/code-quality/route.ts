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

const GET_ACTIONS = new Set([
  "components",
  "info",
  "overview",
  "issues",
  "source",
  "rules",
  "changelog",
  "hotspots",
  "hotspot-detail",
  "code",
  "measures",
  "activity",
]);

function buildBackendGetPath(
  projectId: string,
  action: string,
  searchParams: URLSearchParams,
): string {
  const base = `/api/v1/projects/${encodeURIComponent(projectId)}/code-quality`;
  const forwarded = new URLSearchParams();
  searchParams.forEach((value, key) => {
    if (key !== "action" && key !== "issueKey" && key !== "hotspotKey") {
      forwarded.set(key, value);
    }
  });
  const qs = forwarded.toString();
  const suffix = qs ? `?${qs}` : "";

  if (action === "changelog") {
    const issueKey = searchParams.get("issueKey") || "";
    return `${base}/issues/${encodeURIComponent(issueKey)}/changelog`;
  }
  if (action === "hotspot-detail") {
    const hotspotKey = searchParams.get("hotspotKey") || "";
    return `${base}/hotspots/${encodeURIComponent(hotspotKey)}`;
  }
  return `${base}/${action}${suffix}`;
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
    const action = (url.searchParams.get("action") || "components").trim().toLowerCase();
    if (!GET_ACTIONS.has(action)) {
      return NextResponse.json(
        { message: "Unsupported code quality action." },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendPath = buildBackendGetPath(projectId, action, url.searchParams);
    const backendResponse = await fetch(`${getBackendApiBaseUrl()}${backendPath}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    const backendPayload = await parseBackendPayload(backendResponse);
    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          available: false,
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not load code quality data for this project.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      {
        available: false,
        message: "Code Quality service is temporarily unavailable.",
      },
      { status: 502 },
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

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action || "").trim().toLowerCase();
    const base = `/api/v1/projects/${encodeURIComponent(projectId)}/code-quality`;

    let backendPath = "";
    let forwardBody: Record<string, unknown> = {};

    if (action === "transition") {
      const issueKey = String(body.issueKey || "");
      backendPath = `${base}/issues/${encodeURIComponent(issueKey)}/transition`;
      forwardBody = { transition: String(body.transition || "") };
    } else if (action === "comment") {
      const issueKey = String(body.issueKey || "");
      backendPath = `${base}/issues/${encodeURIComponent(issueKey)}/comment`;
      forwardBody = { text: String(body.text || "") };
    } else if (action === "bulk-change") {
      backendPath = `${base}/issues/bulk-change`;
      forwardBody = {
        issueKeys: Array.isArray(body.issueKeys) ? body.issueKeys : [],
        transition: body.transition ? String(body.transition) : "",
        addTags: Array.isArray(body.addTags) ? body.addTags : [],
      };
    } else if (action === "hotspot-status") {
      const hotspotKey = String(body.hotspotKey || "");
      backendPath = `${base}/hotspots/${encodeURIComponent(hotspotKey)}/status`;
      forwardBody = {
        status: String(body.status || "TO_REVIEW"),
        resolution: body.resolution ? String(body.resolution) : "",
        comment: body.comment ? String(body.comment) : "",
      };
    } else {
      return NextResponse.json(
        { message: "Unsupported code quality mutation." },
        { status: 400 },
      );
    }

    const backendResponse = await fetch(`${getBackendApiBaseUrl()}${backendPath}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
      },
      body: JSON.stringify(forwardBody),
      cache: "no-store",
    });

    const backendPayload = await parseBackendPayload(backendResponse);
    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not update code quality item.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Code Quality service is temporarily unavailable." },
      { status: 502 },
    );
  }
}
