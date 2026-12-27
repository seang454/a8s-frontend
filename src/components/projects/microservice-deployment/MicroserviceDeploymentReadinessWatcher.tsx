"use client";

import { useEffect } from "react";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";

type MicroserviceDeploymentReadinessWatcherProps = {
  enabled: boolean;
  allowRecoveryPolling: boolean;
  buildCompletedForQueue: boolean;
  phase: "queued" | "streaming" | "success" | "error";
  projectId: string | null;
  projectName: string | null;
  repositoryLabel: string | null;
  onInitialCheckSettled: () => void;
  onProjectReady: (
    projectId: string,
    projectName: string,
    repositoryLabel: string | null,
  ) => void;
  onReadinessPending: (message: string) => void;
  onReadinessTimeout: () => void;
};

export function MicroserviceDeploymentReadinessWatcher({
  enabled,
  allowRecoveryPolling,
  buildCompletedForQueue,
  phase,
  projectId,
  projectName,
  repositoryLabel,
  onInitialCheckSettled,
  onProjectReady,
  onReadinessPending,
  onReadinessTimeout,
}: MicroserviceDeploymentReadinessWatcherProps) {
  useEffect(() => {
    if (!enabled || !projectId || !projectName) {
      return;
    }

    const currentProjectId = projectId;
    const currentProjectName = projectName;
    let cancelled = false;
    const currentRepositoryLabel = repositoryLabel?.trim() || null;

    async function checkReadyProjectOnLoad() {
      const result = await fetchLiveApplicationProjectDetail(currentProjectId);

      if (cancelled) {
        return;
      }

      if (
        buildCompletedForQueue &&
        result.ok &&
        result.data?.kind === "microservices" &&
        result.data.project.readiness?.ready
      ) {
        onProjectReady(
          currentProjectId,
          currentProjectName,
          currentRepositoryLabel,
        );
        return;
      }

      onInitialCheckSettled();
    }

    void checkReadyProjectOnLoad();

    return () => {
      cancelled = true;
    };
  }, [
    buildCompletedForQueue,
    enabled,
    onInitialCheckSettled,
    onProjectReady,
    projectId,
    projectName,
    repositoryLabel,
  ]);

  useEffect(() => {
    const shouldPoll =
      phase === "success" || (allowRecoveryPolling && phase !== "error");

    if (!shouldPoll || !projectId || !projectName) {
      return;
    }

    const currentProjectId = projectId;
    const currentProjectName = projectName;
    let cancelled = false;
    let attempts = 0;
    let emptyServiceChecks = 0;
    const maxAttempts = 100;
    const currentRepositoryLabel = repositoryLabel?.trim() || null;

    async function pollReadiness() {
      while (!cancelled && attempts < maxAttempts) {
        attempts += 1;
        const result = await fetchLiveApplicationProjectDetail(currentProjectId);

        if (cancelled) {
          return;
        }

        if (result.ok && result.data?.kind === "microservices") {
          const readiness = result.data.project.readiness;
          if (readiness?.ready && buildCompletedForQueue) {
            onProjectReady(
              currentProjectId,
              currentProjectName,
              currentRepositoryLabel,
            );
            return;
          }

          // If Jenkins build already finished with SUCCESS but readiness reports 0/0 services
          // (e.g. brand-new project before Argo CD registers pods), don't stall for 5 minutes.
          const isZeroOfZero =
            typeof readiness?.message === "string" && readiness.message.startsWith("0/0");
          if (buildCompletedForQueue && phase === "success" && isZeroOfZero) {
            emptyServiceChecks += 1;
            if (emptyServiceChecks >= 3) {
              onProjectReady(
                currentProjectId,
                currentProjectName,
                currentRepositoryLabel,
              );
              return;
            }
          } else {
            emptyServiceChecks = 0;
          }

          if (!buildCompletedForQueue) {
            onReadinessPending(
              "Jenkins is still running or the build result has not been confirmed yet. Waiting before marking the redeploy as ready.",
            );
          } else {
            onReadinessPending(
              readiness?.message ||
                "Build finished. Waiting for workspace services to become ready.",
            );
          }
        }

        await new Promise((resolve) => window.setTimeout(resolve, 3000));
      }

      if (!cancelled) {
        onReadinessTimeout();
      }
    }

    void pollReadiness();

    return () => {
      cancelled = true;
    };
  }, [
    allowRecoveryPolling,
    buildCompletedForQueue,
    onProjectReady,
    onReadinessPending,
    onReadinessTimeout,
    phase,
    projectId,
    projectName,
    repositoryLabel,
  ]);

  return null;
}
