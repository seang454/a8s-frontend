import type { DeploymentProject, FlattenedDeployment } from "@/data/deployments/deployment-data";
import { buildDeploymentDetailLogLines } from "@/data/deployments/deployment-detail-data";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import { DeploymentBuildLogsCard } from "@/components/deployments/DeploymentBuildLogsCard";
import { DeploymentDetailHeader } from "@/components/deployments/DeploymentDetailHeader";
import { DeploymentSummaryCard } from "@/components/deployments/DeploymentSummaryCard";
import { useTheme } from "@/hooks/useTheme";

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
  const { theme } = useTheme();
  const isLightTheme = theme === "light";
  const status = getStatusPalette(deployment.status);
  const health = getHealthState(status.label);
  const previewImage =
    project?.previewImage ||
    (isLightTheme
      ? "/feature/deployment-detail-dark.png"
      : "/feature/deployment-detail-light.png");
  const buildLogLines = buildDeploymentDetailLogLines(
    deployment,
    health.healthLabel,
  );

  return (
    <section className="grid gap-3.5 w-full" style={{ marginTop: 20 }}>
      <DeploymentDetailHeader
        projectHref={projectHref}
        projectName={deployment.projectName}
        deploymentId={deployment.id}
        repoUrl={repoUrl}
        statusLabel={health.statusLabel}
        healthTone={health.tone}
      />

      <div className="grid gap-4"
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
