"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import {
  groupDeploymentsByProject,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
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
  kind: "database" | "monolith" | "microservices" | null;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  databaseProject: DatabaseProjectSummary | null;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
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
): ProjectWorkspaceResolvedData {
  const [databaseDeployments, setDatabaseDeployments] = useState<
    DatabaseDeploymentRecord[]
  >([]);
  const [databaseLoading, setDatabaseLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);
  const [applicationDetail, setApplicationDetail] =
    useState<LiveApplicationProjectDetailRecord | null>(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);

  const isApplicationProjectId = projectIdPattern.test(projectId);

  useEffect(() => {
    let cancelled = false;

    async function loadDatabaseProjectState() {
      // Defer state updates to avoid synchronous setState warning
      await Promise.resolve();
      if (cancelled) return;

      // Only show loading screen on initial fetch to avoid flickering/unmounting
      if (databaseDeployments.length === 0) {
        setDatabaseLoading(true);
      }
      setDatabaseError(null);

      const result = await fetchDatabaseDeployments();
      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        if (databaseDeployments.length === 0) {
          setDatabaseDeployments([]);
          setDatabaseError(
            result.message || "Could not load database deployments.",
          );
        }
        setDatabaseLoading(false);
        return;
      }

      const newData = result.data;
      if (JSON.stringify(databaseDeployments) !== JSON.stringify(newData)) {
        setDatabaseDeployments(newData);
      }
      setDatabaseError(null);
      setDatabaseLoading(false);
    }

    const timeoutId = window.setTimeout(() => {
      void loadDatabaseProjectState();
    }, 0);
    // Initial load
    void loadDatabaseProjectState();

    // Dynamic polling based on status
    let pollingTimer: number | null = null;
    const scheduleNext = () => {
      if (cancelled) return;
      
      // Determine interval: 3s if active transition, 15s if stable
      const project = groupDeploymentsByProject(databaseDeployments).find(item => item.id === projectId);
      const status = (project?.latestDeployment?.status || "").toUpperCase();
      const isActive = ["INSTALLING", "UPDATING", "UPGRADING", "RESTARTING", "RESTORING"].includes(status);
      const interval = isActive ? 3000 : 15000;

      pollingTimer = window.setTimeout(async () => {
        await loadDatabaseProjectState();
        scheduleNext();
      }, interval);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (pollingTimer) window.clearTimeout(pollingTimer);
    };
  }, [databaseDeployments, projectId]);

  useEffect(() => {
    if (!isApplicationProjectId) {
      return;
      const handle = window.setTimeout(() => {
        setApplicationDetail(null);
        setApplicationError(null);
        setApplicationLoading(false);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    let cancelled = false;

    async function loadApplicationProjectState() {
      // Defer state updates to avoid synchronous setState warning
      await Promise.resolve();
      if (cancelled) return;

      if (!applicationDetail) {
        setApplicationLoading(true);
      }
      setApplicationError(null);

      const result = await fetchLiveApplicationProjectDetail(projectId);
      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        if (!applicationDetail) {
          setApplicationDetail(null);
          setApplicationError(result.message || "Could not load the project.");
        }
        setApplicationLoading(false);
        return;
      }

      const newData = result.data;
      if (JSON.stringify(applicationDetail) !== JSON.stringify(newData)) {
        setApplicationDetail(newData);
      }
      setApplicationError(null);
      setApplicationLoading(false);
    }

    const timeoutId = window.setTimeout(() => {
      void loadApplicationProjectState();
    }, 0);
    // Initial load
    void loadApplicationProjectState();

    // Dynamic polling based on status
    let pollingTimer: number | null = null;
    const scheduleNext = () => {
      if (cancelled) return;
      
      const status = (applicationDetail?.project?.status || "").toUpperCase();
      const isActive = ["INSTALLING", "UPDATING", "UPGRADING", "RESTARTING", "RESTORING"].includes(status);
      const interval = isActive ? 4000 : 15000;

      pollingTimer = window.setTimeout(async () => {
        await loadApplicationProjectState();
        scheduleNext();
      }, interval);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (pollingTimer) window.clearTimeout(pollingTimer);
    };
  }, [projectId, isApplicationProjectId, applicationDetail]);

  const groupedDatabaseProjects = useMemo(
    () => groupDeploymentsByProject(databaseDeployments),
    [databaseDeployments],
  );
  const currentDatabaseProject = useMemo(
    () =>
      groupedDatabaseProjects.find((item) => item.id === projectId) ?? null,
    [groupedDatabaseProjects, projectId],
  );
  const currentProjectDatabaseDeployments = useMemo(
    () =>
      databaseDeployments
        .filter((deployment) => toProjectSlug(deployment.projectName) === projectId)
        .slice()
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    [databaseDeployments, projectId],
  );
  const [lastResolvedDatabaseProject, setLastResolvedDatabaseProject] =
    useState<DatabaseProjectSummary | null>(null);
  const [lastResolvedProjectDeployments, setLastResolvedProjectDeployments] =
    useState<DatabaseDeploymentRecord[]>([]);

  useEffect(() => {
    if (!currentDatabaseProject) {
      return;
    }

    setLastResolvedDatabaseProject((previous) => {
      if (JSON.stringify(previous) === JSON.stringify(currentDatabaseProject)) {
        return previous;
      }
      return currentDatabaseProject;
    });
  }, [currentDatabaseProject]);

  useEffect(() => {
    if (currentProjectDatabaseDeployments.length === 0) {
      return;
    }

    setLastResolvedProjectDeployments((previous) => {
      if (
        JSON.stringify(previous) ===
        JSON.stringify(currentProjectDatabaseDeployments)
      ) {
        return previous;
      }
      return currentProjectDatabaseDeployments;
    });
  }, [currentProjectDatabaseDeployments]);

  const databaseProject =
    currentDatabaseProject ?? lastResolvedDatabaseProject;
  const projectDatabaseDeployments =
    currentProjectDatabaseDeployments.length > 0
      ? currentProjectDatabaseDeployments
      : lastResolvedProjectDeployments;

  const effectiveApplicationDetail = isApplicationProjectId
    ? applicationDetail
    : null;
  const monolithDetail = buildMonolithDetail(effectiveApplicationDetail);
  const microserviceProject =
    effectiveApplicationDetail?.kind === "microservices"
      ? effectiveApplicationDetail.project
      : null;

  const loading = isApplicationProjectId
    ? applicationLoading || databaseLoading
    : databaseLoading;

  const error =
    (isApplicationProjectId &&
    !applicationLoading &&
    !effectiveApplicationDetail &&
    !databaseProject
      ? applicationError
      : null) ||
    (!databaseLoading &&
    !databaseProject &&
    !effectiveApplicationDetail &&
    databaseError
      ? databaseError
      : null);

  const projectName =
    databaseProject?.projectName ||
    monolithDetail?.project.name ||
    microserviceProject?.name ||
    "Project";

  const kind = databaseProject
    ? "database"
    : monolithDetail
      ? "monolith"
      : microserviceProject
        ? "microservices"
        : null;

  const notFound =
    !loading &&
    !error &&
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
      monolithDetail,
      microserviceProject,
    ],
  );
}
