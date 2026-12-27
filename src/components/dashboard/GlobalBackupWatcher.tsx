"use client";

import { useRef } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { selectDatabaseDeployments } from "@/store/selectors/database-deployments-selectors";
import { loadDatabaseBackupSettings, backupRunDeleted, backupRunStatusUpdated } from "@/store/slices/database-backups-slice";
import { toast } from "sonner";
import { Database } from "lucide-react";

import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export function GlobalBackupWatcher() {
  const deployments = useAppSelector(selectDatabaseDeployments);
  const dispatch = useAppDispatch();
  const activeToastIdsRef = useRef<Record<string, string | number>>({});

  useWebSocketNotifications((notification) => {
    if (notification.type === "BACKUP_UPDATE") {
      const deploymentId = notification.data.deploymentId as string;
      const status = (notification.data.status || notification.data.eventType) as string | undefined;
      const runId = notification.data.runId as string;
      if (!status) {
        return;
      }
      const deployment = deployments.find(d => d.id === deploymentId);
      const projectName = deployment?.projectName || "Database";
      const databaseName = deployment?.databaseName || "";

      // Real-time store update
      if (runId) {
        dispatch(backupRunStatusUpdated({ 
          deploymentId, 
          runId, 
          status, 
          message: notification.message 
        }));
      }

      const existingTid = activeToastIdsRef.current[deploymentId];

      if (["RUNNING", "STARTING", "PENDING"].includes(status.toUpperCase())) {
        if (!existingTid) {
          const tid = toast.loading(translateNow("Backup starting for {0}", [projectName]), {
            description: translateNow("Preparing the autonomous backup for {0}...", [databaseName]),
            icon: <Database className="w-4 h-4 text-accent" />,
          });
          activeToastIdsRef.current[deploymentId] = tid;
        }
      } else if (["SUCCEEDED", "COMPLETED"].includes(status.toUpperCase())) {
        toast.success(translateNow("Backup successful for {0}", [projectName]), {
          id: existingTid,
          description: notification.message || translateNow("The autonomous backup was completed successfully."),
          icon: <Database className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />,
          duration: 8000,
        });
        delete activeToastIdsRef.current[deploymentId];
        // Trigger a refresh of the backup settings to update the history list
        if (deployment) {
           const targetType = deployment.deploymentMode === "cluster" ? "CLUSTER" : "SINGLE";
           void dispatch(loadDatabaseBackupSettings(deploymentId, { silent: true, force: true, targetType }));
        }
      } else if (["FAILED", "ERROR"].includes(status.toUpperCase())) {
        toast.error(translateNow("Backup failed for {0}", [projectName]), {
          id: existingTid,
          description: notification.message || translateNow("The autonomous backup encountered an error."),
          icon: <Database className="w-4 h-4 text-rose-700 dark:text-rose-300" />,
          duration: 10000,
        });
        delete activeToastIdsRef.current[deploymentId];
        if (deployment) {
           const targetType = deployment.deploymentMode === "cluster" ? "CLUSTER" : "SINGLE";
           void dispatch(loadDatabaseBackupSettings(deploymentId, { silent: true, force: true, targetType }));
        }
      } else if (status.toUpperCase() === "DELETED") {
        const runId = notification.data.runId as string;
        if (runId) {
          dispatch(backupRunDeleted({ deploymentId, runId }));
        }
      }
    }
  });

  return null;
}
