"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Database, 
  HardDrive, 
  ShieldCheck, 
  RefreshCcw, 
  Rocket, 
  RotateCcw 
} from "lucide-react";
import { toast } from "sonner";
import { DatabaseBackupCard } from "@/components/projects/DatabaseBackupCard";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";

import { 
  restartDatabaseDeployment, 
  triggerDatabaseDeploymentBackup 
} from "@/lib/database-deployment-client";
import { loadDatabaseDeploymentCredentials } from "@/store/slices/database-deployments-slice";
import { trackOperation } from "@/store/slices/operations-slice";



import { 
  getDatabaseDeploymentStatusPalette, 
  normalizeDatabaseEngineLabel, 
  resolveDatabaseEngineLogoSrc 
} from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentCredentialsRecord } from "@/types/database-deployment";

type DatabaseProjectDetailViewProps = {
  project: any; // Using any for now to simplify extraction, will type properly
  projectId: string;
};

export function DatabaseProjectDetailView({ project, projectId }: DatabaseProjectDetailViewProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [removalModalOpen, setRemovalModalOpen] = useState(false);

  const credentials = useAppSelector(state => state.databaseDeployments.credentialsById[project.latestDeployment?.id || ""]);
  const loadingCredentials = useAppSelector(state => state.databaseDeployments.credentialsLoadingById[project.latestDeployment?.id || ""]);


  const latestDeployment = project.latestDeployment;
  const statusPalette = latestDeployment ? getDatabaseDeploymentStatusPalette(latestDeployment.status) : null;

  useEffect(() => {
    if (latestDeployment?.id) {
      dispatch(loadDatabaseDeploymentCredentials(latestDeployment.id));
    }
  }, [latestDeployment?.id, dispatch]);


  async function handleRestart() {
    if (!latestDeployment?.id || restarting) return;
    setRestarting(true);
    const result = await restartDatabaseDeployment(latestDeployment.id);
    if (result.ok) {
      toast.success("Database restart initiated.");
      dispatch(trackOperation({
        id: `restart-${latestDeployment.id}`,
        type: "RESTART",
        projectName: project.projectName,
        status: "RUNNING",
        startTime: Date.now()
      }));
    } else {
      toast.error(result.message || "Could not restart database.");
    }

    setRestarting(false);
  }

  async function handleBackup() {
    if (!latestDeployment?.id || triggeringBackup) return;
    setTriggeringBackup(true);
    const result = await triggerDatabaseDeploymentBackup(latestDeployment.id);
    if (result.ok) {
      toast.success("Backup initiated successfully.");
      dispatch(trackOperation({
        id: `backup-${latestDeployment.id}-${Date.now()}`,
        type: "BACKUP",
        projectName: project.projectName,
        status: "RUNNING",
        startTime: Date.now()
      }));
    } else {
      toast.error(result.message || "Could not initiate backup.");
    }

    setTriggeringBackup(false);
  }

  return (
    <div className="grid gap-6 w-full">
      <ProjectHeroHeader
        title={project.projectName}
        subtitle={`${normalizeDatabaseEngineLabel(project.engine)} · ${project.deploymentMode}`}
        status={statusPalette}
        logoSrc={resolveDatabaseEngineLogoSrc(project.engine)}
        onRemove={() => setRemovalModalOpen(true)}
      />


      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <ConnectionMetric 
          label="Internal Endpoint" 
          value={credentials?.serviceHost || "Resolving..."} 
          icon={<HardDrive className="w-4 h-4" />} 
        />
        <ConnectionMetric 
          label="Database Name" 
          value={credentials?.databaseName || "..."} 
          icon={<Database className="w-4 h-4" />} 
        />
        <ConnectionMetric 
          label="Port" 
          value={String(credentials?.servicePort || "...")} 
          icon={<ShieldCheck className="w-4 h-4" />} 
        />

      </div>

      <div className="grid gap-6" style={{ gridTemplateColumns: "1fr 340px" }}>
        <div className="grid gap-6 content-start">
          <DatabaseConnectionProfileCard 
            deployment={latestDeployment}
            credentials={credentials || null} 
            credentialsLoading={loadingCredentials || false} 
          />


          <DatabaseBackupCard 
            deploymentId={latestDeployment?.id} 
            onTriggerBackup={handleBackup}
            isTriggering={triggeringBackup}
          />
        </div>

        <div className="grid gap-4 content-start">
           <button 
             onClick={handleRestart}
             disabled={restarting}
             className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-(--dashboard-border) bg-panel hover:bg-muted/50 transition-colors"
           >
             <RefreshCcw className={`w-4 h-4 ${restarting ? "animate-spin" : ""}`} />
             <span className="text-sm font-medium">Restart Database</span>
           </button>
           
           <button 
             onClick={() => router.push(`/project/${projectId}/logs`)}
             className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-(--dashboard-border) bg-panel hover:bg-muted/50 transition-colors"
           >
             <RotateCcw className="w-4 h-4" />
             <span className="text-sm font-medium">View Logs</span>
           </button>
        </div>
      </div>

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.projectName}
          description="This will permanently delete your database and all its data."
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={() => {
            // Deletion logic handled in parent or via Redux
            setRemovalModalOpen(false);
          }}
        />
      )}

    </div>
  );
}
