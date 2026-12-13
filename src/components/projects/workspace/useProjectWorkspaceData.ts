"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useProject } from "@/hooks/useProject";
import { 
  selectClusterDeployments, 
  selectClusterDeploymentsLoading,
  selectClusterDeploymentsLoaded
} from "@/store/selectors/cluster-deployments-selectors";


import { 
  selectDatabaseDeployments, 
  selectDatabaseDeploymentsLoading, 
  selectDatabaseDeploymentsError,
  selectDatabaseDeploymentsLoaded
} from "@/store/selectors/database-deployments-selectors";


import { loadDatabaseDeployments } from "@/store/slices/database-deployments-slice";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";

import {
  groupDeploymentsByProject,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import {
  readCachedWorkspaceNamespace,
  resolveWorkspaceNamespace,
} from "@/lib/workspace-namespace-client";

import type { ClusterConfigRecord } from "@/types/cluster-deployment";
import type {
  DatabaseDeploymentRecord,
  DatabaseProjectSummary,
} from "@/types/database-deployment";
import type {
  LiveApplicationProjectDetailRecord,
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";

export type ProjectWorkspaceSectionId =
  | "deployments"
  | "logs"
  | "analytics"
  | "codeQuality"
  | "securityReport"
  | "environmentVariables"
  | "domains"
  | "settings";

export type ProjectWorkspaceResolvedData = {
  projectId: string;
  projectName: string;
  kind: "database" | "dbcluster" | "monolith" | "microservices" | null;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  databaseProject: DatabaseProjectSummary | null;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
  clusterProject: ClusterConfigRecord | null;
  clusterDeployments: ClusterConfigRecord[];
  mutate?: () => void;
};

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function buildMonolithDetail(
  applicationDetail: LiveApplicationProjectDetailRecord | null,
) {
  if (!applicationDetail || applicationDetail.kind !== "monolith") {
    return null;
  }

  return {
    project: applicationDetail.project,
    releases: applicationDetail.releases,
  } satisfies LiveMonolithProjectDetailRecord;
}

export function useProjectWorkspaceData(
  projectId: string,
  refreshNonce = 0,
): ProjectWorkspaceResolvedData {
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const routeKind = searchParams.get("kind");
  const prefersClusterProject =
    routeKind === "dbcluster" || routeKind === "cluster";
  const workspaceNamespace = useAppSelector((state) => state.workspace.namespace);
  const [fetchedClusterNamespace, setFetchedClusterNamespace] = useState<string | null>(
    () => readCachedWorkspaceNamespace(),
  );
  const clusterNamespace = workspaceNamespace || fetchedClusterNamespace;
  
  const clusterDeployments = useAppSelector(selectClusterDeployments);
  const clusterLoading = useAppSelector(selectClusterDeploymentsLoading);
  const clusterLoaded = useAppSelector(selectClusterDeploymentsLoaded);

  const databaseDeployments = useAppSelector(selectDatabaseDeployments);
  const databaseLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseError = useAppSelector(selectDatabaseDeploymentsError);
  const databaseLoaded = useAppSelector(selectDatabaseDeploymentsLoaded);

  const groupedDatabaseProjects = useMemo(
    () => groupDeploymentsByProject(databaseDeployments),
    [databaseDeployments],
  );

  const isUuid = projectIdPattern.test(projectId);
  const isApplicationProjectId = isUuid;

  const currentClusterProject = useMemo(
    () => {
      // If it's a UUID, we strictly look for clusterId match
      if (isUuid) {
        return clusterDeployments.find((item) => item.clusterId === projectId) ?? null;
      }

      // Fallback to slug match for backward compatibility or if UUID is not available
      return clusterDeployments.find((item) => toProjectSlug(item.name) === projectId) ?? null;
    },
    [clusterDeployments, projectId, isUuid],
  );

  const currentDatabaseProject = useMemo(
    () => {
      // If it's a UUID, we look for a specific deployment ID
      if (isUuid) {
        const matchingDeployment = databaseDeployments.find(d => d.id === projectId);
        if (matchingDeployment) {
          const slug = toProjectSlug(matchingDeployment.projectName);
          return groupedDatabaseProjects.find(g => g.id === slug) ?? null;
        }
        return null;
      }

      // Otherwise, we match by project slug
      return groupedDatabaseProjects.find((item) => item.id === projectId) ?? null;
    },
    [groupedDatabaseProjects, databaseDeployments, projectId, isUuid],
  );

  const deploymentLookupPending =
    isUuid &&
    !currentClusterProject &&
    !currentDatabaseProject &&
    ((!clusterLoaded && clusterDeployments.length === 0) ||
      (!databaseLoaded && databaseDeployments.length === 0));

  const shouldLoadApplicationDetail =
    isApplicationProjectId &&
    !prefersClusterProject &&
    !currentClusterProject &&
    !currentDatabaseProject &&
    !deploymentLookupPending;

  // Use SWR for project details and global sync
  const { 
    applicationDetail, 
    applicationLoading, 
    applicationError,
    mutate,
  } = useProject(projectId, {
    loadApplicationDetail: shouldLoadApplicationDetail,
  });

  const [
    lastResolvedDatabaseContext,
  ] = useState<{
    projectId: string;
    project: DatabaseProjectSummary | null;
    deployments: DatabaseDeploymentRecord[];
  }>({
    projectId: "",
    project: null,
    deployments: [],
  });

  useEffect(() => {
    void dispatch(loadDatabaseDeployments(false));
  }, [dispatch, refreshNonce]);

  useEffect(() => {
    if (workspaceNamespace) {
      return;
    }

    let cancelled = false;

    void resolveWorkspaceNamespace("")
      .then((namespace) => {
        if (!cancelled) {
          setFetchedClusterNamespace(namespace || null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedClusterNamespace(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceNamespace]);

  useEffect(() => {
    if (!clusterNamespace) {
      return;
    }

    void dispatch(loadClusterDeployments(true, clusterNamespace));
  }, [clusterNamespace, dispatch, refreshNonce]);



  const currentProjectDatabaseDeployments = useMemo(
    () => {
      let targetProjectSlug = projectId;
      if (isUuid) {
        const matchingDeployment = databaseDeployments.find((d) => d.id === projectId);
        if (matchingDeployment) {
          targetProjectSlug = toProjectSlug(matchingDeployment.projectName);
        }
      }
      return databaseDeployments
        .filter((deployment) => toProjectSlug(deployment.projectName) === targetProjectSlug)
        .slice()
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    },
    [databaseDeployments, projectId, isUuid],
  );
  const databaseProject = useMemo(
    () =>
      currentDatabaseProject ??
      (lastResolvedDatabaseContext.projectId === projectId
        ? lastResolvedDatabaseContext.project
        : null),
    [currentDatabaseProject, lastResolvedDatabaseContext, projectId],
  );
  const projectDatabaseDeployments = useMemo(() => {
    if (currentProjectDatabaseDeployments.length > 0) {
      return currentProjectDatabaseDeployments;
    }

    if (lastResolvedDatabaseContext.projectId === projectId) {
      return lastResolvedDatabaseContext.deployments;
    }

    return [];
  }, [
    currentProjectDatabaseDeployments,
    lastResolvedDatabaseContext,
    projectId,
  ]);

  const effectiveApplicationDetail = isApplicationProjectId
    ? (applicationDetail ?? null)
    : null;
  const monolithDetail = buildMonolithDetail(effectiveApplicationDetail);
  const microserviceProject =
    effectiveApplicationDetail?.kind === "microservices"
      ? effectiveApplicationDetail.project
      : null;

  const isLoading = prefersClusterProject
    ? !clusterNamespace || (clusterLoading && !currentClusterProject)
    : isApplicationProjectId
    ? (applicationLoading && !applicationDetail) || (!databaseLoaded && databaseDeployments.length === 0) || (!clusterLoaded && clusterDeployments.length === 0)
    : (!databaseLoaded && databaseDeployments.length === 0) || (!clusterLoaded && clusterDeployments.length === 0) || (databaseLoading && databaseDeployments.length === 0) || (clusterLoading && clusterDeployments.length === 0);

  const error =
    (!prefersClusterProject &&
    isApplicationProjectId &&
    !applicationLoading &&
    !effectiveApplicationDetail &&
    !currentClusterProject &&
    !databaseProject
      ? applicationError
      : null) ||
    (!databaseLoading &&
    !clusterLoading &&
    !currentClusterProject &&
    !databaseProject &&
    !effectiveApplicationDetail &&
    databaseError
      ? databaseError
      : null);

  const projectName =
    currentClusterProject?.name ||
    databaseProject?.projectName ||
    monolithDetail?.project.name ||
    microserviceProject?.name ||
    (isLoading ? "" : "Project");

  const kind = isUuid
    ? currentClusterProject
      ? "dbcluster"
      : databaseProject
        ? "database"
        : monolithDetail
          ? "monolith"
          : microserviceProject
            ? "microservices"
            : null
    : databaseProject
      ? "database"
      : currentClusterProject
        ? "dbcluster"
        : monolithDetail
          ? "monolith"
          : microserviceProject
            ? "microservices"
            : null;

  const notFound =
    !isLoading &&
    !error &&
    !currentClusterProject &&
    !databaseProject &&
    !monolithDetail &&
    !microserviceProject;

  return useMemo(
    () => ({
      projectId,
      projectName,
      kind,
      loading: isLoading,
      error,
      notFound,
      databaseProject,
      databaseDeployments: projectDatabaseDeployments,
      clusterProject: currentClusterProject,
      clusterDeployments,
      monolithDetail,
      microserviceProject,
      mutate,
    }),
    [
      projectId,
      projectName,
      kind,
      isLoading,
      error,
      notFound,
      databaseProject,
      projectDatabaseDeployments,
      currentClusterProject,
      clusterDeployments,
      monolithDetail,
      microserviceProject,
      mutate,
    ],
  );
}
