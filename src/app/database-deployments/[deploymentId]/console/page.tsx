import { DatabaseConsolePageContent } from "@/components/projects/DatabaseConsolePageContent";
import { requireSession } from "@/lib/auth-session";

export default async function DatabaseConsolePage({
  params,
}: {
  params: Promise<{ deploymentId: string }>;
}) {
  const { deploymentId } = await params;

  await requireSession(`/database-deployments/${deploymentId}/console`);

  return <DatabaseConsolePageContent deploymentId={deploymentId} />;
}
