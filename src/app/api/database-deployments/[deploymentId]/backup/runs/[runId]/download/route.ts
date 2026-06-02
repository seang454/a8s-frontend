import { proxyBackupDownloadRequest } from "../../../proxy-utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ deploymentId: string; runId: string }> },
) {
  const { deploymentId, runId } = await context.params;
  return proxyBackupDownloadRequest(
    `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/backup/runs/${encodeURIComponent(runId)}/download`,
    "Could not download this backup.",
    request,
  );
}
