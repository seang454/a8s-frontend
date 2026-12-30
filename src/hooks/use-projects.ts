import useSWR, { mutate } from "swr";
import { fetchLiveProjects } from "@/lib/live-project-client";
import { fetchClusterDeployments } from "@/lib/cluster-deployment-client";
import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import { groupDeploymentsByProject } from "@/lib/database-deployment-ui";
import { resolveWorkspaceNamespace } from "@/lib/workspace-namespace-client";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type { LiveProjectListItemRecord } from "@/types/live-project";

type UseProjectsOptions = {
  namespace?: string | null;
  ensureWorkspaceNamespace?: boolean;
};

type ProjectsFetcherKey = [
  string,
  string | null,
  boolean,
];

const PROJECTS_LIVE_KEY = "/api/projects/live";
export const PROJECTS_UNREACHABLE = "A8S cannot reach the project service right now. This page tries again by itself.";

function isProjectsFetcherKey(key?: unknown): key is ProjectsFetcherKey {
  return Array.isArray(key) && key[0] === PROJECTS_LIVE_KEY;
}

function safeTimestamp(value: string | null | undefined) {
  return value && value.trim().length > 0 ? value : new Date().toISOString();
}

function mapClusterToProject(
  cluster: ClusterConfigRecord,
): LiveProjectListItemRecord {
  const createdAt = safeTimestamp(cluster.createdAt || cluster.updatedAt);
  const updatedAt = safeTimestamp(cluster.updatedAt || cluster.createdAt);

  return {
    kind: "dbcluster",
    id: cluster.clusterId,
    name: cluster.name || cluster.releaseName || cluster.clusterId,
    status: cluster.status || "PENDING",
    createdAt,
    updatedAt,
    engine: cluster.engine || null,
    deploymentMode: "cluster",
    version: cluster.version || null,
    projectName: cluster.name || null,
    databaseName: cluster.releaseName || null,
    namespace: cluster.namespace || null,
    deploymentCount: 1,
    databaseDeploymentIds: [cluster.clusterId],
    architectureType: "database-cluster",
    repoUrl: null,
    repoFullName: null,
    repoProvider: null,
    branch: null,
    framework: null,
    appPort: null,
    deployUrl: cluster.publicHostnames?.[0] || null,
    currentReleaseId: cluster.releaseName || null,
    autoDeployEnabled: false,
    autoDeployTrigger: "BRANCH",
    releaseTagPattern: null,
    deletable: true,
    clusterReleaseName: cluster.releaseName || null,
    targetClusterName: cluster.targetClusterName || null,
  };
}

/** Single databases have a service of their own, so the list of the apps does not contain them. */
function mapDatabasesToProjects(databases: DatabaseDeploymentRecord[]): LiveProjectListItemRecord[] {
  return groupDeploymentsByProject(databases).map(({ latestDeployment: database, ...project }) => ({
    kind: "database",
    id: project.id,
    name: project.projectName,
    status: database.status,
    statusMessage: database.statusMessage,
    createdAt: safeTimestamp(database.createdAt),
    updatedAt: safeTimestamp(database.updatedAt || database.createdAt),
    engine: database.engine,
    deploymentMode: database.deploymentMode,
    version: database.version,
    projectName: project.projectName,
    databaseName: database.databaseName,
    namespace: database.namespace,
    deploymentCount: project.deploymentCount,
    databaseDeploymentIds: databases
      .filter((other) => other.projectName.trim().toLowerCase() === project.projectName.trim().toLowerCase())
      .map((other) => other.id),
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
    // the logs are found by it
    clusterReleaseName: database.releaseName,
    targetClusterName: database.targetClusterName ?? null,
    protectFromDelete: database.protectFromDelete,
    maintenanceMode: database.maintenanceMode,
  }));
}

/**
 * Fetcher for SWR that uses our existing client library
 */
const projectsFetcher = async ([, requestedNamespace, ensureWorkspaceNamespace]: ProjectsFetcherKey) => {
  const namespace =
    requestedNamespace ||
    (ensureWorkspaceNamespace ? await resolveWorkspaceNamespace("default") : null);
  const [projectsResult, clustersResult, databasesResult] = await Promise.all([
    fetchLiveProjects(),
    namespace
      ? fetchClusterDeployments(namespace)
      : Promise.resolve({ ok: false as const, data: [] }),
    // without them the apps are still worth showing
    fetchDatabaseDeployments().catch(() => ({ ok: false as const, data: null })),
  ]);

  if (!projectsResult.ok || !projectsResult.data) {
    // "Internal Server Error" helps nobody; the list is asked for again by itself
    throw new Error(
      (projectsResult.status ?? 0) >= 500 || !projectsResult.message ? PROJECTS_UNREACHABLE : projectsResult.message,
    );
  }

  const clusterProjects = clustersResult.ok
    ? (clustersResult.data || []).map(mapClusterToProject)
    : [];
  const clusterProjectIds = new Set(
    clusterProjects.map((project) => project.id),
  );
  const combinedProjects = [
    ...projectsResult.data.filter(
      (project) =>
        project.kind !== "database" &&
        (project.kind !== "dbcluster" || !clusterProjectIds.has(project.id)),
    ),
    ...clusterProjects,
    ...(databasesResult.ok && Array.isArray(databasesResult.data) ? mapDatabasesToProjects(databasesResult.data) : []),
  ].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  
  return combinedProjects;
};


export function useProjects(options: UseProjectsOptions = {}) {
  const namespace = options.namespace?.trim() || null;
  const ensureWorkspaceNamespace = options.ensureWorkspaceNamespace !== false;
  const { data, error, isLoading, isValidating, mutate: swrMutate } = useSWR<LiveProjectListItemRecord[]>(
    [PROJECTS_LIVE_KEY, namespace, ensureWorkspaceNamespace] satisfies ProjectsFetcherKey,
    projectsFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 5000,
      keepPreviousData: true,
      errorRetryInterval: 5000,
      refreshWhenHidden: false,
      refreshInterval: (latestData) => {
        const hasTransitional =
          Array.isArray(latestData) &&
          latestData.some((p) => {
            const st = String(p.status || "").toUpperCase();
            return (
              st.includes("DEPLOY") ||
              st.includes("BUILD") ||
              st.includes("PROVISION") ||
              st.includes("PENDING") ||
              st.includes("QUEUED")
            );
          });
        return hasTransitional ? 5000 : 25000;
      },
    }
  );



  return {
    projects: data || [],
    isLoading: isLoading && !data, // Only true if we have no data (cached or fresh)
    isRefreshing: isValidating,    // True when fetching in the background
    error: error?.message || null,
    mutate: swrMutate,
  };
}

/**
 * Preloads the projects data into the SWR cache.
 * Call this when a user is likely to navigate to the dashboard soon.
 */
export function preloadProjects() {
  const key: ProjectsFetcherKey = [PROJECTS_LIVE_KEY, null, true];
  mutate(key, projectsFetcher(key));
}

export function revalidateProjectsCache() {
  void mutate((key) => isProjectsFetcherKey(key));
}

export function removeProjectFromCachedProjects(projectId: string) {
  if (!projectId) {
    return;
  }

  void mutate<LiveProjectListItemRecord[]>(
    (key) => isProjectsFetcherKey(key),
    (current) => Array.isArray(current)
      ? current.filter((project) => project.id !== projectId)
      : current,
    {
      populateCache: true,
      revalidate: true,
    },
  );
}
