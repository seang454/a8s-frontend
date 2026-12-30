import { forwardBackendGet } from "@/lib/backend-get";

/** The deleted projects whose app still runs. */
export function GET() {
  return forwardBackendGet("/api/v1/pipelines/removals", "Could not check the deleted projects right now.");
}
