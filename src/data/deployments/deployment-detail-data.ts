import type { FlattenedDeployment } from "@/data/deployments/deployment-data";

function buildDeploymentDetailLogLines(
  deployment: FlattenedDeployment,
  healthLabel: string,
) {
  return [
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
    `${deployment.createdAt} 07:06:57.105  Health check status: ${healthLabel}`,
    `${deployment.createdAt} 07:07:03.685  Deployment ${deployment.status === "ready" ? "completed" : "updated"} for ${deployment.domain}`,
  ];
}

export { buildDeploymentDetailLogLines };
