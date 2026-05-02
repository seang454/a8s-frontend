import { proxyBackupJsonRequest } from "@/app/api/database-deployments/[deploymentId]/backup/proxy-utils";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

export async function POST(
  request: Request,
  context: { params: Promise<{ deploymentId: string }> },
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { deploymentId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/database-deployments/${encodeURIComponent(deploymentId)}/upgrade-version`,
    fallbackMessage: "Could not start the database version upgrade.",
    method: "POST",
    request,
  });
}
