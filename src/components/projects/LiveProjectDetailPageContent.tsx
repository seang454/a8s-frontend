"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { DatabaseProjectDetailView } from "@/components/projects/LiveProjectDetail/DatabaseProjectDetailView";
import { ClusterProjectDetailView } from "@/components/projects/LiveProjectDetail/ClusterProjectDetailView";
import { ApplicationProjectDetailView } from "@/components/projects/LiveProjectDetail/ApplicationProjectDetailView";
import { useProjectWorkspaceData } from "@/components/projects/workspace/useProjectWorkspaceData";
import {
  AlertTriangle,
  ArrowLeft,
  FileQuestion,
  RefreshCw,
  ServerCrash,
} from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

function isServiceUnavailableError(message: string | null | undefined) {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes("service unavailable") ||
    lower.includes("503") ||
    lower.includes("502") ||
    lower.includes("504") ||
    lower.includes("bad gateway") ||
    lower.includes("temporarily unavailable") ||
    lower.includes("could not reach") ||
    lower.includes("failed to fetch") ||
    lower.includes("econnrefused")
  );
}

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const {
    kind,
    loading,
    error,
    notFound,
    databaseProject,
    databaseDeployments,
    clusterProject,
    monolithDetail,
    microserviceProject,
    mutate,
  } = useProjectWorkspaceData(projectId);

  const isTransientOutage = Boolean(error && !loading && isServiceUnavailableError(error));

  // Auto-retry every 5s when a backend service is temporarily restarting / unavailable
  useEffect(() => {
    if (!isTransientOutage) {
      setCountdown(5);
      return;
    }

    const tick = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void mutate?.();
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(tick);
  }, [isTransientOutage, mutate]);

  const handleManualRetry = () => {
    setRetrying(true);
    setCountdown(5);
    void Promise.resolve(mutate?.()).finally(() => {
      window.setTimeout(() => setRetrying(false), 500);
    });
  };

  if (loading && !databaseProject && !clusterProject && !monolithDetail && !microserviceProject) {
    return <RouteLoader />;
  }

  if (kind === "database" && databaseProject) {
    return (
      <DatabaseProjectDetailView
        project={databaseProject}
        projectId={projectId}
        deployments={databaseDeployments}
      />
    );
  }

  if (kind === "dbcluster" && clusterProject) {
    return <ClusterProjectDetailView project={clusterProject} projectId={projectId} />;
  }

  if (kind === "monolith" && monolithDetail) {
    return (
      <ApplicationProjectDetailView 
        project={monolithDetail.project} 
        releases={monolithDetail.releases} 
        kind="monolith" 
        projectId={projectId} 
        mutate={mutate}
      />
    );
  }

  if (kind === "microservices" && microserviceProject) {
    return (
      <ApplicationProjectDetailView 
        project={microserviceProject} 
        releases={microserviceProject.services} 
        kind="microservices" 
        projectId={projectId} 
        mutate={mutate}
      />
    );
  }

  if (notFound && !loading) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="flex w-full max-w-md flex-col items-center a8s-glass-card rounded-2xl p-8 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-xl a8s-glass-subcard text-muted">
            <FileQuestion className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-xl font-semibold tracking-tight text-content">
            {t("Project not found")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("The project you are looking for does not exist or has been removed.")}
          </p>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Back to Dashboard")}
          </button>
        </motion.div>
      </div>
    );
  }

  if (error && !loading) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="flex w-full max-w-md flex-col items-center a8s-glass-card rounded-2xl p-8 text-center"
        >
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-xl ring-1 ${
              isTransientOutage
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-amber-500/25"
                : "bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-rose-500/25"
            }`}
          >
            {isTransientOutage ? (
              <ServerCrash className="h-7 w-7" />
            ) : (
              <AlertTriangle className="h-7 w-7" />
            )}
          </div>

          {isTransientOutage && (
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/25">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
              {t("Reconnecting automatically in {0}s", [countdown])}
            </span>
          )}

          <h2 className="mt-4 text-xl font-semibold tracking-tight text-content">
            {isTransientOutage
              ? t("Service temporarily unavailable")
              : t("Could not load project")}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-muted">
            {isTransientOutage
              ? t("A platform service is restarting or momentarily unreachable. This page will recover automatically once it is back online.")
              : t(error)}
          </p>

          {isTransientOutage && (
            <div className="mt-4 w-full a8s-glass-subcard rounded-xl px-3.5 py-2 font-mono text-[11px] text-muted">
              {t("Status:")}{" "}{t(error)}
            </div>
          )}

          <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handleManualRetry}
              disabled={retrying}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} />
              {retrying ? t("Checking…") : t("Retry Now")}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="a8s-btn-glass inline-flex items-center justify-center gap-2 px-4 py-2 text-[13px] font-semibold cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("Back to Dashboard")}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return <RouteLoader />;
}
