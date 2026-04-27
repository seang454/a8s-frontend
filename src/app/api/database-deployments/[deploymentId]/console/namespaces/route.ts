import { proxyDatabaseConsoleRequest } from "../proxy-utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ deploymentId: string }> },
) {
  const { deploymentId } = await context.params;

  return proxyDatabaseConsoleRequest({
    request,
    method: "GET",
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/console/namespaces`,
    fallbackMessage:
      "Could not reach the backend database console namespaces endpoint.",
  });
}
