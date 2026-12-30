"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import {
  selectDatabaseDeploymentById,
  selectDatabaseDeploymentDetailError,
  selectDatabaseDeploymentDetailLoading,
} from "@/store/selectors/database-deployments-selectors";
import { loadDatabaseDeployment } from "@/store/slices/database-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { EnterpriseLogViewer, type EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";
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

function classifyLogLine(line: string) {
  const lowered = line.toLowerCase();

  if (
    lowered.includes("failedscheduling") || 
    lowered.includes("failedattachvolume") ||
    lowered.includes("failedbinding")
  ) {
    return "warn";
  }

  if (
    lowered.includes(" error ") ||
    lowered.startsWith("error") ||
    lowered.includes(" failed") ||
    lowered.includes("exception")
  ) {
    return "error";
  }
  if (lowered.includes(" warn ") || lowered.startsWith("warn")) {
    return "warn";
  }
  if (
    lowered.includes(" success") ||
    lowered.includes(" completed") ||
    lowered.includes(" finished") ||
    lowered.includes("ready")
  ) {
    return "success";
  }
  if (lowered.includes("stage") || lowered.includes("[pipeline]")) {
    return "stage";
  }
  return "default";
}

function mapLogKindToLevel(kind: ReturnType<typeof classifyLogLine>): EnterpriseLogEntry["level"] {
  switch (kind) {
    case "error":
      return "error";
    case "warn":
      return "warn";
    case "success":
      return "success";
    default:
      return "info";
  }
}

function toEnterpriseLogEntries(lines: string[]): EnterpriseLogEntry[] {
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return lines.map((line, index) => {
    const message = sanitizeLogText(line);
    return {
      id: `database-deploy-${index}-${message}`,
      timestamp,
      level: mapLogKindToLevel(classifyLogLine(message)),
      message,
    };
  });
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
    () => [
      { number: 1, label: "Database" },
      { number: 2, label: "Configure" },
      { number: 3, label: "Deploy" },
    ],
    [],
  );
  const dispatch = useAppDispatch();
  const router = useRouter();
  const deployment = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentById(state, deploymentId) : null,
  );
  const deploymentLoading = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentDetailLoading(state, deploymentId) : false,
  );
  const deploymentError = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentDetailError(state, deploymentId) : null,
  );
  const [phaseError, setPhaseError] = useState<string | null>(null);

  const logLines = useMemo(
    () =>
      splitLogLines(
        deployment?.statusLog ||
          [t(deployment?.statusMessage), deployment?.statusReason].filter(Boolean).join(" · "),
      ),
    [deployment?.statusLog, deployment?.statusMessage, deployment?.statusReason, t],
  );
  const logEntries = useMemo(() => toEnterpriseLogEntries(logLines), [logLines]);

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

  const currentStatus = (deployment?.status || "").trim().toUpperCase();
  const errorMessage =
    !deploymentId
      ? "Missing deployment id for the loading page."
      : phaseError || deploymentError;
  const loading = Boolean(deploymentId) && !errorMessage && (
    deploymentLoading ||
    !deployment ||
    (currentStatus !== "DEPLOYED" && currentStatus !== "FAILED")
  );
  const projectHref = deployment
    ? `/project/${toProjectSlug(deployment.projectName)}`
    : "/dashboard";
  const logoSrc = resolveDatabaseEngineLogoSrc(deployment?.engine);
  const statusTitle = isClone ? "Cloning database" : "Deploying database";

  return (
    <section
      className="grid w-full gap-6"
      style={{
        maxWidth: 1040,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "start",
        padding: "12px 0 40px",
      }}
    >
      <SetupFlowHeader
        backHref={projectHref}
        title={statusTitle}
        description={
          deployment?.projectName
            ? t("Preparing {0} and waiting for the {1} to become ready.", [deployment.projectName, isClone ? "cloning" : "deployment"])
            : t("Preparing the {0} database deployment and waiting for it to become ready.", [isClone ? "cloned" : "new"])
        }
        currentStep={3}
        steps={setupSteps}
      />

      {loading ? (
        <article
          className="a8s-glass-card grid w-full gap-5 rounded-2xl"
          style={{
            width: "min(100%, 860px)",
            margin: "0 auto",
            padding: "24px",
          }}
        >
          <div className="grid justify-items-center gap-4 text-center">
             <span
              className="a8s-glass-tray inline-flex items-center justify-center gap-2 rounded-xl"
              style={{
                minHeight: 34,
                padding: "0 12px",
                color: "var(--dashboard-accent)",
              }}
            >
              <Sparkles size={14} />
              {isClone ? t("Cloning in progress") : t("Deployment in progress")}
            </span>

            <div className="grid gap-2 justify-items-center">
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: borderRadius.circle,
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                }}
              >
                <LoaderCircle size={26} className="animate-spin" />
              </span>

              <div className="grid gap-1.5">
                <h1
                  style={{
                    ...typography.title,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(32px, 4vw, 42px)",
                  }}
                >
                  {isClone ? t("Cloning in progress") : t("Deployment in progress")}
                </h1>
                <p
                  style={{
                    ...typography.body,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 600,
                    lineHeight: 1.5,
                  }}
                >
                  {t(sanitizeStatusMessage(deployment?.statusMessage, isClone)) || t("Waiting for the first backend progress update...")}
                </p>
              </div>
            </div>

            {deployment ? (
              <div
                className="flex items-center justify-center gap-2 flex-wrap"
                style={{
                  color: "var(--dashboard-muted)",
                  ...typography.bodySm,
                }}
              >
                <div className="a8s-glass-tray flex items-center gap-2 px-3 py-1 rounded-xl">
                  {logoSrc && (
                    <Image
                      src={logoSrc}
                      alt={deployment.engine}
                      width={16}
                      height={16}
                      style={{ objectFit: "contain" }}
                    />
                  )}
                  <span>{t(normalizeDatabaseEngineLabel(deployment.engine))}</span>
                </div>
                <span>·</span>
                <span>{deployment.projectName}</span>
                <span>·</span>
                <span>{t("Version")}{" "}{deployment.version}</span>
              </div>
            ) : null}
          </div>

          <div
            className="grid gap-3"
            style={{
              paddingTop: 6,
              borderTop: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="grid gap-1">
                <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  {t("Deployment logs")}
                </strong>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                  {t("Streaming real-time progress from the deployment engine.")}
                </span>
              </div>
            </div>

            <div
              className="m-0 rounded-xl"
              style={{
                height: 320,
              }}
            >
              {logEntries.length > 0 ? (
                <EnterpriseLogViewer
                  entries={logEntries}
                  height={320}
                  showSource={false}
                  showTimestamps
                  wrapText
                />
              ) : (
                <div
                  className="grid h-full place-items-center rounded-xl border border-(--app-border) px-3 py-2 font-mono"
                  style={{
                    background: "#090b0e",
                    color: "#cbd5e1",
                    fontSize: 15,
                  }}
                >
                  {t("Waiting for log output...")}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center pt-4 border-t border-(--dashboard-border-soft)">
              <Link
                href="/project"
                className="a8s-btn-glass min-h-9 px-3.5 no-underline"
                style={{
                  ...typography.bodySm,
                }}
              >
                <ArrowLeft size={16} />
                {t("Back to dahboard")}
              </Link>
            </div>
          </div>
        </article>
      ) : null}

      {errorMessage ? (
        <div className="grid w-full gap-5 justify-items-center">
          <div
            className="a8s-glass-card grid w-full gap-3 rounded-2xl ring-1 ring-rose-500/25"
            style={{
              width: "min(100%, 760px)",
              padding: "24px 22px",
              textAlign: "center",
            }}
          >
            <span
              className="inline-flex items-center justify-center justify-self-center"
              style={{
                width: 58,
                height: 58,
                borderRadius: borderRadius.circle,
                background: "rgb(225 29 72 / 0.14)",
                color: "#e11d48",
              }}
            >
              <AlertTriangle size={24} />
            </span>
            <div className="grid gap-1.5">
              <h1
                style={{
                  ...typography.subtitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                }}
              >
                {t("Deployment failed")}
              </h1>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {t(errorMessage)}
              </p>
            </div>
          </div>

          {logLines.length > 0 ? (
            <div
              className="a8s-glass-card grid gap-3 rounded-2xl"
              style={{
                width: "min(100%, 760px)",
                padding: "18px 18px 16px",
              }}
            >
              <div className="grid gap-1">
                <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  {t("Deployment logs")}
                </strong>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                  {t("Review the latest backend output for the failure details.")}
                </span>
              </div>

              <EnterpriseLogViewer
                entries={logEntries}
                height={260}
                showSource={false}
                showTimestamps
                wrapText
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href={projectHref}
              className="a8s-btn-glass min-h-9 px-4 no-underline"
              style={{
                ...typography.button,
              }}
            >
              <ArrowLeft size={16} />
              {t("Back to project")}
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && !errorMessage && deployment && currentStatus === "DEPLOYED" ? (
        <div className="grid w-full justify-items-center gap-4">
          <div
            className="a8s-glass-card grid justify-items-center gap-3 rounded-2xl"
            style={{
              width: "min(100%, 480px)",
              padding: "28px 24px",
              textAlign: "center",
            }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 58,
                height: 58,
                borderRadius: borderRadius.circle,
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
              }}
            >
              {logoSrc ? (
                <Image
                  src={logoSrc}
                  alt={`${normalizeDatabaseEngineLabel(deployment.engine)} logo`}
                  width={28}
                  height={28}
                  style={{ width: 28, height: 28, objectFit: "contain" }}
                />
              ) : (
                <CheckCircle2 size={24} />
              )}
            </span>
            <div className="grid gap-1.5">
              <h1
                style={{
                  ...typography.subtitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                }}
              >
                {isClone ? t("Cloning ready") : t("Deployment ready")}
              </h1>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {t("Wrapping up the deployment and opening the success page.")}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
