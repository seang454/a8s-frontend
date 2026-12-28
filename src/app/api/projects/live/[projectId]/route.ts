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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;

    if (!projectIdPattern.test(projectId.trim())) {
      return NextResponse.json(
        {
          message: "Project link is invalid.",
        },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const projectUrl = `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}`;
    const projectResponse = await fetch(projectUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const projectPayload = await parseBackendPayload(projectResponse);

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

    const architectureType =
      projectPayload &&
      typeof projectPayload === "object" &&
      "architectureType" in projectPayload &&
      typeof projectPayload.architectureType === "string"
        ? projectPayload.architectureType.trim().toLowerCase()
        : "";

    if (architectureType === "microservice" || architectureType === "microservices") {
      const microserviceDetailUrl = `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}`;
      const microserviceDetailResponse = await fetch(microserviceDetailUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      });
      const microserviceDetailPayload = await parseBackendPayload(microserviceDetailResponse);

      if (!microserviceDetailResponse.ok) {
        return NextResponse.json(
          {
            message: extractBackendErrorMessage(
              microserviceDetailPayload,
              "Could not load the requested microservice project.",
            ),
          },
          { status: microserviceDetailResponse.status },
        );
      }

      return NextResponse.json(
        {
          kind: "microservices",
          project: microserviceDetailPayload,
        },
        {
          status: 200,
        },
      );
    }

    const releasesUrl = `${projectUrl}/releases`;
    const releasesResponse = await fetch(releasesUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const releasesPayload = await parseBackendPayload(releasesResponse);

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
        kind: "monolith",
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
      { status: 503 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;

    if (!projectIdPattern.test(projectId.trim())) {
      return NextResponse.json(
        {
          message: "Project link is invalid.",
        },
        { status: 400 },
      );
    }

    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const projectUrl = `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}`;
    const projectResponse = await fetch(projectUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const projectPayload = await parseBackendPayload(projectResponse);

    if (!projectResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            projectPayload,
            "Could not load the requested project before removing it.",
          ),
        },
        { status: projectResponse.status },
      );
    }

    const architectureType =
      projectPayload &&
      typeof projectPayload === "object" &&
      "architectureType" in projectPayload &&
      typeof projectPayload.architectureType === "string"
        ? projectPayload.architectureType.trim().toLowerCase()
        : "";

    if (architectureType === "microservice" || architectureType === "microservices") {
      const deleteResponse = await fetch(
        `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(projectId)}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${keycloakAccessToken}`,
          },
          cache: "no-store",
        },
      );
      const deletePayload = await parseBackendPayload(deleteResponse);

      if (!deleteResponse.ok) {
        return NextResponse.json(
          {
            message: extractBackendErrorMessage(
              deletePayload,
              "Could not remove the requested microservice project.",
            ),
          },
          { status: deleteResponse.status },
        );
      }

      return new NextResponse(null, { status: 204 });
    }

    if (architectureType === "monolith" || architectureType === "monolithic") {
      const deleteResponse = await fetch(
        `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${keycloakAccessToken}`,
          },
          cache: "no-store",
        },
      );
      const deletePayload = await parseBackendPayload(deleteResponse);

      if (!deleteResponse.ok) {
        return NextResponse.json(
          {
            message: extractBackendErrorMessage(
              deletePayload,
              "Could not remove the requested monolith project.",
            ),
          },
          { status: deleteResponse.status },
        );
      }

      return NextResponse.json(deletePayload ?? {}, { status: deleteResponse.status });
    }

    return NextResponse.json(
      {
        message: "Remove project is not available for this project type right now.",
      },
      { status: 400 },
    );
  } catch {
    return NextResponse.json(
      {
        message: "Could not resolve the project removal route right now.",
      },
      { status: 503 },
    );
  }
}
