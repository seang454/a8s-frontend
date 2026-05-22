import { proxyClusterConsoleRequest } from "../proxy-utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const { namespace, clusterId } = await context.params;

  return proxyClusterConsoleRequest({
    request,
    method: "GET",
    backendPath: `/api/v1/cluster/namespaces/${encodeURIComponent(namespace)}/clusters/${encodeURIComponent(clusterId)}/console/credentials`,
    fallbackMessage:
      "Could not reach the backend cluster console credentials endpoint.",
  });
}
