import { DatabaseConsolePageContent } from "@/components/projects/DatabaseConsolePageContent";
import { requireSession } from "@/lib/auth-session";

export default async function ClusterDatabaseConsolePage({
  params,
}: {
  params: Promise<{ namespace: string; clusterId: string }>;
}) {
  const { namespace, clusterId } = await params;

  await requireSession(
    `/cluster-deployments/${namespace}/${clusterId}/console`,
  );

  return (
    <DatabaseConsolePageContent
      clusterId={clusterId}
      clusterNamespace={namespace}
    />
  );
}
