import { NextResponse } from "next/server";
import { forwardBackendGet, PROJECT_ID_PATTERN } from "@/lib/backend-get";

/** What went wrong with the newest deployment of a single-app project, and what helps. */
export async function GET(_request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return NextResponse.json({ message: "Project link is invalid." }, { status: 400 });
  }
  return forwardBackendGet(`/api/v1/projects/${projectId}/diagnosis`, "Could not find out what went wrong right now.");
}
