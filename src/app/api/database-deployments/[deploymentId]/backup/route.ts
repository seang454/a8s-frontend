import { proxyBackupJsonRequest } from "./proxy-utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ deploymentId: string }> },
) {
  const { deploymentId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/backup`,
    fallbackMessage: "Could not load backup settings.",
    method: "GET",
    request,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ deploymentId: string }> },
) {
  const { deploymentId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/backup`,
    fallbackMessage: "Could not update backup settings.",
    method: "PATCH",
    request,
  });
}
