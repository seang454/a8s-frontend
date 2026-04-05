import type { DeploymentProject, FlattenedDeployment } from "@/data/deployments/deployment-data";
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

export function DeploymentDetailPageContent({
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
  const buildLogLines = [
    `${deployment.createdAt} 07:06:12.014  Starting build for ${deployment.projectName}`,
    `${deployment.createdAt} 07:06:13.222  Cloning ${deployment.repo} on branch ${deployment.branch}`,
    `${deployment.createdAt} 07:06:15.049  Resolved commit ${deployment.commit}`,
    `${deployment.createdAt} 07:06:18.634  Installing dependencies`,
    `${deployment.createdAt} 07:06:24.192  Running next build`,
    `${deployment.createdAt} 07:06:31.445  Compiling application routes`,
    `${deployment.createdAt} 07:06:38.118  Generating static pages`,
    `${deployment.createdAt} 07:06:43.906  Finalizing page optimization`,
    `${deployment.createdAt} 07:06:46.236  Build completed in ${deployment.duration}`,
    `${deployment.createdAt} 07:06:51.912  Deploying outputs to ${deployment.environment}`,
    `${deployment.createdAt} 07:06:57.105  Health check status: ${health.healthLabel}`,
    `${deployment.createdAt} 07:07:03.685  Deployment ${deployment.status === "ready" ? "completed" : "updated"} for ${deployment.domain}`,
  ];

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
