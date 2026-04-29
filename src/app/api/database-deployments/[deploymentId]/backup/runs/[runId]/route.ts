import { proxyBackupJsonRequest } from "../../proxy-utils";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ deploymentId: string; runId: string }> },
) {
  const { deploymentId, runId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/backup/runs/${encodeURIComponent(runId)}`,
    fallbackMessage: "Could not remove this backup.",
    method: "DELETE",
    request,
  });
}
