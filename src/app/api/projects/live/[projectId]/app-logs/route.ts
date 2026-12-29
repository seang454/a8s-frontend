import { NextResponse } from "next/server";
import { forwardBackendGet, PROJECT_ID_PATTERN } from "@/lib/backend-get";

/** What the app of a single-app project writes itself. */
export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const podName = new URL(request.url).searchParams.get("podName") ?? "";
  if (!PROJECT_ID_PATTERN.test(projectId) || !/^[a-z0-9][a-z0-9.-]{0,252}$/.test(podName)) {
    return NextResponse.json({ message: "Project link is invalid." }, { status: 400 });
  }
  return forwardBackendGet(
    `/api/v1/projects/${projectId}/runtime-logs?podName=${encodeURIComponent(podName)}&tailLines=500`,
    "Could not load the log of the app right now.",
  );
}
