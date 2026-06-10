"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Database, 
  Rocket, 
  RotateCcw,
  Trash2,
  MoreHorizontal
} from "lucide-react";
import { toast } from "sonner";
import { DatabaseBackupCard } from "@/components/projects/DatabaseBackupCard";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { DatabaseProjectOverviewCard } from "@/components/projects/LiveProjectDetail/DatabaseProjectOverviewCard";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";

import { 
  restartDatabaseDeployment, 
  triggerDatabaseDeploymentBackup,
  updateDatabaseDeployment 
} from "@/lib/database-deployment-client";
import { 
  deleteDatabaseDeployment,
  loadDatabaseDeployment,
  loadDatabaseDeployments,
  loadDatabaseDeploymentCredentials,
} from "@/store/slices/database-deployments-slice";
import { 
  backupStarted,
  loadDatabaseBackupSettings
} from "@/store/slices/database-backups-slice";

const TRANSITION_STATUSES = [
  "UPDATING",
  "PENDING",
  "STARTING",
  "INITIALIZING",
  "BUILDING",
  "DEPLOYING",
  "RESTARTING",
  "BACKUP_IN_PROGRESS",
  "WAITING"
];

import { typography } from "@/styles/typography";

import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";

import type { DatabaseProjectSummary } from "@/types/database-deployment";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

type DatabaseProjectDetailViewProps = {
  project: DatabaseProjectSummary;
  projectId: string;
  deployments: DatabaseDeploymentRecord[];
};

export function DatabaseProjectDetailView({ project, projectId }: DatabaseProjectDetailViewProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [redeploying, setRedeploying] = useState(false);
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);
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

  const latestDeployment = project.latestDeployment;

  useWebSocketNotifications((notification) => {
    if (
      notification.type === "DEPLOYMENT_READY" || 
      notification.type === "DEPLOYMENT_FAILED"
    ) {
      const data = notification.data || {};
      if (
        data.projectId === projectId || 
        data.projectName === project.projectName || 
        data.deploymentId === latestDeployment?.id ||
        data.deploymentId === projectId
      ) {
        router.refresh();
        if (data.deploymentId) {
          dispatch(loadDatabaseDeployment(data.deploymentId as string, { force: true }));
        } else if (latestDeployment?.id) {
          dispatch(loadDatabaseDeployment(latestDeployment.id, { force: true }));
        }
        dispatch(loadDatabaseDeployments(true));
      }
    }
  });

  const credentials = useAppSelector(state => state.databaseDeployments.credentialsById[project.latestDeployment?.id || ""]);
  const loadingCredentials = useAppSelector(state => state.databaseDeployments.credentialsLoadingById[project.latestDeployment?.id || ""]);

  useEffect(() => {
    if (latestDeployment?.id) {
      dispatch(loadDatabaseDeploymentCredentials(latestDeployment.id));
    }
  }, [latestDeployment?.id, dispatch]);

  // Real-time status polling for transition states (Updating, Starting, etc.)
  useEffect(() => {
    if (!latestDeployment?.id) return;

    const status = latestDeployment.status.trim().toUpperCase();
    if (!TRANSITION_STATUSES.includes(status)) return;

    const intervalId = window.setInterval(() => {
      dispatch(loadDatabaseDeployment(latestDeployment.id, { force: true }));
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [latestDeployment?.id, latestDeployment?.status, dispatch]);


  async function handleRestart() {
    if (!latestDeployment?.id || restarting) return;
    setRestarting(true);
    
    const toastId = toast.loading("Initiating database restart...");
    
    const result = await restartDatabaseDeployment(latestDeployment.id);
    if (result.ok) {
      toast.success("Database restart initiated.", { id: toastId });
      dispatch(loadDatabaseDeployment(latestDeployment.id, { force: true }));
    } else {
      toast.error(result.message || "Could not restart database.", { id: toastId });
    }

    setRestarting(false);
  }

  async function handleBackup() {
    if (!latestDeployment?.id || triggeringBackup) return;
    setTriggeringBackup(true);
    
    const toastId = toast.loading("Initiating database backup...");
    
    const result = await triggerDatabaseDeploymentBackup(latestDeployment.id);
    if (result.ok) {
      toast.success("Backup initiated successfully.", { id: toastId });
      
      if (result.data?.backup) {
        dispatch(backupStarted({
          deploymentId: latestDeployment.id,
          run: result.data.backup
        }));
      }

      dispatch(loadDatabaseDeployment(latestDeployment.id, { force: true }));
      // Background sync to ensure full settings are accurate
      dispatch(loadDatabaseBackupSettings(latestDeployment.id, { force: true, silent: true }));
    } else {
      toast.error(result.message || "Could not initiate backup.", { id: toastId });
    }

    setTriggeringBackup(false);
  }
  async function handleRedeploy() {
    if (!latestDeployment?.id || redeploying) return;
    setRedeploying(true);
    
    const toastId = toast.loading("Initiating database redeploy...");
    
    const result = await updateDatabaseDeployment(latestDeployment.id, {});
    if (result.ok) {
      toast.success("Database redeploy initiated.", { id: toastId });
      dispatch(loadDatabaseDeployment(latestDeployment.id, { force: true }));
    } else {
      toast.error(result.message || "Could not redeploy database.", { id: toastId });
    }

    setRedeploying(false);
  }

  async function handleRemoveProject() {
    if (!latestDeployment?.id || removingProject) {
      return;
    }

    setRemovingProject(true);
    const result = await dispatch(deleteDatabaseDeployment(latestDeployment.id));

    if (result.ok) {
      import("swr").then(({ mutate }) => {
        void mutate(
          (key: unknown) => Array.isArray(key) && key[0] === "/api/projects/live",
          undefined,
          { revalidate: true }
        );
      });
      toast.success("Project removed.");
      setRemovalModalOpen(false);
      void dispatch(loadDatabaseDeployments(true));
      router.replace("/project");
      return;
    }

    toast.error(result.message || "Could not remove the project.");
    setRemovingProject(false);
  }

  return (
    <div className="flex flex-col gap-8 w-full min-w-0">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.projectName}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel="Overview"
      />
      {latestDeployment?.maintenanceMode && (
        <div className="p-3 rounded-lg border border-sky-500/20 bg-sky-500/5 text-base text-sky-700 dark:text-sky-400 flex items-center gap-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-sky-500" style={{ flexShrink: 0 }} />
          <span className="text-base">
            <strong className="mr-2 opacity-80">Maintenance Mode Active:</strong>
            This database is under active maintenance. Some operations may be suspended.
          </span>
        </div>
      )}
      <DatabaseProjectOverviewCard
        projectName={project.projectName}
        engine={project.engine}
        status={project.latestDeployment?.status || "Unknown"}
        deploymentMode={project.latestDeployment?.deploymentMode || "Single"}
        version={project.latestDeployment?.version}
        storage={project.latestDeployment?.storageSize}
        storageType={project.latestDeployment?.storageClassName || undefined}
        deployTime={project.latestDeployment?.updatedAt}
        alias={project.latestDeployment?.alias}
        operatorNote={project.latestDeployment?.operatorNote}
        actions={
          <div className="relative" ref={actionsMenuRef}>
            <button 
              onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
              className="flex items-center justify-center w-10 h-10 rounded-xl border transition-colors hover:bg-[var(--dashboard-panel-soft)] text-[var(--dashboard-text)]"
              style={{ borderColor: "var(--dashboard-border)", background: "var(--dashboard-panel)" }}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {actionsMenuOpen && (
              <div 
                className="absolute right-0 top-12 w-64 p-1.5 rounded-xl border shadow-2xl z-50 flex flex-col gap-0.5"
                style={{ 
                  background: "var(--dashboard-panel)",
                  borderColor: "var(--dashboard-border)",
                  boxShadow: "0 10px 24px var(--dashboard-shadow)",
                  backdropFilter: "blur(20px)" 
                }}
              >
                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    handleRestart();
                  }}
                  disabled={restarting}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--dashboard-panel-soft)] text-[var(--dashboard-text)] transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Database</span>
                </button>

                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    handleRedeploy();
                  }}
                  disabled={redeploying}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--dashboard-panel-soft)] text-[var(--dashboard-text)] transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Rocket className="w-4 h-4" />
                  <span>Redeploy Database</span>
                </button>

                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    handleBackup();
                  }}
                  disabled={triggeringBackup}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--dashboard-panel-soft)] text-[var(--dashboard-text)] transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Database className="w-4 h-4" />
                  <span>Trigger Backup</span>
                </button>

                <div className="h-px my-1" style={{ background: "var(--dashboard-border)" }} />

                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setRemovalModalOpen(true);
                  }}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--dashboard-panel-soft)] text-red-500 transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove Project</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      <div className="grid w-full min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-stretch">
        <DatabaseConnectionProfileCard 
          deployment={latestDeployment}
          credentials={credentials || null} 
          credentialsLoading={loadingCredentials || false} 
        />

        <div className="relative hidden lg:block">
          <div className="absolute inset-0">
            <DatabaseBackupCard 
              deploymentId={latestDeployment?.id} 
              onTriggerBackup={handleBackup}
              isTriggering={triggeringBackup}
            />
          </div>
        </div>
        <div className="lg:hidden">
          <DatabaseBackupCard 
            deploymentId={latestDeployment?.id} 
            onTriggerBackup={handleBackup}
            isTriggering={triggeringBackup}
          />
        </div>
      </div>


      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.projectName}
          description="This will permanently delete your database and all its data."
          loading={removingProject}
          protectFromDelete={latestDeployment?.protectFromDelete}
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={handleRemoveProject}
        />
      )}
    </div>
  );
}
