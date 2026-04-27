import { proxyDatabaseConsoleRequest } from "../proxy-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ deploymentId: string }> },
) {
  const { deploymentId } = await context.params;

  return proxyDatabaseConsoleRequest({
    request,
    method: "POST",
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/console/query`,
    fallbackMessage:
      "Could not reach the backend database console query endpoint.",
  });
}
