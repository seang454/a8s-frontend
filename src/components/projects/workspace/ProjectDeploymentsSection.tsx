"use client";

import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  normalizeDatabaseEngineLabel,
} from "@/lib/database-deployment-ui";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import {
  EmptySection,
  StatusPill,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

function DeploymentCard({
  title,
  subtitle,
  meta,
  status,
  detail,
}: {
  title: string;
  subtitle: string;
  meta: string;
  status: { label: string; text: string; border: string; background: string };
  detail: string;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel-soft)",
      }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <strong style={{ color: "var(--dashboard-text)", fontSize: 15 }}>{title}</strong>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
            {subtitle}
          </span>
        </div>
        <StatusPill label={status.label} tone={status} />
      </div>
      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
        {detail}
      </span>
      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
        {meta}
      </span>
    </div>
  );
}

export function ProjectDeploymentsSection({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  if (databaseDeployments.length > 0) {
    const readyCount = databaseDeployments.filter(
      (deployment) => deployment.status.toUpperCase() === "DEPLOYED",
    ).length;
    const latestDeployment = databaseDeployments[0];

    return (
      <div className="grid gap-4">
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          }}
        >
          <WorkspaceStat label="Versions" value={databaseDeployments.length} description="Recorded deployment revisions" />
          <WorkspaceStat label="Ready" value={readyCount} description="Healthy instances right now" />
          <WorkspaceStat label="Engine" value={normalizeDatabaseEngineLabel(latestDeployment.engine)} description={`Namespace ${latestDeployment.namespace}`} />
          <WorkspaceStat label="Current service" value={latestDeployment.connectionServiceName || latestDeployment.serviceName || "Pending"} description={latestDeployment.databaseName} />
        </div>

        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="Deployment history"
            description="All database deployment versions recorded for this project."
          />
          <div className="grid gap-3">
            {databaseDeployments.map((deployment) => (
              <DeploymentCard
                key={deployment.id}
                title={deployment.releaseName}
                subtitle={`${deployment.version} · ${deployment.storageSize} · ${deployment.deploymentMode}`}
                detail={deployment.statusMessage || `Database ${deployment.databaseName} · User ${deployment.username}`}
                meta={`${formatDeploymentTimestamp(deployment.updatedAt)} · ${formatDeploymentAge(deployment.updatedAt)} · ${deployment.id}`}
                status={getDatabaseDeploymentStatusPalette(deployment.status)}
              />
            ))}
          </div>
        </WorkspaceSurface>
      </div>
    );
  }

  if (monolithDetail) {
    const releases = monolithDetail.releases;
    const deployedCount = releases.filter(
      (release) => release.status.trim().toUpperCase() === "DEPLOYED",
    ).length;
    const latestRelease = releases[0] || null;

    return (
      <div className="grid gap-4">
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          }}
        >
          <WorkspaceStat label="Releases" value={releases.length} description="Version history for this app" />
          <WorkspaceStat label="Deployed" value={deployedCount} description="Successful rollouts" />
          <WorkspaceStat label="Framework" value={monolithDetail.project.framework || "Pending"} description={`Branch ${monolithDetail.project.branch || "main"}`} />
          <WorkspaceStat label="Current" value={latestRelease?.versionTag || latestRelease?.versionName || latestRelease?.appName || "Pending"} description={monolithDetail.project.deployUrl || "Deploy URL pending"} />
        </div>

        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="Release history"
            description="Every deployment version and rollout state for this monolith project."
          />
          <div className="grid gap-3">
            {releases.length > 0 ? (
              releases.map((release) => (
                <DeploymentCard
                  key={release.id}
                  title={release.versionTag || release.versionName || release.appName}
                  subtitle={`${release.branch || "No branch"} · ${release.framework || "Framework pending"}${release.buildNumber ? ` · Build #${release.buildNumber}` : ""}`}
                  detail={release.statusMessage || `Port ${release.appPort || "Pending"} · Trigger ${release.triggerType || "manual"}`}
                  meta={`${formatDeploymentTimestamp(release.deployedAt || release.createdAt)} · ${formatDeploymentAge(release.deployedAt || release.createdAt)} · ${release.id}`}
                  status={getLiveMonolithProjectStatusPalette(release.status)}
                />
              ))
            ) : (
              <EmptySection
                title="No release history yet"
                body="The first deployment run will appear here automatically."
              />
            )}
          </div>
        </WorkspaceSurface>
      </div>
    );
  }

  if (microserviceProject) {
    const readiness = microserviceProject.readiness;

    return (
      <div className="grid gap-4">
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          }}
        >
          <WorkspaceStat label="Services" value={microserviceProject.services.length} description="Registered in this project" />
          <WorkspaceStat label="Ready" value={readiness?.readyServices ?? 0} description="Currently healthy services" />
          <WorkspaceStat label="Public URLs" value={microserviceProject.publicUrls.length} description="Externally reachable endpoints" />
          <WorkspaceStat label="Namespace" value={readiness?.namespace || microserviceProject.workspaceNamespace || "Pending"} description={microserviceProject.branch || "Branch pending"} />
        </div>

        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="Service rollout list"
            description="Current deploy status for every service in this microservice project."
          />
          <div className="grid gap-3">
            {microserviceProject.services.map((service) => {
              const serviceReadiness =
                readiness?.services.find((item) => item.name === service.name) || null;
              const ready = Boolean(serviceReadiness?.ready);
              const status = ready
                ? {
                    label: "Ready",
                    text: "#3d9e58",
                    border: "rgba(61, 158, 88, 0.2)",
                    background: "rgba(61, 158, 88, 0.08)",
                  }
                : {
                    label: "Deploying",
                    text: "var(--dashboard-accent)",
                    border:
                      "color-mix(in srgb, var(--dashboard-accent) 24%, transparent)",
                    background: "var(--dashboard-accent-soft)",
                  };

              return (
                <DeploymentCard
                  key={service.id}
                  title={service.name}
                  subtitle={`${service.branch || microserviceProject.branch || "Branch pending"} · ${service.framework || "Framework pending"}`}
                  detail={
                    serviceReadiness
                      ? `${serviceReadiness.availableReplicas}/${serviceReadiness.desiredReplicas} replicas available · Port ${serviceReadiness.appPort || "Pending"}`
                      : "Waiting for cluster readiness details."
                  }
                  meta={`${formatDeploymentTimestamp(microserviceProject.updatedAt)} · ${formatDeploymentAge(microserviceProject.updatedAt)} · ${service.id}`}
                  status={status}
                />
              );
            })}
          </div>
        </WorkspaceSurface>
      </div>
    );
  }

  return (
    <EmptySection
      title="No deployments available"
      body="This project does not have deployment history yet."
    />
  );
}
