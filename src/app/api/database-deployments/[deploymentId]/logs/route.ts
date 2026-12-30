import { proxyBackupJsonRequest } from "@/app/api/database-deployments/[deploymentId]/backup/proxy-utils";

export async function GET(request: Request, context: { params: Promise<{ deploymentId: string }> }) {
  const { deploymentId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/databases/${encodeURIComponent(deploymentId)}/logs`,
    fallbackMessage: "Could not load the database logs.",
    method: "GET",
    request,
    timeoutMs: 30000,
  });
}
