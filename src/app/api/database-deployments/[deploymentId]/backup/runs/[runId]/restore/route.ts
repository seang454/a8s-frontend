import { proxyBackupJsonRequest } from "../../../proxy-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ deploymentId: string; runId: string }> },
) {
  const { deploymentId, runId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/backup/runs/${encodeURIComponent(runId)}/restore`,
    fallbackMessage: "Could not restore this backup.",
    method: "POST",
    request,
    timeoutMs: 15 * 60 * 1000,
  });
}
