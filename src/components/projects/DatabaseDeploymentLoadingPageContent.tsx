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

function classifyLogLine(line: string) {
  const lowered = line.toLowerCase();

  // FailedScheduling is often transient while PVCs bind, so treat as warn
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
      style={{
        color: contentColor,
        fontFamily:
          'var(--font-jetbrains-mono), ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
        fontSize: 12,
        lineHeight: 1.6,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
      }}
    >
      {line}
    </div>
  );
}

export function DatabaseDeploymentLoadingPageContent({
  deploymentId,
}: {
  deploymentId: string | null;
}) {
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

  return (
    <section
      className="grid w-full gap-4"
      style={{
        maxWidth: 980,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "start",
        padding: "8px 0 40px",
      }}
    >
      <SetupFlowHeader
        backHref={projectHref}
        title="Deploying database"
        description={
          deployment?.projectName
            ? `Preparing ${deployment.projectName} and waiting for the deployment to become ready.`
            : "Preparing the cloned database deployment and waiting for it to become ready."
        }
        currentStep={3}
        steps={setupSteps}
      />

      {loading ? (
        <div className="grid w-full justify-items-center">
          <div
            className="grid w-full gap-5 rounded-xl border border-(--dashboard-border)"
            style={{
              width: "min(100%, 900px)",
              minHeight: 560,
              padding: "24px",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 8%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 90%, transparent) 22%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            }}
          >
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "minmax(0, 300px) minmax(0, 1fr)",
                alignItems: "start",
              }}
            >
              <div
                className="grid gap-4"
                style={{
                  padding: "20px",
                  borderRadius: borderRadius.xl,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                  minHeight: 360,
                  alignContent: "start",
                }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: borderRadius.circle,
                      background: "var(--dashboard-accent-soft)",
                      color: "var(--dashboard-accent)",
                      flexShrink: 0,
                    }}
                  >
                    <LoaderCircle size={24} className="animate-spin" />
                  </span>

                  <div className="grid gap-1.5">
                    <strong
                      style={{
                        ...typography.bodyStrong,
                        color: "var(--dashboard-text)",
                        fontSize: 18,
                      }}
                    >
                      Deployment in progress
                    </strong>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {deployment?.statusMessage ||
                        "Waiting for the first backend deployment update..."}
                    </span>
                  </div>
                </div>

                {deployment ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {[deployment.projectName, normalizeDatabaseEngineLabel(deployment.engine), `Version ${deployment.version}`].map(
                        (item) => (
                          <span
                            key={item}
                            className="inline-flex min-h-8 items-center justify-center"
                            style={{
                              padding: "0 10px",
                              borderRadius: borderRadius.pill,
                              border: "1px solid var(--dashboard-border)",
                              background:
                                "color-mix(in srgb, var(--dashboard-panel) 90%, transparent)",
                              color: "var(--dashboard-text)",
                              ...typography.caption,
                            }}
                          >
                            {item}
                          </span>
                        ),
                      )}
                    </div>

                    <div
                      className="grid gap-3"
                      style={{
                        padding: "14px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="inline-flex items-center justify-center"
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: borderRadius.circle,
                            border: "1px solid var(--dashboard-border)",
                            background:
                              "color-mix(in srgb, var(--dashboard-panel) 90%, transparent)",
                            overflow: "hidden",
                            flexShrink: 0,
                          }}
                        >
                          {logoSrc ? (
                            <Image
                              src={logoSrc}
                              alt={`${normalizeDatabaseEngineLabel(deployment.engine)} logo`}
                              width={22}
                              height={22}
                              style={{
                                width: 22,
                                height: 22,
                                objectFit: "contain",
                              }}
                            />
                          ) : (
                            <Sparkles size={18} color="var(--dashboard-accent)" />
                          )}
                        </span>

                        <div className="grid gap-0.5">
                          <span
                            style={{
                              ...typography.caption,
                              color: "var(--dashboard-muted)",
                              textTransform: "uppercase",
                              letterSpacing: "0.08em",
                            }}
                          >
                            Current target
                          </span>
                          <strong
                            style={{
                              ...typography.bodyStrong,
                              color: "var(--dashboard-text)",
                            }}
                          >
                            {deployment.projectName}
                          </strong>
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                            Engine
                          </span>
                          <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                            {normalizeDatabaseEngineLabel(deployment.engine)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                            Version
                          </span>
                          <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                            {deployment.version}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                            Namespace
                          </span>
                          <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                            {deployment.namespace}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>

              <div
                className="grid gap-3 rounded-xl border border-(--dashboard-border)"
                style={{
                  padding: "18px 18px 16px",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                  minHeight: 360,
                }}
              >
                <div
                  className="grid gap-1"
                  style={{
                    minHeight: 46,
                    alignContent: "start",
                  }}
                >
                  <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                    Deployment logs
                  </strong>
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                    Backend progress stays here while the deployment is running.
                  </span>
                </div>

                <div
                  ref={logContainerRef}
                  style={{
                    height: 320,
                    minHeight: 320,
                    maxHeight: 320,
                    overflowY: "auto",
                    padding: "12px 14px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "#0f172a",
                  }}
                >
                  {logLines.length > 0
                    ? logLines.map((line, index) => renderLogLine(line, index))
                    : renderLogLine(
                        "Submitting deployment request and waiting for the first backend progress update...",
                        0,
                      )}
                </div>
              </div>
            </div>
          </div>
        </div>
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
                  padding: "12px 14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "#0f172a",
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
                Deployment ready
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
