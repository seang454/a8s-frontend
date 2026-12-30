"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { toProjectSlug } from "@/lib/database-deployment-ui";
import { formatLogTime, savedDeploymentStage } from "@/lib/database-deployment-progress";
import { DatabaseDeploymentProgress } from "@/components/projects/DatabaseDeploymentProgress";
import { useDeploymentLog } from "@/hooks/useDeploymentLog";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import {
  selectDatabaseDeploymentById,
  selectDatabaseDeploymentDetailError,
} from "@/store/selectors/database-deployments-selectors";
import { loadDatabaseDeployment } from "@/store/slices/database-deployments-slice";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function splitLogLines(output: string | null | undefined) {
  return (output || "")
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);
}

function sanitizeStatusMessage(message: string | null | undefined, isClone: boolean) {
  if (!message) return null;

  const technicalKeywords = [
    "statefulset",
    "pvc ",
    "pod ",
    "replicas:",
    "failedscheduling",
    "unbound ",
    "initializing:",
  ];

  const lowered = message.toLowerCase();
  const isTechnical = technicalKeywords.some((kw) => lowered.includes(kw));

  if (isTechnical) {
    if (lowered.includes("failedscheduling") || lowered.includes("unbound")) {
      return "Waiting for infrastructure resources to become available...";
    }
    return isClone
      ? "Database is being initialized for cloning..."
      : "Database resources are being provisioned...";
  }

  return message;
}

export function DatabaseDeploymentLoadingPageContent({
  deploymentId,
  action,
}: {
  deploymentId: string | null;
  action?: string | null;
}) {
  const { t } = useDashboardI18n();
  const isClone = action === "clone";
  const setupSteps = useMemo(
    () =>
      isClone
        ? [
            { number: 1, label: "Database" },
            { number: 2, label: "Configure" },
            { number: 3, label: "Deploy" },
          ]
        : [
            { number: 1, label: "Type" },
            { number: 2, label: "Database" },
            { number: 3, label: "Configure" },
            { number: 4, label: "Review" },
          ],
    [isClone],
  );
  const dispatch = useAppDispatch();
  const router = useRouter();
  const deployment = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentById(state, deploymentId) : null,
  );
  const deploymentError = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentDetailError(state, deploymentId) : null,
  );
  const [phaseError, setPhaseError] = useState<string | null>(null);

  useEffect(() => {
    if (!deploymentId) {
      return;
    }

    let cancelled = false;
    let timeoutId: number | null = null;
    let consecutiveErrors = 0;

    const clearScheduledPoll = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const scheduleNextPoll = (delayMs: number) => {
      clearScheduledPoll();
      timeoutId = window.setTimeout(() => {
        void pollDeployment();
      }, delayMs);
    };

    const pollDeployment = async () => {
      const result = await dispatch(loadDatabaseDeployment(deploymentId, { force: true }));

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        consecutiveErrors += 1;
        if (consecutiveErrors <= 4) {
          scheduleNextPoll(1500);
          return;
        }
        setPhaseError(result.message || "Could not load deployment progress.");
        return;
      }

      consecutiveErrors = 0;
      setPhaseError(null);

      const currentStatus = (result.data.status || "").trim().toUpperCase();
      if (
        currentStatus === "DEPLOYED" ||
        currentStatus === "RUNNING" ||
        currentStatus === "ACTIVE" ||
        currentStatus === "READY"
      ) {
        router.replace(
          `/project/new/success?deploymentId=${encodeURIComponent(result.data.id)}`,
        );
        return;
      }

      if (currentStatus === "FAILED") {
        setPhaseError(
          result.data.statusMessage ||
            "The database deployment did not complete successfully.",
        );
        // the cluster keeps trying, so it can still start
        scheduleNextPoll(10_000);
        return;
      }

      scheduleNextPoll(2000);
    };

    void pollDeployment();

    return () => {
      cancelled = true;
      clearScheduledPoll();
    };
  }, [deploymentId, dispatch, router]);

  const errorMessage = !deploymentId
    ? "Missing deployment id for the loading page."
    : phaseError || (deployment ? null : deploymentError);
  const statusMessage = sanitizeStatusMessage(deployment?.statusMessage, isClone);
  const createdAt = deployment?.createdAt ? new Date(deployment.createdAt) : null;
  const entries = useDeploymentLog([
    ...(createdAt && !Number.isNaN(createdAt.getTime())
      ? [`[${formatLogTime(createdAt)}] A8S saved the settings. Argo CD creates the database from them.`]
      : []),
    ...splitLogLines(deployment?.statusLog || statusMessage),
    ...(errorMessage && errorMessage !== statusMessage ? [errorMessage] : []),
    ...(deployment?.statusReason ? [`Kubernetes: ${deployment.statusReason}`] : []),
  ]);
  const projectHref = deployment ? `/project/${toProjectSlug(deployment.projectName)}` : "/dashboard";
  const running = ["DEPLOYED", "RUNNING", "ACTIVE", "READY"].includes((deployment?.status || "").trim().toUpperCase());
  const title = isClone ? "Cloning database" : "Deploying database";

  return (
    <section className="mx-auto grid w-full max-w-[1080px] content-start gap-5 pb-9 pt-2">
      <SetupFlowHeader
        backHref={projectHref}
        title={title}
        description={t("Set up the database engine, target cluster, credentials, and resources.")}
        currentStep={setupSteps.length}
        steps={setupSteps}
      />

      <DatabaseDeploymentProgress
        projectName={deployment?.projectName ?? ""}
        engine={deployment?.engine ?? ""}
        version={deployment?.version}
        phase={errorMessage ? "error" : running ? "success" : "running"}
        stage={savedDeploymentStage(deployment?.statusMessage)}
        title={errorMessage ? "Deployment failed" : running ? "Deployment completed" : title}
        status={
          errorMessage
            ? "Check the reason below. A8S keeps checking, because the cluster can still fix it by itself."
            : statusMessage || "Waiting for the first backend progress update..."
        }
        error={errorMessage}
        entries={entries}
        footer={
          errorMessage
            ? null
            : "A new database usually needs a few minutes. The page opens by itself when it is ready, and you can leave it meanwhile."
        }
        actions={
          <Link href={projectHref} className="a8s-btn-glass min-h-9 px-4 text-sm no-underline">
            {deployment ? null : <ArrowLeft size={14} aria-hidden="true" />}
            {t(deployment ? "Open project" : "Back to dahboard")}
          </Link>
        }
      />
    </section>
  );
}
