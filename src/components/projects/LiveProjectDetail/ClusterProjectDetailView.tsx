"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Rocket, 
  Trash2,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { DatabaseProjectOverviewCard } from "@/components/projects/LiveProjectDetail/DatabaseProjectOverviewCard";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { ClusterSettingsSection } from "@/components/projects/LiveProjectDetail/ClusterSettingsSection";
import { DatabaseInternetAccessCard } from "@/components/projects/DatabaseInternetAccessCard";
import { DatabaseBackupCard } from "@/components/projects/DatabaseBackupCard";
import { DATABASE_BACKUPS_READY, DATABASE_CONSOLE_READY } from "@/lib/single-database";
import { typography } from "@/styles/typography";

import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";
import {
  updateClusterDeployment,
} from "@/lib/cluster-deployment-client";
import { fetchClusterConsoleCredentials } from "@/lib/cluster-console-client";
import { buildClusterConnectionArtifacts } from "@/lib/cluster-connection-profile";
import { triggerDatabaseDeploymentBackup } from "@/lib/database-deployment-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  deleteClusterDeployment as deleteClusterDeploymentRecord,
  loadClusterDeployment,
  loadClusterDeployments,
} from "@/store/slices/cluster-deployments-slice";
import { 
  loadDatabaseBackupSettings,
  backupStarted 
} from "@/store/slices/database-backups-slice";

import type { ClusterConfigRecord } from "@/types/cluster-deployment";
import type { DatabaseDeploymentCredentialsRecord } from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type ClusterProjectDetailViewProps = {
  project: ClusterConfigRecord;
  projectId: string;
};

type ClusterQuickAccessRecord = {
  databaseName?: string | null;
  username?: string | null;
  password?: string | null;
};

export function ClusterProjectDetailView({ project, projectId }: ClusterProjectDetailViewProps) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();

  useWebSocketNotifications((notification) => {
    if (
      notification.type === "DEPLOYMENT_READY" || 
      notification.type === "DEPLOYMENT_FAILED"
    ) {
      const data = notification.data || {};
      if (
        data.projectId === projectId || 
        data.projectName === project.name || 
        data.deploymentId === project.clusterId ||
        data.deploymentId === projectId
      ) {
        router.refresh();
        if (data.deploymentId) {
          dispatch(loadClusterDeployment(data.deploymentId as string, { force: true }, project.namespace || "default"));
        } else if (project.clusterId) {
          dispatch(loadClusterDeployment(project.clusterId, { force: true }, project.namespace || "default"));
        }
        dispatch(loadClusterDeployments(true, project.namespace || "default"));
      }
    }
  });

  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);
  const [quickAccess, setQuickAccess] = useState<ClusterQuickAccessRecord | null>(null);
  const [clusterCredentials, setClusterCredentials] =
    useState<DatabaseDeploymentCredentialsRecord | null>(null);
  const [credentialsLoading, setCredentialsLoading] = useState(false);
  const [credentialsError, setCredentialsError] = useState<string | null>(null);

  useEffect(() => {
    window.setTimeout(() => {
      try {
        const raw = window.sessionStorage.getItem(
          `a8s-dbcluster-success:${project.clusterId}`,
        );
        if (!raw) {
          setQuickAccess(null);
          return;
        }

        setQuickAccess(JSON.parse(raw) as ClusterQuickAccessRecord);
      } catch (e) {
        console.error("Failed to parse cluster success info", e);
        setQuickAccess(null);
      }
    }, 0);
  }, [project.clusterId]);

  useEffect(() => {
    if (!DATABASE_CONSOLE_READY) return;
    let cancelled = false;
    const namespace = project.namespace || "default";

    async function loadCredentials() {
      setCredentialsLoading(true);
      setCredentialsError(null);

      try {
        const result = await fetchClusterConsoleCredentials(
          namespace,
          project.clusterId,
        );
        if (cancelled) {
          return;
        }

        if (result.ok && result.data) {
          setClusterCredentials(result.data);
          setCredentialsError(null);
          return;
        }

        setClusterCredentials(null);
        setCredentialsError(result.message || "Could not load cluster credentials.");
      } catch (error) {
        if (cancelled) {
          return;
        }
        console.error("Failed to load cluster credentials", error);
        setClusterCredentials(null);
        setCredentialsError("Could not load cluster credentials.");
      } finally {
        if (!cancelled) {
          setCredentialsLoading(false);
        }
      }
    }

    void loadCredentials();

    return () => {
      cancelled = true;
    };
  }, [project.clusterId, project.namespace]);

  // Only the detail request tries the public address, and its certificate can come later than the servers.
  const notSettled = project.status === "PROVISIONING" || project.publicReady === false;
  useEffect(() => {
    const load = () =>
      dispatch(loadClusterDeployment(project.clusterId, { force: true }, project.namespace || "default"));
    void load();
    if (!notSettled) return;
    const intervalId = window.setInterval(() => void load(), 10_000);
    return () => window.clearInterval(intervalId);
  }, [project.clusterId, project.namespace, notSettled, dispatch]);

  const [redeploying, setRedeploying] = useState(false);
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!actionsMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!actionsMenuRef.current?.contains(event.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActionsMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [actionsMenuOpen]);

  const connectionArtifacts = useMemo(
    () =>
      buildClusterConnectionArtifacts({
        cluster: project,
        databaseName:
          clusterCredentials?.databaseName ?? quickAccess?.databaseName ?? null,
        username: clusterCredentials?.username ?? quickAccess?.username ?? null,
        password: clusterCredentials?.password ?? quickAccess?.password ?? null,
        version: project.version ?? null,
      }),
    [clusterCredentials, project, quickAccess],
  );
  const profileCredentials =
    clusterCredentials ?? connectionArtifacts.credentials;
  const consoleHref = `/cluster-deployments/${encodeURIComponent(
    project.namespace || "default",
  )}/${encodeURIComponent(project.clusterId)}/console`;

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };
  const handleRedeploy = async () => {
    if (redeploying) return;
    setRedeploying(true);
    
    const toastId = toast.loading(translateNow("Initiating cluster redeploy..."));
    
    const result = await updateClusterDeployment(
      project.namespace || "default",
      project.clusterId,
      {}
    );
    
    if (result.ok) {
      toast.success(translateNow("Cluster redeploy initiated."), { id: toastId });
      dispatch(loadClusterDeployment(project.clusterId, { force: true }, project.namespace || "default"));
    } else {
      toast.error(result.message || translateNow("Could not redeploy cluster."), { id: toastId });
    }

    setRedeploying(false);
  };
  
  async function handleBackup() {
    if (!project.clusterId || triggeringBackup) return;
    setTriggeringBackup(true);
    
    const toastId = toast.loading(translateNow("Initiating cluster backup..."));
    
    // Note: Clusters use the same backup API as single DBs but with clusterId
    const result = await triggerDatabaseDeploymentBackup(project.clusterId, "CLUSTER");
    if (result.ok) {
      toast.success(translateNow("Backup initiated successfully."), { id: toastId });
      
      if (result.data?.backup) {
        dispatch(backupStarted({
          deploymentId: project.clusterId,
          run: result.data.backup
        }));
      }

      // Refresh cluster status
      dispatch(loadClusterDeployment(project.clusterId, { force: true }, project.namespace || "default"));
      // Background sync backup settings
      dispatch(loadDatabaseBackupSettings(project.clusterId, { force: true, silent: true, targetType: "CLUSTER" }));
    } else {
      toast.error(result.message || translateNow("Could not initiate backup."), { id: toastId });
    }

    setTriggeringBackup(false);
  }

  async function handleRemoveProject() {
    if (removingProject) {
      return;
    }

    setRemovingProject(true);
    try {
      const result = await dispatch(deleteClusterDeploymentRecord(
        project.clusterId,
        project.namespace || "default",
        { deleteData: true },
      ));

      if (result.ok) {
        import("swr").then(({ mutate }) => {
          void mutate(
            (key: unknown) => Array.isArray(key) && key[0] === "/api/projects/live",
            undefined,
            { revalidate: true }
          );
        });
        toast.success(translateNow("Project removed."));
        setRemovalModalOpen(false);
        void dispatch(loadClusterDeployments(true, project.namespace || "default"));
        router.replace("/project");
        return;
      }

      toast.error(result.message || translateNow("Could not remove the project."));
    } catch (error) {
      console.error("Failed to remove cluster project:", error);
      toast.error(translateNow("Could not remove the project."));
    }

    setRemovingProject(false);
  }

  return (
    <div className="flex flex-col gap-8 w-full max-w-300">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.name}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel="Overview"
      />
      {project.maintenanceMode && (
        <div className="p-3.5 rounded-xl border border-sky-500/25 bg-sky-500/10 text-sm text-sky-700 dark:text-sky-300 flex items-center gap-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-sky-500" style={{ flexShrink: 0 }} />
          <span className="text-sm">
            <strong className="mr-2 opacity-80">{t("Maintenance Mode Active:")}</strong>
            {t("This cluster is under active maintenance. Some operations may be suspended.")}
          </span>
        </div>
      )}
      <DatabaseProjectOverviewCard
        projectName={project.name}
        engine={project.engine}
        status={project.status || "Unknown"}
        deploymentMode="Cluster"
        version={project.version}
        storage={project.storage}
        storageType={project.storageType}
        deployTime={project.createdAt}
        alias={project.alias}
        operatorNote={project.operatorNote}
        security={t(project.publicPort ? "Internet, encrypted" : "Only inside the cluster")}
        statusMessage={
          project.statusMessage && (project.status !== "DEPLOYED" || (project.readyPods ?? 0) < (project.totalPods ?? 0))
            ? [
                t(project.statusMessage),
                project.statusReason ? `(${project.statusReason})` : "",
                project.totalPods ? `${project.readyPods ?? 0}/${project.totalPods}` : "",
              ].filter(Boolean).join(" ")
            : null
        }
        actions={
          <div className="relative" ref={actionsMenuRef}>
            <button
              onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
              className="a8s-btn-glass w-9 h-9"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {actionsMenuOpen && (
              <div
                className="a8s-glass-panel absolute right-0 top-12 w-64 p-1.5 rounded-xl z-50 flex flex-col gap-0.5"
              >
                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    handleRedeploy();
                  }}
                  disabled={redeploying}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-full hover:bg-[var(--glass-tray-bg)] text-[var(--app-text)] transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Rocket className="w-4 h-4" />
                  <span>{t("Redeploy Cluster")}</span>
                </button>

                <div className="h-px my-1 bg-[var(--app-border)]" />

                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setRemovalModalOpen(true);
                  }}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-full hover:bg-rose-500/10 text-rose-700 dark:text-rose-300 transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t("Remove Cluster")}</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-8">
          <DatabaseConnectionProfileCard 
            deployment={connectionArtifacts.deployment}
            credentials={profileCredentials}
            credentialsLoading={credentialsLoading}
            credentialsError={project.username ? null : credentialsError}
            consoleHref={DATABASE_CONSOLE_READY ? consoleHref : null}
          />

          <DatabaseInternetAccessCard deployment={connectionArtifacts.deployment} />

          <ClusterSettingsSection
            cluster={project}
          />
        </div>

        <div className="relative hidden lg:block">
          <div className="absolute inset-0 flex flex-col gap-8">
            <PublicEndpointsCard 
              entries={project.publicUrls || []} 
              copiedField={copiedField} 
              onCopy={handleCopy} 
              status={project.status}
            />

            {DATABASE_BACKUPS_READY ? (
            <DatabaseBackupCard 
              deploymentId={project.clusterId}
              targetType="CLUSTER"
              onTriggerBackup={handleBackup}
              isTriggering={triggeringBackup}
            />
            ) : null}
          </div>
        </div>
        <div className="lg:hidden flex flex-col gap-8">
          <PublicEndpointsCard 
            entries={project.publicUrls || []} 
            copiedField={copiedField} 
            onCopy={handleCopy} 
            status={project.status}
          />

          {DATABASE_BACKUPS_READY ? (
          <DatabaseBackupCard 
            deploymentId={project.clusterId}
            targetType="CLUSTER"
            onTriggerBackup={handleBackup}
            isTriggering={triggeringBackup}
          />
          ) : null}
        </div>
      </div>

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description={t("This will permanently delete your database cluster. This action cannot be undone.")}
          loading={removingProject}
          protectFromDelete={project.protectFromDelete}
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={handleRemoveProject}
        />
      )}
    </div>
  );
}
