"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Sparkles,
  Home,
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

  if (lowered.includes("failedscheduling")) {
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

function renderLogLine(line: string, index: number) {
  const kind = classifyLogLine(line);
  const contentColor =
    kind === "error"
      ? "#fca5a5"
      : kind === "warn"
        ? "#fcd34d"
        : kind === "success"
          ? "#6ee7b7"
          : kind === "stage"
            ? "#93c5fd"
            : "#e2e8f0";

  return (
    <div
      key={`${index}-${line}`}
      className="group flex gap-3 px-3 py-1 transition-colors hover:bg-white/[0.04]"
      style={{
        fontFamily:
          'var(--font-jetbrains-mono), ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      <span
        className="shrink-0 select-none opacity-40 group-hover:opacity-70"
        style={{
          color: "var(--dashboard-text)",
          width: 70,
          fontSize: 11,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>

      <span
        className="shrink-0 font-bold"
        style={{
          color: contentColor,
          width: 12,
          textAlign: "center",
        }}
      >
        {kind === "error" ? "E" : kind === "warn" ? "W" : kind === "success" ? "S" : "I"}
      </span>

      <span
        className="min-w-0 flex-1 break-words"
        style={{
          color: contentColor,
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
        }}
      >
        {line}
      </span>
    </div>
  );
}

export function DatabaseDeploymentLoadingPageContent({
  deploymentId,
  action,
}: {
  deploymentId: string | null;
  action?: string | null;
}) {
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
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const [phaseError, setPhaseError] = useState<string | null>(null);

  const logLines = useMemo(
    () => splitLogLines(deployment?.statusLog || deployment?.statusMessage),
    [deployment?.statusLog, deployment?.statusMessage],
  );

  useEffect(() => {
    if (!logContainerRef.current) {
      return;
    }

    logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
  }, [logLines]);

  useEffect(() => {
    if (!deploymentId) {
      return;
    }

    let cancelled = false;
    let timeoutId: number | null = null;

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
        setPhaseError(result.message || "Could not load deployment progress.");
        return;
      }

      setPhaseError(null);

      const currentStatus = (result.data.status || "").trim().toUpperCase();
      if (currentStatus === "DEPLOYED") {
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
            ? `Preparing ${deployment.projectName} and waiting for the ${isClone ? "cloning" : "deployment"} to become ready.`
            : `Preparing the ${isClone ? "cloned" : "new"} database deployment and waiting for it to become ready.`
        }
        currentStep={3}
        steps={setupSteps}
      />

      {loading ? (
        <article
          className="grid w-full gap-5 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            width: "min(100%, 860px)",
            margin: "0 auto",
            padding: "24px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          }}
        >
          <div className="grid justify-items-center gap-4 text-center">
             <span
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-(--dashboard-border)"
              style={{
                minHeight: 34,
                padding: "0 12px",
                background:
                  "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                color: "var(--dashboard-accent)",
              }}
            >
              <Sparkles size={14} />
              {isClone ? "Cloning in progress" : "Deployment in progress"}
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
                  {isClone ? "Cloning in progress" : "Deployment in progress"}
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
                  {sanitizeStatusMessage(deployment?.statusMessage, isClone) || "Waiting for the first backend progress update..."}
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
                <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-(--dashboard-border) bg-white/5">
                  {logoSrc && (
                    <Image
                      src={logoSrc}
                      alt={deployment.engine}
                      width={16}
                      height={16}
                      style={{ objectFit: "contain" }}
                    />
                  )}
                  <span>{normalizeDatabaseEngineLabel(deployment.engine)}</span>
                </div>
                <span>·</span>
                <span>{deployment.projectName}</span>
                <span>·</span>
                <span>Version {deployment.version}</span>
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
                  Deployment logs
                </strong>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                  Streaming real-time progress from the deployment engine.
                </span>
              </div>
            </div>

            <div
              ref={logContainerRef}
              className="m-0 overflow-auto rounded-[var(--radius-lg)] border border-(--dashboard-border)"
              style={{
                height: 320,
                padding: "12px 0",
                background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
                boxShadow: "inset 0 1px 0 color-mix(in srgb, #ffffff 6%, transparent)",
              }}
            >
              {logLines.length > 0
                ? logLines.map((line, index) => renderLogLine(line, index))
                : (
                  <div className="px-3 py-2 opacity-40 italic" style={{ fontSize: 13, color: "var(--dashboard-text)" }}>
                    Waiting for log output...
                  </div>
                )}
            </div>

            <div className="flex items-center justify-center pt-4 border-t border-(--dashboard-border-soft)">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-(--dashboard-border) bg-white/5 hover:bg-white/10 transition-colors text-(--dashboard-text)"
                title="Go to Dashboard"
              >
                <Home size={18} />
              </Link>
            </div>
          </div>
        </article>
      ) : null}

      {errorMessage ? (
        <div className="grid w-full gap-5 justify-items-center">
          <div
            className="grid w-full gap-3 rounded-xl border border-(--dashboard-border)"
            style={{
              width: "min(100%, 760px)",
              padding: "24px 22px",
              textAlign: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            }}
          >
            <span
              className="inline-flex items-center justify-center justify-self-center"
              style={{
                width: 58,
                height: 58,
                borderRadius: borderRadius.circle,
                background: "rgb(239 68 68 / 0.14)",
                color: "#fca5a5",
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
                Deployment failed
              </h1>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {errorMessage}
              </p>
            </div>
          </div>

          {logLines.length > 0 ? (
            <div
              className="grid gap-3 rounded-xl border border-(--dashboard-border)"
              style={{
                width: "min(100%, 760px)",
                padding: "18px 18px 16px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              }}
            >
              <div className="grid gap-1">
                <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  Deployment logs
                </strong>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                  Review the latest backend output for the failure details.
                </span>
              </div>

              <div
                style={{
                  maxHeight: 260,
                  overflowY: "auto",
                  padding: "12px 0",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
                }}
              >
                {logLines.map((line, index) => renderLogLine(line, index))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href={projectHref}
              className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                color: "var(--dashboard-text)",
                ...typography.button,
              }}
            >
              <ArrowLeft size={16} />
              Back to project
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && !errorMessage && deployment && currentStatus === "DEPLOYED" ? (
        <div className="grid w-full justify-items-center gap-4">
          <div
            className="grid justify-items-center gap-3 rounded-xl border border-(--dashboard-border)"
            style={{
              width: "min(100%, 480px)",
              padding: "28px 24px",
              textAlign: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 12%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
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
                {isClone ? "Cloning ready" : "Deployment ready"}
              </h1>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                Wrapping up the deployment and opening the success page.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
