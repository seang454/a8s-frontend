import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { projectId } = await params;
  if (!projectIdPattern.test(projectId.trim())) {
    return NextResponse.json({ message: "Project link is invalid." }, { status: 400 });
  }

  try {
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);
    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}/settings`,
      {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
          "Content-Type": request.headers.get("content-type") || "application/json",
        },
        body: await request.text(),
        cache: "no-store",
      },
    );
    const backendPayload = await parseBackendPayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not update project settings.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.trim()
        : "Could not reach the backend project settings endpoint.";

    console.error("Project settings proxy failed", error);

    return NextResponse.json({ message }, { status: 502 });
  }
}
