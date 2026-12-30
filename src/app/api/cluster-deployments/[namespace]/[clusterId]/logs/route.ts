import { proxyBackupJsonRequest } from "@/app/api/database-deployments/[deploymentId]/backup/proxy-utils";

export async function GET(request: Request, context: { params: Promise<{ namespace: string; clusterId: string }> }) {
  const { namespace, clusterId } = await context.params;
  return proxyBackupJsonRequest({
    backendPath: `/api/v1/cluster/namespaces/${encodeURIComponent(namespace)}/clusters/${encodeURIComponent(clusterId)}/logs`,
    fallbackMessage: "Could not load the database logs.",
    method: "GET",
    request,
    timeoutMs: 30000,
  });
}
