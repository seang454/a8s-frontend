"use client";

import { useCallback, useState } from "react";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { ClusterOperationsPanel } from "@/components/projects/ClusterOperationsPanel";
import { DatabaseBackupCard } from "@/components/projects/DatabaseBackupCard";
import { DatabaseMetricsCard } from "@/components/projects/DatabaseMetricsCard";
import { DatabaseOperationsPanel } from "@/components/projects/DatabaseOperationsPanel";
import { ProjectMonitoringCard } from "@/components/projects/ProjectMonitoringCard";
import {
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { TopNavBar } from "@/components/dashboard/TopNavBar";
import { useProjectWorkspaceData } from "@/components/projects/workspace/useProjectWorkspaceData";
import { triggerDatabaseDeploymentBackup } from "@/lib/database-deployment-client";
import { SINGLE_DATABASE_TOOLS_READY } from "@/lib/single-database";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { 
  loadDatabaseBackupSettings,
  backupStarted 
} from "@/store/slices/database-backups-slice";
import { toast } from "sonner";
import { 
  WorkspaceNotFoundState, 
  WorkspacePageHeader,
  EmptySection,
  WorkspaceErrorState
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export type DatabaseProjectSectionId =
  | "backups"
  | "operations"
  | "metrics";

const sectionLabels: Record<DatabaseProjectSectionId, string> = {
  backups: "Backups",
  operations: "Operations",
  metrics: "Analytics",
};

export function DatabaseProjectSectionPageContent({
  projectId,
  section,
}: {
  projectId: string;
  section: DatabaseProjectSectionId;
}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const {
    projectName,
    kind,
    loading,
    error,
    notFound,
    databaseProject,
    clusterProject,
  } = useProjectWorkspaceData(projectId, refreshNonce);
  const latestDeployment = databaseProject?.latestDeployment ?? null;
  const latestDeploymentId = latestDeployment?.id ?? null;
  const backupTargetId = clusterProject?.clusterId ?? latestDeploymentId;
  const backupTargetType = clusterProject ? "CLUSTER" : "SINGLE";
  const monitoringProjectIds = [
    latestDeployment?.id,
    clusterProject?.clusterId,
    projectId,
  ];

  const sectionLabel = sectionLabels[section];
  const isDatabaseProject = kind === "database" || kind === "dbcluster" || Boolean(databaseProject) || Boolean(clusterProject);

  const handleRefresh = useCallback(async () => {
      setRefreshNonce((current) => current + 1);
    },
    [],
  );

  async function handleTriggerBackup() {
    if (!backupTargetId || triggeringBackup) return;
    setTriggeringBackup(true);
    
    const toastId = toast.loading(
      backupTargetType === "CLUSTER"
        ? translateNow("Initiating cluster backup...")
        : translateNow("Initiating database backup..."),
    );
    
    const result = await triggerDatabaseDeploymentBackup(backupTargetId, backupTargetType);
    if (result.ok) {
      toast.success(translateNow("Backup initiated successfully."), { id: toastId });
      
      if (result.data?.backup) {
        dispatch(backupStarted({
          deploymentId: backupTargetId,
          run: result.data.backup
        }));
      }

      dispatch(loadDatabaseBackupSettings(
        backupTargetId,
        { force: true, silent: true, targetType: backupTargetType },
      ));
    } else {
      toast.error(result.message || translateNow("Could not initiate backup."), { id: toastId });
    }

    setTriggeringBackup(false);
  }

  if (loading && !projectName && !error) {
    return (
      <WorkspacePageHeader
        projectId={projectId}
        projectName={projectName || "Managed databases"}
        sectionLabel={sectionLabel}
      />
    );
  }

  // see SINGLE_DATABASE_TOOLS_READY
  const notBuiltYet = !SINGLE_DATABASE_TOOLS_READY && !clusterProject && section !== "metrics";

  let sectionContent = null;
  switch (section) {
    case "backups":
      sectionContent = (
        <DatabaseBackupCard
          deploymentId={backupTargetId}
          targetType={backupTargetType}
          refreshNonce={refreshNonce}
          onTriggerBackup={handleTriggerBackup}
          isTriggering={triggeringBackup}
          showSettingsSummary
          pageMode
        />
      );
      break;
    case "operations":
      sectionContent = (
        clusterProject ? (
          <ClusterOperationsPanel
            cluster={clusterProject}
            onRefresh={handleRefresh}
          />
        ) : (
          <DatabaseOperationsPanel
            deployment={latestDeployment}
            onRefresh={handleRefresh}
          />
        )
      );
      break;
    case "metrics":
      sectionContent = (
        <div className="grid gap-4">
          <ProjectMonitoringCard
            projectIds={monitoringProjectIds}
            projectName={projectName}
            releaseNames={[latestDeployment?.releaseName, clusterProject?.releaseName].filter(
              (name): name is string => Boolean(name),
            )}
            namespace={latestDeployment?.namespace ?? clusterProject?.namespace}
          />
          {SINGLE_DATABASE_TOOLS_READY || clusterProject ? <DatabaseMetricsCard
            deploymentId={latestDeploymentId}
            clusterId={clusterProject?.clusterId ?? null}
            clusterNamespace={clusterProject?.namespace ?? null}
            refreshNonce={refreshNonce}
            pageMode
          /> : null}
        </div>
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

      {error ? (
        <WorkspaceErrorState
          message={error}
          onRetry={() => void handleRefresh()}
        />
      ) : null}

      {!error && notFound ? <WorkspaceNotFoundState /> : null}

      {!error && !notFound && !isDatabaseProject ? (
        <EmptySection
          title={t("Single database page only")}
          body="This route is only available for single database projects."
        />
      ) : null}

      {!error && !notFound && isDatabaseProject ? (
        <div
          className="grid gap-4"
          style={{
            width: "min(100%, 1120px)",
            margin: "0 auto",
          }}
        >
          {notBuiltYet ? (
            <EmptySection
              title={t("Not available yet")}
              body="A8S cannot do this for single databases yet."
            />
          ) : sectionContent}
        </div>
      ) : null}
    </div>
  );
}
