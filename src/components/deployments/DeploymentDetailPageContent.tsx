import type { DeploymentProject, FlattenedDeployment } from "@/data/deployments/deployment-data";
import { buildDeploymentDetailLogLines } from "@/data/deployments/deployment-detail-data";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import { DeploymentBuildLogsCard } from "@/components/deployments/DeploymentBuildLogsCard";
import { DeploymentDetailHeader } from "@/components/deployments/DeploymentDetailHeader";
import { DeploymentSummaryCard } from "@/components/deployments/DeploymentSummaryCard";

function getHealthState(status: ReturnType<typeof getStatusPalette>["label"]) {
  switch (status) {
    case "Ready":
      return { statusLabel: "Live", healthLabel: "Good", tone: "success" as const };
    case "Building":
      return { statusLabel: "Building", healthLabel: "Updating", tone: "warning" as const };
    case "Queued":
      return { statusLabel: "Queued", healthLabel: "Waiting", tone: "warning" as const };
    case "Failed":
      return { statusLabel: "Issue", healthLabel: "Attention", tone: "neutral" as const };
    default:
      return { statusLabel: "Unknown", healthLabel: "Unknown", tone: "neutral" as const };
  }
}

function DeploymentDetailPageContent({
  deployment,
  project,
  rollbackHref,
  repoUrl,
  projectHref,
}: {
  deployment: FlattenedDeployment;
  project?: DeploymentProject;
  rollbackHref: string;
  repoUrl: string;
  projectHref: string;
}) {
  const status = getStatusPalette(deployment.status);
  const health = getHealthState(status.label);
  const previewImage = project?.previewImage || "/feature/deployment-detail.png";
  const buildLogLines = buildDeploymentDetailLogLines(
    deployment,
    health.healthLabel,
  );

  return (
    <section
      style={{
        display: "grid",
        gap: 14,
        width: "100%",
      }}
    >
      <DeploymentDetailHeader
        projectHref={projectHref}
        projectName={deployment.projectName}
        deploymentId={deployment.id}
        repoUrl={repoUrl}
        statusLabel={health.statusLabel}
        healthTone={health.tone}
      />

      <div
        style={{
          display: "grid",
          gap: 16,
        }}
      >
        <DeploymentSummaryCard
          deployment={deployment}
          domain={deployment.domain}
          previewImage={previewImage}
          healthStatusLabel={health.statusLabel}
          healthLabel={health.healthLabel}
          healthTone={health.tone}
          projectHref={projectHref}
          rollbackHref={rollbackHref}
        />

        <DeploymentBuildLogsCard
          duration={deployment.duration}
          statusLabel={status.label}
          buildLogLines={buildLogLines}
        />
      </div>
    </section>
  );
}

export { DeploymentDetailPageContent };
