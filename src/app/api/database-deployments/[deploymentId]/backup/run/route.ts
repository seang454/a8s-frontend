import { proxyBackupJsonRequest } from "../proxy-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ deploymentId: string }> },
) {
  const { deploymentId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/backup/run`,
    fallbackMessage: "Could not start the backup.",
    method: "POST",
    request,
  });
}
