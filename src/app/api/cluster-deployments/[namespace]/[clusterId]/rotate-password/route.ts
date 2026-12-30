import { proxyBackupJsonRequest } from "@/app/api/database-deployments/[deploymentId]/backup/proxy-utils";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

export async function POST(
  request: Request,
  context: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { namespace, clusterId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/cluster/namespaces/${encodeURIComponent(namespace)}/clusters/${encodeURIComponent(clusterId)}/rotate-password`,
    fallbackMessage: "Could not rotate the cluster password.",
    method: "POST",
    request,
    timeoutMs: 60000,
  });
}
