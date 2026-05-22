import { DeploymentListItem } from "@/types/live-deployment";
import { LiveProjectListItemRecord } from "@/types/live-project";
import { getLiveMonolithProjectStatusPalette } from "../live-project-client";
import { formatRepoProviderLabel, normalizeStatusGroup } from "./formatters";
import { DatabaseDeploymentRecord, formatDeploymentTimestamp, getDatabaseDeploymentStatusPalette, normalizeDatabaseEngineLabel, resolveDatabaseEngineLogoSrc } from "../database-deployment-ui";

export function buildDeploymentListItem(
  project: LiveProjectListItemRecord,
): DeploymentListItem {
  const statusGroup = normalizeStatusGroup(project.status);

  if (project.kind === "database") {
    const engineLabel = normalizeDatabaseEngineLabel(
      project.engine || "database",
    );
    return {
      deleteAction: null,
      removeAction: {
        kind: "databaseProject",
        deploymentIds: project.databaseDeploymentIds,
        confirmName: project.name,
        label: "Remove project",
        description: `This will remove ${Math.max(1, project.deploymentCount)} database deployment${
          Math.max(1, project.deploymentCount) === 1 ? "" : "s"
        } for this project.`,
      },
      href: `/project/${project.id}?kind=database`,
      iconLogoSrc: resolveDatabaseEngineLogoSrc(project.engine),
      iconType: "database",
      id: project.id,
      kind: project.kind,
      kindLabel: "Database",
      meta: `${project.deploymentMode || "single-instance"} · Version ${project.version || "-"}`,
      project,
      projectUpdatedAt: project.updatedAt,
      runtimeLabel: `${Math.max(1, project.deploymentCount)} deployment${Math.max(1, project.deploymentCount) === 1 ? "" : "s"}`,
      statusGroup,
      statusPalette: getDatabaseDeploymentStatusPalette(project.status),
      subtitle: `${engineLabel} · ${project.databaseName || "Database"}`,
      timestamp: formatDeploymentTimestamp(project.updatedAt),
      title: project.name,
    };
  }

  if (project.kind === "dbcluster") {
    const engineLabel = normalizeDatabaseEngineLabel(
      project.engine || "database",
    );
    return {
      deleteAction: null,
      removeAction: {
        kind: "dbcluster",
        projectId: project.id,
        namespace: project.namespace,
        confirmName: project.name,
        label: "Remove project",
        description:
          "This will permanently remove the database cluster from your workspace.",
      },
      href: `/project/${project.id}?kind=dbcluster`,
      iconLogoSrc: resolveDatabaseEngineLogoSrc(project.engine),
      iconType: "cluster",
      id: project.id,
      kind: project.kind,
      kindLabel: "DB Cluster",
      meta: `Namespace ${project.namespace || "-"} · Target ${project.targetClusterName || "-"}`,
      project,
      projectUpdatedAt: project.updatedAt,
      runtimeLabel: project.clusterReleaseName || "Cluster release",
      statusGroup,
      statusPalette: getDatabaseDeploymentStatusPalette(project.status),
      subtitle: `${engineLabel} · ${project.name}`,
      timestamp: formatDeploymentTimestamp(project.updatedAt),
      title: project.name,
    };
  }

  if (project.kind === "microservices") {
    return {
      deleteAction: null,
      removeAction: {
        kind: "applicationProject",
        projectId: project.id,
        confirmName: project.name,
        label: "Remove project",
        description:
          "This will remove the microservice deployment workspace from your projects list.",
      },
      href: `/project/${project.id}`,
      iconLogoSrc: null,
      iconType: "microservices",
      id: project.id,
      kind: project.kind,
      kindLabel: "Microservices",
      meta: `${project.branch ? `Branch ${project.branch}` : "Branch main"} · ${project.framework || "Workspace"}`,
      project,
      projectUpdatedAt: project.updatedAt,
      runtimeLabel: project.deployUrl || "Deployment URL pending",
      statusGroup,
      statusPalette: getLiveMonolithProjectStatusPalette(project.status),
      subtitle:
        project.repoFullName || project.repoUrl || "Workspace repositories",
      timestamp: formatDeploymentTimestamp(project.updatedAt),
      title: project.name,
    };
  }

  return {
    deleteAction: null,
    removeAction: {
      kind: "applicationProject",
      projectId: project.id,
      confirmName: project.name,
      label: "Remove project",
      description:
        "This will remove the monolith deployment from your workspace.",
    },
    href: `/project/${project.id}`,
    iconLogoSrc: null,
    iconType: "monolith",
    id: project.id,
    kind: project.kind,
    kindLabel: "Monolith",
    meta: [
      project.branch ? `Branch ${project.branch}` : "Branch main",
      project.appPort ? `Port ${project.appPort}` : null,
      project.framework || null,
    ]
      .filter(Boolean)
      .join(" · "),
    project,
    projectUpdatedAt: project.updatedAt,
    runtimeLabel: project.deployUrl || "Deployment URL pending",
    statusGroup,
    statusPalette: getLiveMonolithProjectStatusPalette(project.status),
    subtitle:
      project.repoFullName ||
      project.repoUrl ||
      `${formatRepoProviderLabel(project.repoProvider)} repository`,
    timestamp: formatDeploymentTimestamp(project.updatedAt),
    title: project.name,
  };
}

export function buildDatabaseHistoryItem(
  deployment: DatabaseDeploymentRecord,
  project: LiveProjectListItemRecord | null,
): DeploymentListItem {
  const statusPalette = getDatabaseDeploymentStatusPalette(deployment.status);
  return {
    deleteAction: {
      kind: "databaseDeployment",
      deploymentId: deployment.id,
      confirmName: deployment.projectName,
      label: "Delete deployment",
      description:
        "This will permanently remove only this database deployment record and its runtime resources.",
    },
    removeAction: project
      ? {
          kind: "databaseProject",
          deploymentIds: project.databaseDeploymentIds,
          confirmName: project.name,
          label: "Remove project",
          description: `This will remove ${Math.max(1, project.deploymentCount)} database deployment${
            Math.max(1, project.deploymentCount) === 1 ? "" : "s"
          } for this project.`,
        }
      : null,
    href: project ? `/project/${project.id}` : "/project",
    iconLogoSrc: resolveDatabaseEngineLogoSrc(deployment.engine),
    iconType: "database",
    id: `database:${deployment.id}`,
    kind: "database",
    kindLabel: "Database",
    meta: `Deployment · ${deployment.deploymentMode} · Version ${deployment.version || "-"}`,
    project:
      project ??
      ({
        id: deployment.id,
        kind: "database",
        name: deployment.projectName,
        status: deployment.status,
        createdAt: deployment.createdAt,
        updatedAt: deployment.updatedAt,
        engine: deployment.engine,
        deploymentMode: deployment.deploymentMode,
        version: deployment.version,
        projectName: deployment.projectName,
        databaseName: deployment.databaseName,
        namespace: deployment.namespace,
        deploymentCount: 1,
        databaseDeploymentIds: [deployment.id],
        architectureType: "database",
        repoUrl: null,
        repoFullName: null,
        repoProvider: null,
        branch: null,
        framework: null,
        appPort: null,
        deployUrl: null,
        currentReleaseId: null,
        autoDeployEnabled: false,
        autoDeployTrigger: "BRANCH",
        releaseTagPattern: null,
        deletable: true,
      } satisfies LiveProjectListItemRecord),
    projectUpdatedAt: deployment.updatedAt,
    runtimeLabel:
      deployment.serviceHost && deployment.servicePort
        ? `${deployment.serviceHost}:${deployment.servicePort}`
        : deployment.serviceName || "Service not ready yet",
    statusGroup: normalizeStatusGroup(deployment.status),
    statusPalette,
    subtitle: `${normalizeDatabaseEngineLabel(deployment.engine)} · ${deployment.databaseName}`,
    timestamp: formatDeploymentTimestamp(deployment.createdAt),
    title: deployment.projectName,
  };
}

export function buildMonolithReleaseHistoryItem(
  project: LiveProjectListItemRecord,
  release: {
    id: string;
    versionTag: string | null;
    versionName: string | null;
    branch: string | null;
    framework: string | null;
    url: string | null;
    status: string;
    createdAt: string;
    deployedAt: string | null;
  },
): DeploymentListItem {
  const normalizedReleaseId = release.id.trim();
  const deleteAction = normalizedReleaseId
    ? {
        kind: "monolithRelease" as const,
        projectId: project.id,
        releaseId: normalizedReleaseId,
        confirmName:
          release.versionTag ||
          release.versionName ||
          `${project.name}-${normalizedReleaseId.slice(0, 8)}`,
        label: "Delete deployment",
        description:
          "This will remove this deployment entry from the monolith release history.",
      }
    : null;

  return {
    deleteAction,
    removeAction: {
      kind: "applicationProject",
      projectId: project.id,
      confirmName: project.name,
      label: "Remove project",
      description:
        "This will remove the monolith deployment from your workspace, not just this history row.",
    },
    href: `/project/${project.id}`,
    iconLogoSrc: null,
    iconType: "monolith",
    id: `monolith:${release.id}`,
    kind: "monolith",
    kindLabel: "Monolith",
    meta: `Release · ${release.versionTag || release.versionName || "untagged"}${release.branch ? ` · ${release.branch}` : ""}${release.framework ? ` · ${release.framework}` : ""}`,
    project,
    projectUpdatedAt: release.deployedAt || release.createdAt,
    runtimeLabel: release.url || project.deployUrl || "Deployment URL pending",
    statusGroup: normalizeStatusGroup(release.status),
    statusPalette: getLiveMonolithProjectStatusPalette(release.status),
    subtitle:
      project.repoFullName ||
      project.repoUrl ||
      `${formatRepoProviderLabel(project.repoProvider)} repository`,
    timestamp: formatDeploymentTimestamp(
      release.deployedAt || release.createdAt,
    ),
    title: project.name,
  };
}

export function buildMicroserviceSnapshotHistoryItem(
  project: LiveProjectListItemRecord,
  snapshot: {
    snapshotId: string;
    createdAt: string;
    deployUrl: string | null;
    serviceVersions: Array<{ serviceName: string; imageTag: string | null }>;
  },
): DeploymentListItem {
  const normalizedSnapshotId = snapshot.snapshotId.trim();
  const topServices = snapshot.serviceVersions
    .slice(0, 2)
    .map((service) =>
      service.imageTag
        ? `${service.serviceName}:${service.imageTag}`
        : service.serviceName,
    )
    .join(" · ");

  return {
    deleteAction: normalizedSnapshotId
      ? {
          kind: "microserviceHistory",
          projectId: project.id,
          snapshotId: normalizedSnapshotId,
          confirmName: normalizedSnapshotId,
          label: "Delete deployment",
          description:
            "This will remove this deployment entry from the microservice deployment history.",
        }
      : null,
    removeAction: {
      kind: "applicationProject",
      projectId: project.id,
      confirmName: project.name,
      label: "Remove project",
      description:
        "This will remove the microservice deployment workspace from your projects list, not just this history row.",
    },
    href: `/project/${project.id}`,
    iconLogoSrc: null,
    iconType: "microservices",
    id: `microservices:${project.id}:${normalizedSnapshotId || "unknown"}`,
    kind: "microservices",
    kindLabel: "Microservices",
    meta: `Snapshot · ${snapshot.serviceVersions.length} services${topServices ? ` · ${topServices}` : ""}`,
    project,
    projectUpdatedAt: snapshot.createdAt,
    runtimeLabel:
      snapshot.deployUrl ||
      `${snapshot.serviceVersions.length} services deployed`,
    statusGroup: "ready",
    statusPalette: getLiveMonolithProjectStatusPalette("DEPLOYED"),
    subtitle:
      project.repoFullName || project.repoUrl || "Workspace repositories",
    timestamp: formatDeploymentTimestamp(snapshot.createdAt),
    title: project.name,
  };
}
