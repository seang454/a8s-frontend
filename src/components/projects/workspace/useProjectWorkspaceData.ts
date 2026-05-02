"use client";

import { useEffect, useMemo, useState } from "react";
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
  refreshNonce = 0,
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

      setDatabaseLoading(true);
      setDatabaseError(null);

      const result = await fetchDatabaseDeployments();
      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setDatabaseDeployments([]);
        setDatabaseError(
          result.message || "Could not load database deployments.",
        );
        setDatabaseLoading(false);
        return;
      }

      setDatabaseDeployments(result.data);
      setDatabaseError(null);
      setDatabaseLoading(false);
    }

    const handle = window.setTimeout(() => {
      void loadDatabaseProjectState();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [refreshNonce]);

  useEffect(() => {
    if (!isApplicationProjectId) {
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

      setApplicationLoading(true);
      setApplicationError(null);

      const result = await fetchLiveApplicationProjectDetail(projectId);
      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setApplicationDetail(null);
        setApplicationError(result.message || "Could not load the project.");
        setApplicationLoading(false);
        return;
      }

      setApplicationDetail(result.data);
      setApplicationError(null);
      setApplicationLoading(false);
    }

    const handle = window.setTimeout(() => {
      void loadApplicationProjectState();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [isApplicationProjectId, projectId, refreshNonce]);

  const databaseProject = useMemo(() => {
    return (
      groupDeploymentsByProject(databaseDeployments).find(
        (item) => item.id === projectId,
      ) || null
    );
  }, [databaseDeployments, projectId]);

  const projectDatabaseDeployments = useMemo(() => {
    return databaseDeployments
      .filter((deployment) => toProjectSlug(deployment.projectName) === projectId)
      .slice()
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }, [databaseDeployments, projectId]);

  const monolithDetail = buildMonolithDetail(applicationDetail);
  const microserviceProject =
    applicationDetail?.kind === "microservices" ? applicationDetail.project : null;

  const loading = isApplicationProjectId
    ? applicationLoading || databaseLoading
    : databaseLoading;

  const error =
    (isApplicationProjectId &&
    !applicationLoading &&
    !applicationDetail &&
    !databaseProject
      ? applicationError
      : null) ||
    (!databaseLoading &&
    !databaseProject &&
    !applicationDetail &&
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

  return {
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
  };
}
