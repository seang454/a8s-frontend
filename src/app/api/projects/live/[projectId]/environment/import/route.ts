import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { readEnvFile } from "@/lib/env-file";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function backendPath(projectId: string) {
  return `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}/environment`;
}

export async function POST(
  request: Request,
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

    const incomingFormData = await request.formData();
    const file = incomingFormData.get("file");
    const imported = file instanceof File ? readEnvFile(await file.text()) : [];
    if (imported.length === 0) {
      return NextResponse.json(
        { message: "This file has no settings. Each line should look like NAME=value." },
        { status: 400 },
      );
    }

    const requestBackend = (init?: RequestInit) =>
      fetch(backendPath(projectId), {
        ...init,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

    // Saved settings that are not in the file stay. A name in both takes the file's value.
    let backendResponse = await requestBackend();
    let backendPayload = await parseBackendPayload(backendResponse);
    if (backendResponse.ok) {
      const saved =
        backendPayload && typeof backendPayload === "object" && "envVars" in backendPayload
          ? (backendPayload.envVars as typeof imported)
          : [];
      const envVars = new Map([...saved, ...imported].map((envVar) => [envVar.name, envVar]));
      backendResponse = await requestBackend({
        method: "PUT",
        body: JSON.stringify({ envVars: [...envVars.values()] }),
      });
      backendPayload = await parseBackendPayload(backendResponse);
    }

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not import the project environment file.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "Could not resolve the environment import route right now." },
      { status: 502 },
    );
  }
}
