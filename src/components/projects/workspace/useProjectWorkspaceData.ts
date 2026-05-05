"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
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

import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import {
  groupDeploymentsByProject,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import { fetchClusterDeployments } from "@/lib/cluster-deployment-client";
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
  
  const clusterDeployments = useAppSelector(selectClusterDeployments);
  const clusterLoading = useAppSelector(selectClusterDeploymentsLoading);
  const clusterLoaded = useAppSelector(selectClusterDeploymentsLoaded);

  const databaseDeployments = useAppSelector(selectDatabaseDeployments);
  const databaseLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseError = useAppSelector(selectDatabaseDeploymentsError);
  const databaseLoaded = useAppSelector(selectDatabaseDeploymentsLoaded);

  const [applicationDetail, setApplicationDetail] =
    useState<LiveApplicationProjectDetailRecord | null>(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);
  const [
    lastResolvedDatabaseContext,
    setLastResolvedDatabaseContext,
  ] = useState<{
    projectId: string;
    project: DatabaseProjectSummary | null;
    deployments: DatabaseDeploymentRecord[];
  }>({
    projectId: "",
    project: null,
    deployments: [],
  });

  const databaseDeploymentsRef = useRef<DatabaseDeploymentRecord[]>([]);
  const applicationDetailRef =
    useRef<LiveApplicationProjectDetailRecord | null>(null);
  const isApplicationProjectId = projectIdPattern.test(projectId);

  useEffect(() => {
    databaseDeploymentsRef.current = databaseDeployments;
  }, [databaseDeployments]);

  useEffect(() => {
    applicationDetailRef.current = applicationDetail;
  }, [applicationDetail]);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments(false));
    void dispatch(loadClusterDeployments(false));
  }, [dispatch, refreshNonce]);

  useEffect(() => {
    if (!isApplicationProjectId) {
      setApplicationDetail(null);
      setApplicationError(null);
      setApplicationLoading(false);
      return;
    }

    let cancelled = false;

    async function loadApplicationProjectState() {
      if (cancelled) return;
      
      const currentApplicationDetail = applicationDetailRef.current;
      if (!currentApplicationDetail) {
        setApplicationLoading(true);
      }
      setApplicationError(null);

      const result = await fetchLiveApplicationProjectDetail(projectId);
      if (cancelled) return;

      if (!result.ok || !result.data) {
        if (!currentApplicationDetail) {
          setApplicationDetail(null);
          setApplicationError(result.message || "Could not load the project.");
        }
        setApplicationLoading(false);
        return;
      }

      setApplicationDetail(result.data);
      setApplicationError(null);
      setApplicationLoading(false);
    }

    void loadApplicationProjectState();
    
    const pollingTimer = window.setInterval(() => {
      void loadApplicationProjectState();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(pollingTimer);
    };
  }, [projectId, isApplicationProjectId, refreshNonce]);

  // General poll for database and cluster deployments to keep status in sync
  useEffect(() => {
    const pollInterval = window.setInterval(() => {
      // Only poll if we are not already loading
      if (!databaseLoading && !clusterLoading) {
        void dispatch(loadDatabaseDeployments(true));
        void dispatch(loadClusterDeployments(true));
      }
    }, 5000);

    return () => window.clearInterval(pollInterval);
  }, [dispatch, databaseLoading, clusterLoading]);


  const groupedDatabaseProjects = useMemo(
    () => groupDeploymentsByProject(databaseDeployments),
    [databaseDeployments],
  );
  
  const isUuid = projectIdPattern.test(projectId);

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
  const currentProjectDatabaseDeployments = useMemo(
    () =>
      databaseDeployments
        .filter((deployment) => toProjectSlug(deployment.projectName) === projectId)
        .slice()
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    [databaseDeployments, projectId],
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
    ? applicationDetail
    : null;
  const monolithDetail = buildMonolithDetail(effectiveApplicationDetail);
  const microserviceProject =
    effectiveApplicationDetail?.kind === "microservices"
      ? effectiveApplicationDetail.project
      : null;

  const loading = isApplicationProjectId
    ? (applicationLoading && !applicationDetail) || (!databaseLoaded && databaseDeployments.length === 0) || (!clusterLoaded && clusterDeployments.length === 0)
    : (!databaseLoaded && databaseDeployments.length === 0) || (!clusterLoaded && clusterDeployments.length === 0) || (databaseLoading && databaseDeployments.length === 0) || (clusterLoading && clusterDeployments.length === 0);

  const error =
    (isApplicationProjectId &&
    !applicationLoading &&
    !effectiveApplicationDetail &&
    !databaseProject
      ? applicationError
      : null) ||
    (!databaseLoading &&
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
    "Project";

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
    !loading &&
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
      loading,
      error,
      notFound,
      databaseProject,
      databaseDeployments: projectDatabaseDeployments,
      clusterProject: currentClusterProject,
      clusterDeployments,
      monolithDetail,
      microserviceProject,
    }),
    [
      projectId,
      projectName,
      kind,
      loading,
      error,
      notFound,
      databaseProject,
      projectDatabaseDeployments,
      currentClusterProject,
      clusterDeployments,
      monolithDetail,
      microserviceProject,
    ],
  );
}
