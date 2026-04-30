import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import {
  buildRepositoryUrl,
  deploymentRows,
  getDeploymentById,
  getProjectById,
} from "@/data/deployments/deployment-data";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const DeploymentDetailPageContent = dynamic(
  () =>
    import("@/components/deployments/DeploymentDetailPageContent").then(
      (mod) => mod.DeploymentDetailPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="deployment details"
        description="Preparing the deployment detail workspace."
      />
    ),
  },
);

export function generateStaticParams() {
  return deploymentRows.map((row) => ({
    deploymentId: row.id,
  }));
}

export default async function DeploymentDetailPage({
  params,
}: {
  params: Promise<{ deploymentId: string }>;
}) {
  const { deploymentId } = await params;
  const deployment = getDeploymentById(deploymentId);

  if (!deployment) {
    notFound();
  }

  const project = getProjectById(deployment.projectId);
  const relatedDeployments = deploymentRows.filter((row) => row.projectId === deployment.projectId);
  const rollbackTarget =
    relatedDeployments.find(
      (row) => row.id !== deployment.id && row.environment === deployment.environment,
    ) ?? relatedDeployments.find((row) => row.id !== deployment.id);
  const repoUrl = buildRepositoryUrl(deployment.repoProvider, deployment.repo);
  const projectHref = `/project/${deployment.projectId}`;

  return (
    <DeploymentDetailPageContent
      deployment={deployment}
      project={project}
      rollbackHref={rollbackTarget ? `/deployments/${rollbackTarget.id}` : projectHref}
      repoUrl={repoUrl}
      projectHref={projectHref}
    />
  );
}
