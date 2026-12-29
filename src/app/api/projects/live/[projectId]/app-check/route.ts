import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { isCheckableAppUrl, readAppAnswer, readAppFailure, type AppCheck } from "@/lib/app-check";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { parseBackendPayload, resolveBackendUserSession } from "@/lib/live-project-route";

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function checkApp(url: string): Promise<AppCheck> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    const body = response.status === 404 ? (await response.text()).slice(0, 200) : "";
    if (response.status !== 404) await response.body?.cancel();
    return readAppAnswer(response.status, body);
  } catch (error) {
    return readAppFailure(error);
  }
}

/** Whether the deployed app of a project answers. The address comes from the project, never from the request. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  if (!projectIdPattern.test(projectId.trim())) {
    return NextResponse.json({ message: "Project link is invalid." }, { status: 400 });
  }

  try {
    const session = await resolveBackendUserSession(await headers());
    if (!session.ok) {
      return session.response;
    }
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/${encodeURIComponent(projectId)}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${session.data.keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );
    const project = (await parseBackendPayload(response)) as { deployUrl?: string | null } | null;
    if (!response.ok) {
      return NextResponse.json({ message: "Could not load the requested project." }, { status: response.status });
    }
    const url = project?.deployUrl;
    return NextResponse.json(isCheckableAppUrl(url) ? await checkApp(url) : { state: "waiting" });
  } catch {
    return NextResponse.json({ message: "Could not check the app right now." }, { status: 503 });
  }
}
