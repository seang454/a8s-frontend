import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const projectUrl = `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}`;
    const releasesUrl = `${projectUrl}/releases`;

    const [projectResponse, releasesResponse] = await Promise.all([
      fetch(projectUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      }),
      fetch(releasesUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      }),
    ]);

    const [projectPayload, releasesPayload] = await Promise.all([
      parseBackendPayload(projectResponse),
      parseBackendPayload(releasesResponse),
    ]);

    if (!projectResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            projectPayload,
            "Could not load the requested project.",
          ),
        },
        { status: projectResponse.status },
      );
    }

    if (!releasesResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            releasesPayload,
            "Could not load the recent release history for this project.",
          ),
        },
        { status: releasesResponse.status },
      );
    }

    return NextResponse.json(
      {
        project: projectPayload,
        releases: Array.isArray(releasesPayload) ? releasesPayload : [],
      },
      {
        status: 200,
      },
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the project detail route right now.",
      },
      { status: 502 },
    );
  }
}
