import { proxyClusterConsoleRequest } from "../proxy-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ namespace: string; clusterId: string }> },
) {
  const { namespace, clusterId } = await context.params;

  return proxyClusterConsoleRequest({
    request,
    method: "POST",
    backendPath: `/api/v1/cluster/namespaces/${encodeURIComponent(namespace)}/clusters/${encodeURIComponent(clusterId)}/console/query`,
    fallbackMessage:
      "Could not reach the backend cluster console query endpoint.",
  });
}
