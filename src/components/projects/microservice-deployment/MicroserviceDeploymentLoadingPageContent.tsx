"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import {
  buildJenkinsQueueWsUrl,
  buildJenkinsSseUrl,
  parseStreamMessage,
  resolveJenkinsJobName,
  sanitizeJenkinsConsoleText,
} from "@/lib/monolith-deployment";
import {
  clearMicroserviceDeploymentFailure,
  storeMicroserviceDeploymentFailure,
  storeMicroserviceJenkinsContext,
} from "@/lib/microservice-jenkins-context";
import { clearProjectCanvasStorage } from "@/lib/project-canvas-storage";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { EnterpriseLogViewer, type EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";
import type {
  JenkinsStreamMessage,
  JenkinsWsTokenResponse,
} from "@/types/monolith-deployment";
import { MicroserviceDeploymentReadinessWatcher } from "./MicroserviceDeploymentReadinessWatcher";

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    payload.error.trim().length > 0
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

function sanitizeJenkinsStreamError(detail: string | null | undefined) {
  if (!detail) {
    return "WebSocket stream failed.";
  }

  const trimmed = detail.trim();
  if (!trimmed) {
    return "WebSocket stream failed.";
  }

  if (
    /404\s+not\s+found/i.test(trimmed) ||
    /<!doctype html>/i.test(trimmed) ||
    /<html[\s>]/i.test(trimmed)
  ) {
    return "The deployment log source returned an HTML 404 page instead of a live log stream. Check the queue item, build route, or backend stream configuration.";
  }

  return trimmed;
}

function normalizeJenkinsBuildResult(result: string | null | undefined) {
  const normalized = result?.trim().toUpperCase() || "";
  return normalized || "UNKNOWN";
}

function detectJenkinsBuildFailure(chunk: string | null | undefined) {
  const content = chunk?.trim();
  if (!content) {
    return null;
  }

  const finishedMatch = content.match(
    /Finished:\s*(FAILURE|ABORTED|UNSTABLE|NOT_BUILT)/i,
  );
  if (finishedMatch) {
    return `Jenkins finished with ${finishedMatch[1].toUpperCase()}.`;
  }

  if (/NoSuchMethodError/i.test(content)) {
    return "Jenkins pipeline failed with a NoSuchMethodError.";
  }

  if (/Pipeline error/i.test(content)) {
    return "Jenkins reported a pipeline error.";
  }

  if (/script returned exit code\s+\d+/i.test(content)) {
    return "Jenkins pipeline exited with a non-zero status.";
  }

  if (/BUILD FAILURE/i.test(content)) {
    return "Jenkins reported a build failure.";
  }

  return null;
}

type DeploymentPhase = "queued" | "streaming" | "success" | "error";

function getDeploymentCompletionStorageKey(
  projectId: string | null,
  queueItemId: number | null,
) {
  if (!projectId || queueItemId === null) {
    return null;
  }

  return `a8s-microservice-deployment-complete:${projectId}:${queueItemId}`;
}

function splitLogLines(output: string) {
  return output.split(/\r?\n/);
}

function appendLogChunk(current: string, chunk: string) {
  if (!chunk) {
    return current;
  }

  if (!current) {
    return chunk;
  }

  const currentEndsWithBreak =
    current.endsWith("\n") || current.endsWith("\r");
  const chunkStartsWithBreak =
    chunk.startsWith("\n") || chunk.startsWith("\r");

  if (currentEndsWithBreak || chunkStartsWithBreak) {
    return current + chunk;
  }

  return `${current}\n${chunk}`;
}

function classifyLogLine(line: string) {
  const lowered = line.toLowerCase();

  if (
    lowered.includes("failure") ||
    lowered.includes(" failed") ||
    lowered.includes("[error]") ||
    lowered.includes("error:") ||
    lowered.includes("exception") ||
    lowered.includes("script returned exit code") ||
    lowered.includes("payload too large")
  ) {
    return "error";
  }

  if (
    lowered.includes("warning") ||
    lowered.includes(" warn ")
  ) {
    return "warn";
  }

  if (
    lowered.includes("[success]") ||
    lowered.includes(" success") ||
    lowered.includes(" completed") ||
    lowered.includes("finished with success") ||
    lowered.includes("built successfully") ||
    lowered.includes("pushed successfully")
  ) {
    return "success";
  }

  if (
    lowered.includes("stage") ||
    lowered.includes("[pipeline]") ||
    lowered.includes("[deploy]")
  ) {
    return "stage";
  }

  return "default";
}

function toEnterpriseLogEntries(output: string): EnterpriseLogEntry[] {
  const lines = splitLogLines(output).filter(Boolean);
  return lines.map((line, index) => {
    const match = line.match(/^(\d{2}:\d{2}:\d{2}\s+)(.*)$/);
    const timestamp = match?.[1]?.trim() ?? new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const content = match?.[2] ?? line;
    const kind = classifyLogLine(content);

    const level: EnterpriseLogEntry["level"] =
      kind === "error"
        ? "error"
        : kind === "warn"
          ? "warn"
          : kind === "success"
            ? "success"
            : "info";

    const message = sanitizeLogText(content);

    return {
      id: `microservice-deploy-${index}-${message.slice(0, 30)}`,
      timestamp,
      level,
      message,
    };
  });
}

export function MicroserviceDeploymentLoadingPageContent({
  jenkinsJobName,
  projectId,
  projectName,
  queueItemId,
  repositoryLabel,
}: {
  jenkinsJobName: string | null;
  projectId: string | null;
  projectName: string | null;
  queueItemId: number | null;
  repositoryLabel: string | null;
}) {
  const router = useRouter();
  const wsStreamRef = useRef<WebSocket | null>(null);
  const sseStreamRef = useRef<EventSource | null>(null);
  const streamLogContainerRef = useRef<HTMLDivElement | null>(null);
  const streamDoneRef = useRef(false);
  const streamFailureHintRef = useRef<string | null>(null);
  const sseFallbackStartedRef = useRef(false);
  const startedRef = useRef(false);
  const redirectTimeoutRef = useRef<number | null>(null);

  const resolvedProjectName = projectName?.trim() || "Microservice workspace";
  const resolvedJobName = resolveJenkinsJobName(
    jenkinsJobName || "deploy-microservices",
  );
  const resolvedQueueItemId = queueItemId;
  const hasRequiredDeploymentContext = Boolean(
    projectId && projectName && resolvedQueueItemId !== null,
  );
  const missingContextMessage =
    "Project id, project name, or deployment queue item is missing.";
  const deploymentCompletionStorageKey = getDeploymentCompletionStorageKey(
    projectId,
    resolvedQueueItemId,
  );

  const [phase, setPhase] = useState<DeploymentPhase>("queued");
  const [message, setMessage] = useState(
    `Deployment queued for ${resolvedProjectName}.`,
  );
  const [streamStatus, setStreamStatus] = useState(
    resolvedQueueItemId
      ? `Deployment queued. Waiting for the build to start...`
      : "Waiting for the deployment queue item...",
  );
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamOutput, setStreamOutput] = useState("");
  const [initialProjectCheckDone, setInitialProjectCheckDone] = useState(false);
  const [recoveryPollingActive, setRecoveryPollingActive] = useState(false);
  const [buildCompletedForQueue, setBuildCompletedForQueue] = useState(() => {
    if (typeof window === "undefined" || !deploymentCompletionStorageKey) {
      return false;
    }

    return (
      window.sessionStorage.getItem(deploymentCompletionStorageKey) === "true"
    );
  });
  const [, setCurrentBuildNumber] = useState<number | null>(null);
  const [, setCurrentQueueItem] = useState<number | null>(resolvedQueueItemId);
  const [, setCurrentStreamJobName] = useState<string | null>(resolvedJobName);

  useEffect(() => {
    if (!projectId) {
      return;
    }

    storeMicroserviceJenkinsContext({
      projectId,
      jenkinsJobName: resolvedJobName,
      queueItemId: resolvedQueueItemId,
    });
  }, [projectId, resolvedJobName, resolvedQueueItemId]);

  const initialProjectCheckSettled =
    !projectId || !projectName || initialProjectCheckDone;
  const deploymentCompletionChecked = typeof window !== "undefined";

  const markBuildCompletedForQueue = useCallback(() => {
    setBuildCompletedForQueue(true);

    if (
      typeof window !== "undefined" &&
      deploymentCompletionStorageKey
    ) {
      window.sessionStorage.setItem(deploymentCompletionStorageKey, "true");
    }
  }, [deploymentCompletionStorageKey]);

  const notePotentialBuildFailure = useCallback(
    (chunk: string | null | undefined) => {
      const hint = detectJenkinsBuildFailure(chunk);
      if (hint && !streamFailureHintRef.current) {
        streamFailureHintRef.current = hint;
      }
    },
    [],
  );

  const handleEarlyStreamDisconnect = useCallback(() => {
    setRecoveryPollingActive(true);
    setPhase("streaming");
    setStreamError(null);
    setMessage("Live deployment stream disconnected.");
    setStreamStatus(
      "The live log stream disconnected before Jenkins exposed a build number. The deployment may still be starting, so we’re checking project readiness in the background.",
    );
  }, []);

  const handleBuildStreamDone = useCallback(
    (streamMessage: JenkinsStreamMessage | null) => {
      if (typeof streamMessage?.build === "number") {
        setCurrentBuildNumber(streamMessage.build);
      }

      streamDoneRef.current = true;
      const buildResult = normalizeJenkinsBuildResult(streamMessage?.result);
      const failureHint = streamFailureHintRef.current;
      const buildFailed =
        buildResult !== "SUCCESS" &&
        (buildResult !== "UNKNOWN" || Boolean(failureHint));

      if (buildFailed) {
        markBuildCompletedForQueue();
        storeMicroserviceDeploymentFailure({
          projectId,
          jenkinsJobName: resolvedJobName,
          queueItemId: resolvedQueueItemId,
          message: failureHint || `Jenkins finished with ${buildResult}.`,
        });
        setPhase("error");
        setMessage(`Build failed for ${resolvedProjectName}.`);
        setStreamError(
          sanitizeJenkinsStreamError(
            failureHint || `Jenkins finished with ${buildResult}.`,
          ),
        );
        setStreamStatus("Build failed.");
        return;
      }

      clearMicroserviceDeploymentFailure(projectId);
      markBuildCompletedForQueue();
      setPhase("success");
      setMessage(
        `Build finished for ${resolvedProjectName}. Waiting for services to become ready...`,
      );
      setStreamError(null);
      setStreamStatus(
        "Build finished. Waiting for deployed services to become ready.",
      );
    },
    [
      markBuildCompletedForQueue,
      projectId,
      resolvedJobName,
      resolvedProjectName,
      resolvedQueueItemId,
    ],
  );

  const redirectToSuccessPage = useCallback((
    currentProjectId: string,
    currentProjectName: string,
    currentRepositoryLabel: string | null,
  ) => {
    clearProjectCanvasStorage();
    redirectTimeoutRef.current = window.setTimeout(() => {
      const nextUrl = new URL(
        "/project/new/success",
        window.location.origin,
      );
      nextUrl.searchParams.set("architecture", "microservices");
      nextUrl.searchParams.set("projectId", currentProjectId);
      nextUrl.searchParams.set("projectName", currentProjectName);
      if (currentRepositoryLabel) {
        nextUrl.searchParams.set("repository", currentRepositoryLabel);
      }
      router.replace(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
    }, 900);
  }, [router]);

  useEffect(() => {
    if (!streamLogContainerRef.current) {
      return;
    }

    streamLogContainerRef.current.scrollTop =
      streamLogContainerRef.current.scrollHeight;
  }, [streamOutput]);

  useEffect(() => {
    return () => {
      if (wsStreamRef.current) {
        wsStreamRef.current.close(1000, "Page cleanup");
        wsStreamRef.current = null;
      }
      if (sseStreamRef.current) {
        sseStreamRef.current.close();
        sseStreamRef.current = null;
      }
      if (redirectTimeoutRef.current) {
        window.clearTimeout(redirectTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      !deploymentCompletionChecked ||
      !initialProjectCheckSettled ||
      !hasRequiredDeploymentContext ||
      resolvedQueueItemId === null
    ) {
      return;
    }

    const currentJobName = resolvedJobName;
    const currentQueueItemId = resolvedQueueItemId;

    if (startedRef.current) {
      return;
    }
    startedRef.current = true;

    async function resolveJenkinsWsToken() {
      const response = await fetch("/api/jenkins/ws-token", {
        method: "GET",
        cache: "no-store",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as JenkinsWsTokenResponse | null;

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            payload,
            "Could not authorize the live deployment stream. Please sign in again.",
          ),
        );
      }

      const token = payload?.token?.trim();
      const wsBaseUrl = payload?.wsBaseUrl?.trim();
      if (!token || !wsBaseUrl) {
        throw new Error("Deployment stream credentials are missing.");
      }

      return { token, wsBaseUrl };
    }

    function startSseFallbackStream(jobName: string, buildNumber: number) {
      if (typeof window === "undefined" || sseStreamRef.current) {
        return;
      }

      const eventSource = new EventSource(
        buildJenkinsSseUrl(jobName, buildNumber),
      );
      sseStreamRef.current = eventSource;
      setPhase("streaming");
      setStreamError(null);
      setStreamStatus(
        `Connection interrupted. Continuing with fallback streaming for build...`,
      );

      eventSource.addEventListener("open", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.build === "number") {
          setCurrentBuildNumber(message.build);
        }
        if (typeof message?.job === "string" && message.job.trim()) {
          setCurrentStreamJobName(message.job.trim());
        }
      });

      eventSource.addEventListener("log", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (message?.chunk) {
          notePotentialBuildFailure(message.chunk);
          setStreamOutput((current) => appendLogChunk(current, message.chunk!)); // ← add !
        }
      });

      eventSource.addEventListener("queued", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.queueItemId === "number") {
          setCurrentQueueItem(message.queueItemId);
        }
        if (message?.message) {
          setStreamStatus(message.message);
        }
      });

      eventSource.addEventListener("done", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        handleBuildStreamDone(message);
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      });

      eventSource.addEventListener("error", () => {
        if (streamDoneRef.current) {
          if (sseStreamRef.current === eventSource) {
            eventSource.close();
            sseStreamRef.current = null;
          }
          return;
        }

        setPhase("error");
        setMessage("Live deployment streaming failed.");
        setStreamError("Fallback stream failed. Please try the deployment again.");
        setStreamStatus("Stream failed.");
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      });
    }

    async function startQueueLogStreaming(jobName: string, queueId: number) {
      setCurrentBuildNumber(null);
      setCurrentQueueItem(queueId);
      setCurrentStreamJobName(jobName);
      setPhase("queued");
      setStreamError(null);
      setStreamOutput("");
      streamFailureHintRef.current = null;
      setStreamStatus(
        `Deployment queued. Waiting for the build to start...`,
      );

      let streamToken: string;
      let wsBaseUrl: string;
      try {
        const streamAuth = await resolveJenkinsWsToken();
        streamToken = streamAuth.token;
        wsBaseUrl = streamAuth.wsBaseUrl;
      } catch (error) {
        setPhase("error");
        setMessage("Could not open live deployment logs.");
        setStreamError(
          error instanceof Error
            ? error.message
            : "Could not resolve deployment stream credentials.",
        );
        setStreamStatus("Stream failed.");
        return;
      }

      const socket = new WebSocket(
        buildJenkinsQueueWsUrl(wsBaseUrl, jobName, queueId, streamToken),
      );
      wsStreamRef.current = socket;
      let activeBuildNumber: number | null = null;

      socket.onmessage = (event: MessageEvent<string>) => {
        const message = parseStreamMessage(
          event.data,
        ) as JenkinsStreamMessage | null;

        if (!message) {
          const sanitizedChunk = sanitizeJenkinsConsoleText(event.data);
          notePotentialBuildFailure(sanitizedChunk);
          setStreamOutput((current) =>
            appendLogChunk(current, sanitizedChunk),
          );
          return;
        }

        switch (message.type) {
          case "queued":
            if (typeof message.queueItemId === "number") {
              setCurrentQueueItem(message.queueItemId);
            }
            setPhase("queued");
            setStreamStatus(
              message.message || "Still waiting in the deployment queue...",
            );
            return;
          case "open":
            if (typeof message.build === "number") {
              activeBuildNumber = message.build;
              setCurrentBuildNumber(message.build);
              setPhase("streaming");
              setStreamStatus(`Streaming build...`);
            } else {
              setPhase("streaming");
              setStreamStatus("Streaming deployment logs...");
            }
            if (typeof message.job === "string" && message.job.trim()) {
              setCurrentStreamJobName(message.job.trim());
            }
            return;
          case "log":
          if (message.chunk) {
            notePotentialBuildFailure(message.chunk);
            setStreamOutput((current) =>
              appendLogChunk(current, message.chunk!), 
            );
          }
          return;
          case "heartbeat":
            setPhase("streaming");
            setStreamStatus(
              activeBuildNumber
                ? `Streaming build...`
                : "Streaming deployment logs...",
            );
            return;
          case "done":
            handleBuildStreamDone(message);
            if (wsStreamRef.current === socket) {
              wsStreamRef.current = null;
            }
            socket.close(1000, "Log stream completed");
            return;
          case "error":
            streamDoneRef.current = true;
            setPhase("error");
            setMessage("Live deployment streaming failed.");
            setStreamError(
              sanitizeJenkinsStreamError(
                message.detail || message.message || "WebSocket stream failed.",
              ),
            );
            setStreamStatus("Stream failed.");
            if (wsStreamRef.current === socket) {
              wsStreamRef.current = null;
            }
            socket.close(1000, "Log stream failed");
            return;
          default:
            return;
        }
      };

      socket.onerror = () => {
        if (streamDoneRef.current) {
          return;
        }

        if (activeBuildNumber && !sseFallbackStartedRef.current) {
          sseFallbackStartedRef.current = true;
          startSseFallbackStream(jobName, activeBuildNumber);
          return;
        }

        handleEarlyStreamDisconnect();
      };

      socket.onclose = () => {
        if (wsStreamRef.current === socket) {
          wsStreamRef.current = null;
        }

        if (streamDoneRef.current || sseStreamRef.current) {
          return;
        }

        if (activeBuildNumber && !sseFallbackStartedRef.current) {
          sseFallbackStartedRef.current = true;
          startSseFallbackStream(jobName, activeBuildNumber);
          return;
        }

        handleEarlyStreamDisconnect();
      };
    }

    void startQueueLogStreaming(currentJobName, currentQueueItemId);
  }, [
    deploymentCompletionChecked,
    handleBuildStreamDone,
    handleEarlyStreamDisconnect,
    initialProjectCheckSettled,
    hasRequiredDeploymentContext,
    markBuildCompletedForQueue,
    notePotentialBuildFailure,
    resolvedJobName,
    resolvedProjectName,
    resolvedQueueItemId,
  ]);

  const handleInitialCheckSettled = useCallback(() => {
    setInitialProjectCheckDone(true);
  }, []);

  const handleProjectReady = useCallback((
    currentProjectId: string,
    currentProjectName: string,
    currentRepositoryLabel: string | null,
  ) => {
    streamDoneRef.current = true;
    clearMicroserviceDeploymentFailure(currentProjectId);
    markBuildCompletedForQueue();
    setRecoveryPollingActive(false);
    setPhase("success");
    setStreamError(null);
    setMessage(`Deployment finished for ${currentProjectName}. Redirecting...`);
    setStreamStatus("Deployment is ready. Opening the summary page...");
    redirectToSuccessPage(
      currentProjectId,
      currentProjectName,
      currentRepositoryLabel,
    );
  }, [markBuildCompletedForQueue, redirectToSuccessPage]);

  const handleReadinessPending = useCallback((readinessMessage: string) => {
    setStreamStatus(readinessMessage);
  }, []);

  const handleReadinessTimeout = useCallback(() => {
    setStreamError(null);
    setMessage("Services are still starting.");
    setStreamStatus(
      "The build finished, but the deployment is still becoming ready. You can keep this page open or check the project status later.",
    );
  }, []);

  const effectivePhase: DeploymentPhase = hasRequiredDeploymentContext
    ? phase
    : "error";
  const effectiveStreamStatus = hasRequiredDeploymentContext
    ? streamStatus
    : "Deployment log stream could not start.";
  const effectiveStreamError = hasRequiredDeploymentContext
    ? streamError
    : missingContextMessage;
  const isBusy =
    effectivePhase === "queued" ||
    effectivePhase === "streaming" ||
    effectivePhase === "success";
  const statusTitle =
    effectivePhase === "error"
      ? "Deployment issue"
      : effectivePhase === "success"
        ? "Finalizing deployment"
        : "Deploying project";

  return (
    <section
      className="grid w-full"
      style={{
        minHeight: "calc(100vh - 150px)",
        alignContent: "center",
      }}
    >
      <MicroserviceDeploymentReadinessWatcher
        allowRecoveryPolling={recoveryPollingActive}
        enabled={deploymentCompletionChecked}
        buildCompletedForQueue={buildCompletedForQueue}
        phase={phase}
        projectId={projectId}
        projectName={projectName}
        repositoryLabel={repositoryLabel}
        onInitialCheckSettled={handleInitialCheckSettled}
        onProjectReady={handleProjectReady}
        onReadinessPending={handleReadinessPending}
        onReadinessTimeout={handleReadinessTimeout}
      />
      <article
        className="grid w-full gap-5 rounded-xl border border-(--dashboard-border)"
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
            className="inline-flex items-center justify-center gap-2 rounded-(--radius-pill) border border-(--dashboard-border)"
            style={{
              minHeight: 34,
              padding: "0 12px",
              background:
                "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
              color:
                effectivePhase === "error"
                  ? "#f87171"
                  : "var(--dashboard-accent)",
            }}
          >
            {effectivePhase === "error" ? (
              <AlertTriangle size={14} />
            ) : (
              <Sparkles size={14} />
            )}
            {statusTitle}
          </span>

          <div className="grid gap-2 justify-items-center">
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 60,
                height: 60,
                borderRadius: borderRadius.circle,
                background:
                  effectivePhase === "error"
                    ? "color-mix(in srgb, #ef4444 18%, var(--dashboard-panel) 82%)"
                    : "var(--dashboard-accent-soft)",
                color:
                  effectivePhase === "error"
                    ? "#f87171"
                    : "var(--dashboard-accent)",
              }}
            >
              {effectivePhase === "error" ? (
                <AlertTriangle size={26} />
              ) : isBusy ? (
                <LoaderCircle size={26} className="animate-spin" />
              ) : (
                <CheckCircle2 size={26} />
              )}
            </span>

            <div className="grid gap-1.5">
              <h1
                style={{
                  ...typography.title,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(32px, 4vw, 48px)",
                }}
              >
                {statusTitle}
              </h1>
              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {effectiveStreamStatus}
              </p>
            </div>
          </div>

          <div
            className="flex items-center justify-center gap-2 flex-wrap"
            style={{
              color: "var(--dashboard-muted)",
              ...typography.bodySm,
            }}
          >
            {/* <span>{resolvedProjectName}</span> */}
            {repositoryLabel ? (
              <>
                <span>·</span>
                <span>{repositoryLabel}</span>
              </>
            ) : null}
          </div>
        </div>

        <div
          className="grid gap-3"
          style={{
            paddingTop: 6,
            borderTop: "1px solid var(--dashboard-border-soft)",
          }}
        >
          {effectiveStreamError ? (
            <div
              className="grid gap-1 rounded-lg border"
              style={{
                padding: "10px 12px",
                borderColor:
                  "color-mix(in srgb, #ef4444 28%, var(--dashboard-border) 72%)",
                background:
                  "color-mix(in srgb, #7f1d1d 10%, var(--dashboard-panel) 90%)",
              }}
            >
              <strong style={{ ...typography.bodyStrong, color: "#fca5a5" }}>
                Deployment update
              </strong>
              <span style={{ ...typography.bodySm, color: "#fecaca" }}>
                {effectiveStreamError}
              </span>
            </div>
          ) : null}

          <div
            className="flex items-center justify-between gap-3 flex-wrap"
            style={{
              padding: "0 2px",
            }}
          >
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              Live console
            </span>
          </div>

          <div
            ref={streamLogContainerRef}
            className="overflow-hidden rounded-lg border border-(--dashboard-border)"
            style={{
              height: 360,
              margin: 0,
            }}
          >
            {streamOutput ? (
              <EnterpriseLogViewer
                entries={toEnterpriseLogEntries(streamOutput)}
                height={360}
                showSource={false}
                showTimestamps
                wrapText
              />
            ) : (
              <div
                className="grid h-full place-items-center opacity-60"
                style={{
                  background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
                  color: "var(--dashboard-text)",
                  fontFamily:
                    "ui-monospace, SFMono-Regular, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace",
                  fontSize: 13,
                }}
              >
                Waiting for the first deployment log line...
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            href="/project"
            className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
            style={{
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              // color: "var(--dashboard-text)",
              ...typography.bodySm,
            }}
          >
            <ArrowLeft size={16} />
            Back to dahboard
          </Link>

          <span
            style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
          >
            {message}
          </span>
        </div>
      </article>
    </section>
  );
}
