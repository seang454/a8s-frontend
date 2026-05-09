"use client";

import { useEffect, useState } from "react";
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
  loadDatabaseDeployment,
  loadDatabaseDeploymentCredentials,
  deleteDatabaseProjectDeployments,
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

import type { DatabaseProjectSummary } from "@/types/database-deployment";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

type DatabaseProjectDetailViewProps = {
  project: DatabaseProjectSummary;
  projectId: string;
  deployments: DatabaseDeploymentRecord[];
};

export function DatabaseProjectDetailView({ project, projectId, deployments }: DatabaseProjectDetailViewProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [redeploying, setRedeploying] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);

  const credentials = useAppSelector(state => state.databaseDeployments.credentialsById[project.latestDeployment?.id || ""]);
  const loadingCredentials = useAppSelector(state => state.databaseDeployments.credentialsLoadingById[project.latestDeployment?.id || ""]);


  const latestDeployment = project.latestDeployment;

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
    if (removing) return;

    const deploymentIds = deployments
      .filter((deployment) => deployment.projectName === project.projectName)
      .map((deployment) => deployment.id);

    if (deploymentIds.length === 0 && latestDeployment?.id) {
      deploymentIds.push(latestDeployment.id);
    }

    if (deploymentIds.length === 0) {
      toast.error("Could not find a deployment to remove for this project.");
      return;
    }

    setRemoving(true);
    const toastId = toast.loading("Removing project...");
    const result = await dispatch(deleteDatabaseProjectDeployments(deploymentIds));

    if (result.ok) {
      toast.success("Project removed.", { id: toastId });
      setRemovalModalOpen(false);
      router.push("/dashboard");
      router.refresh();
    } else {
      toast.error(result.message || "Could not remove this project.", { id: toastId });
    }

    setRemoving(false);
  }

  return (
    <div className="flex flex-col gap-8 w-full max-w-[1200px]">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.projectName}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel="Overview"
      />
      <DatabaseProjectOverviewCard
        projectName={project.projectName}
        engine={project.engine}
        status={project.latestDeployment?.status || "Unknown"}
        deploymentMode={project.latestDeployment?.deploymentMode || "Single"}
        version={project.latestDeployment?.version}
        storage={project.latestDeployment?.storageSize}
        storageType={project.latestDeployment?.storageClassName || undefined}
        deployTime={project.latestDeployment?.updatedAt}
        actions={
          <div className="relative">
            <button 
              onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
              className="flex items-center justify-center w-10 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {actionsMenuOpen && (
              <div 
                className="absolute right-0 top-12 w-64 p-1.5 rounded-xl border border-white/10 bg-[#0f0f0f] shadow-2xl z-50 flex flex-col gap-0.5"
                style={{ backdropFilter: "blur(20px)" }}
              >
                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    handleRestart();
                  }}
                  disabled={restarting}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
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
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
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
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Database className="w-4 h-4" />
                  <span>Trigger Backup</span>
                </button>

                <div className="h-px bg-white/10 my-1" />

                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setRemovalModalOpen(true);
                  }}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors text-left"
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

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-8">
          <DatabaseConnectionProfileCard 
            deployment={latestDeployment}
            credentials={credentials || null} 
            credentialsLoading={loadingCredentials || false} 
          />
        </div>

        <div className="flex flex-col gap-8">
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
          loading={removing}
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={handleRemoveProject}
        />
      )}
    </div>
  );
}
