"use client";

import { useEffect, useRef } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { selectDatabaseDeployments } from "@/store/selectors/database-deployments-selectors";
import { toast } from "sonner";
import { Database } from "lucide-react";

export function GlobalBackupWatcher({ userId }: { userId: string }) {
  const deployments = useAppSelector(selectDatabaseDeployments);
  const prevStatusesRef = useRef<Record<string, string>>({});
  const isMountedRef = useRef(false);

  useEffect(() => {
    if (!isMountedRef.current) {
      // On first mount, just record current statuses
      deployments.forEach((d) => {
        prevStatusesRef.current[d.id] = d.status;
      });
      isMountedRef.current = true;
      return;
    }

    deployments.forEach((deployment) => {
      const prevStatus = prevStatusesRef.current[deployment.id];
      const currentStatus = deployment.status;

      if (currentStatus === "BACKUP_IN_PROGRESS" && prevStatus !== "BACKUP_IN_PROGRESS") {
        // Show UI Toast
        toast.info(`Backup started for ${deployment.projectName}`, {
          description: `The scheduled backup for ${deployment.databaseName} is now running.`,
          icon: <Database className="w-4 h-4 text-accent" />,
          duration: 5000,
        });

        // NOTE: Telegram alerts are now handled by the backend event listener
        // for better reliability and cross-device consistency.
      }

      // Update ref for next comparison
      prevStatusesRef.current[deployment.id] = currentStatus;
    });
  }, [deployments, userId]);

  return null;
}
