import { DatabaseDeploymentSuccessPageContent } from "@/components/projects/DatabaseDeploymentSuccessPageContent";

export default async function DatabaseDeploymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ deploymentId?: string }>;
}) {
  const { deploymentId } = await searchParams;

  return (
    <DatabaseDeploymentSuccessPageContent
      deploymentId={typeof deploymentId === "string" ? deploymentId : null}
    />
  );
}
