"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
import { DatabaseBackupCard } from "@/components/projects/DatabaseBackupCard";
import { DatabaseMetricsCard } from "@/components/projects/DatabaseMetricsCard";
import { DatabaseOperationsPanel } from "@/components/projects/DatabaseOperationsPanel";
import {
  EmptySection,
  WorkspaceErrorState,
  WorkspaceNotFoundState,
  WorkspacePageHeader,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { useProjectWorkspaceData } from "@/components/projects/workspace/useProjectWorkspaceData";

export type DatabaseProjectSectionId =
  | "backups"
  | "operations"
  | "metrics";

const sectionLabels: Record<DatabaseProjectSectionId, string> = {
  backups: "Backups",
  operations: "Operations",
  metrics: "Metrics",
};

export function DatabaseProjectSectionPageContent({
  projectId,
  section,
}: {
  projectId: string;
  section: DatabaseProjectSectionId;
}) {
  const [refreshNonce, setRefreshNonce] = useState(0);
  const {
    projectName,
    kind,
    loading,
    error,
    notFound,
    databaseProject,
  } = useProjectWorkspaceData(projectId, refreshNonce);
  const latestDeployment = databaseProject?.latestDeployment ?? null;
  const latestDeploymentId = latestDeployment?.id ?? null;

  const sectionLabel = sectionLabels[section];
  const isDatabaseProject = kind === "database" || Boolean(databaseProject);

  const handleRefresh = useCallback(
    async (_options?: { refreshCredentials?: boolean }) => {
      setRefreshNonce((current) => current + 1);
    },
    [],
  );

  useEffect(() => {
    const currentStatus = (latestDeployment?.status || "").trim().toUpperCase();
    if (
      ![
        "INSTALLING",
        "UPDATING",
        "UPGRADING",
        "RESTARTING",
        "RESTORING",
      ].includes(currentStatus)
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setRefreshNonce((current) => current + 1);
    }, 4000);

    return () => window.clearInterval(interval);
  }, [latestDeployment?.status]);

  if (loading) {
    return (
      <DashboardMascotLoadingScreen
        title={sectionLabel.toLowerCase()}
        description={`Preparing the ${sectionLabel.toLowerCase()} workspace.`}
      />
    );
  }

  let sectionContent = null;
  switch (section) {
    case "backups":
      sectionContent = (
        <DatabaseBackupCard
          deploymentId={latestDeploymentId}
          refreshNonce={refreshNonce}
        />
      );
      break;
    case "operations":
      sectionContent = (
        <DatabaseOperationsPanel
          deployment={latestDeployment}
          refreshNonce={refreshNonce}
          onRefresh={handleRefresh}
        />
      );
      break;
    case "metrics":
      sectionContent = (
        <DatabaseMetricsCard
          deploymentId={latestDeploymentId}
          refreshNonce={refreshNonce}
        />
      );
      break;
  }

  return (
    <div className="grid gap-5" style={{ marginTop: 20 }}>
      <WorkspacePageHeader
        projectId={projectId}
        projectName={projectName}
        sectionLabel={sectionLabel}
      />

      {!loading && error ? <WorkspaceErrorState message={error} /> : null}

      {!loading && !error && notFound ? <WorkspaceNotFoundState /> : null}

      {!loading && !error && !notFound && !isDatabaseProject ? (
        <EmptySection
          title="Single database page only"
          body="This route is only available for single database projects."
        />
      ) : null}

      {!loading && !error && !notFound && isDatabaseProject ? (
        <div
          className="grid gap-4"
          style={{
            width: "min(100%, 1080px)",
            margin: "0 auto",
          }}
        >
          {sectionContent}
        </div>
      ) : null}
    </div>
  );
}
