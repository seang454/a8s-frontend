import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export async function POST(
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

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}/redeploy`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
        },
        body: "{}",
        cache: "no-store",
      },
    );
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not redeploy this microservice project.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    const nowIso = new Date().toISOString();
    const rawProject =
      backendPayload && typeof backendPayload === "object"
        ? (backendPayload as Record<string, unknown>)
        : {};
    const normalizedProjectPayload = {
      ...rawProject,
      id: rawProject.id ?? rawProject.projectId ?? projectId,
      name: rawProject.name ?? rawProject.projectName ?? "microservice-workspace",
      architectureType: rawProject.architectureType ?? "MICROSERVICES",
      status: rawProject.status ?? "QUEUED",
      createdAt: rawProject.createdAt ?? nowIso,
      updatedAt: rawProject.updatedAt ?? nowIso,
    };

    return NextResponse.json(
      {
        kind: "microservices",
        project: normalizedProjectPayload,
      },
      { status: backendResponse.status },
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the redeploy route right now.",
      },
      { status: 502 },
    );
  }
}
