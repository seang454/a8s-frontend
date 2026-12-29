import { NextResponse } from "next/server";
import { forwardBackendGet, PROJECT_ID_PATTERN } from "@/lib/backend-get";

/** Whether the app of a single-app project really runs in its cluster. */
export async function GET(_request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return NextResponse.json({ message: "Project link is invalid." }, { status: 400 });
  }
  return forwardBackendGet(`/api/v1/projects/${projectId}/runtime-pods`, "Could not check the app right now.");
}
