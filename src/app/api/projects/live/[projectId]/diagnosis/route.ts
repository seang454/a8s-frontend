import { NextResponse } from "next/server";
import { forwardBackendGet, PROJECT_ID_PATTERN } from "@/lib/backend-get";

/** What went wrong with a deployment of a single-app project, and what helps. Without an id it is the newest one. */
export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return NextResponse.json({ message: "Project link is invalid." }, { status: 400 });
  }
  const deployment = new URL(request.url).searchParams.get("deployment") ?? "";
  const query = PROJECT_ID_PATTERN.test(deployment) ? `?deployment=${deployment}` : "";
  return forwardBackendGet(`/api/v1/projects/${projectId}/diagnosis${query}`, "Could not find out what went wrong right now.");
}
