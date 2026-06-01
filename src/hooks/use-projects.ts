import useSWR, { mutate } from "swr";
import { fetchLiveProjects } from "@/lib/live-project-client";
import { fetchClusterDeployments } from "@/lib/cluster-deployment-client";
import { resolveWorkspaceNamespace } from "@/lib/workspace-namespace-client";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";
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

/**
 * Fetcher for SWR that uses our existing client library
 */
const projectsFetcher = async ([, requestedNamespace, ensureWorkspaceNamespace]: ProjectsFetcherKey) => {
  const namespace =
    requestedNamespace ||
    (ensureWorkspaceNamespace ? await resolveWorkspaceNamespace("default") : null);
  const [projectsResult, clustersResult] = await Promise.all([
    fetchLiveProjects(),
    namespace
      ? fetchClusterDeployments(namespace)
      : Promise.resolve({ ok: false as const, data: [] }),
  ]);

  if (!projectsResult.ok || !projectsResult.data) {
    throw new Error(projectsResult.message || "Failed to fetch projects");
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
        project.kind !== "dbcluster" || !clusterProjectIds.has(project.id),
    ),
    ...clusterProjects,
  ].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  
  return combinedProjects;
};


export function useProjects(options: UseProjectsOptions = {}) {
  const namespace = options.namespace?.trim() || null;
  const ensureWorkspaceNamespace = options.ensureWorkspaceNamespace !== false;
  const { data, error, isLoading, isValidating, mutate: swrMutate } = useSWR<LiveProjectListItemRecord[]>(
    ["/api/projects/live", namespace, ensureWorkspaceNamespace] satisfies ProjectsFetcherKey,
    projectsFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 5000,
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
  const key: ProjectsFetcherKey = ["/api/projects/live", null, true];
  mutate(key, projectsFetcher(key));
}

export function removeProjectFromCachedProjects(projectId: string) {
  if (!projectId) {
    return;
  }

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(PROJECTS_CACHE_KEY);
      const parsed = cached ? JSON.parse(cached) as LiveProjectListItemRecord[] : [];
      if (Array.isArray(parsed)) {
        localStorage.setItem(
          PROJECTS_CACHE_KEY,
          JSON.stringify(parsed.filter((project) => project.id !== projectId)),
        );
      }
    } catch {
      localStorage.removeItem(PROJECTS_CACHE_KEY);
    }
  }

  void mutate<LiveProjectListItemRecord[]>(
    "/api/projects/live",
    (current) => Array.isArray(current)
      ? current.filter((project) => project.id !== projectId)
      : current,
    {
      populateCache: true,
      revalidate: true,
    },
  );
}
