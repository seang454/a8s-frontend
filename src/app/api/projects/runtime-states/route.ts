import { forwardBackendGet } from "@/lib/backend-get";

/** The state of all deployed single-app projects, by project id. */
export function GET() {
  return forwardBackendGet("/api/v1/projects/runtime-states", "Could not check the apps right now.");
}
