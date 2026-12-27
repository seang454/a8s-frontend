"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  GitBranch,
  Layers,
  LoaderCircle,
  Search,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  buildJenkinsQueueSseUrl,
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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

type ChildBuildDescriptor = {
  key: string;
  job: string;
  buildNumber: number;
  serviceName: string | null;
  status: "running" | "success" | "failed";
};

type ChildLogState = {
  output: string;
  serviceName: string | null;
  status: "running" | "success" | "failed";
  completed: boolean;
  error: string | null;
};

function parseChildBuildsFromOrchestratorLog(output: string): ChildBuildDescriptor[] {
  if (!output) {
    return [];
  }

  const byKey = new Map<string, ChildBuildDescriptor>();

  // 1. Detect child builds as soon as Jenkins starts them in parallel:
  //    "Starting building: deploy-service #12"
  const startRegex = /Starting building:\s*([A-Za-z0-9._/-]+)\s+#(\d+)/g;
  let match: RegExpExecArray | null;
  while ((match = startRegex.exec(output)) !== null) {
    const job = match[1].trim();
    const buildNumber = Number.parseInt(match[2], 10);
    if (!Number.isInteger(buildNumber) || buildNumber <= 0) continue;
    const key = `${job}:${buildNumber}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        key,
        job,
        buildNumber,
        serviceName: null,
        status: "running",
      });
    }
  }

  // 2. Enrich with exact service name + terminal result emitted by Jenkinsfile-microservices:
  //    "[[child-build service=config-service job=deploy-service build=12 result=FAILURE]]"
  const markerRegex =
    /\[\[child-build\s+service=([^\s\]]+)\s+job=([^\s\]]+)\s+build=(\d+)\s+result=([^\s\]]+)\]\]/g;
  while ((match = markerRegex.exec(output)) !== null) {
    const serviceName = match[1].trim();
    const job = match[2].trim();
    const buildNumber = Number.parseInt(match[3], 10);
    const rawResult = match[4].trim().toUpperCase();
    if (!Number.isInteger(buildNumber) || buildNumber <= 0) continue;
    const key = `${job}:${buildNumber}`;
    const status: ChildBuildDescriptor["status"] =
      rawResult === "SUCCESS"
        ? "success"
        : rawResult === "FAILURE" || rawResult === "ABORTED" || rawResult === "UNSTABLE" || rawResult === "ERROR"
          ? "failed"
          : "running";
    byKey.set(key, {
      key,
      job,
      buildNumber,
      serviceName,
      status,
    });
  }

  return Array.from(byKey.values()).sort((a, b) => a.buildNumber - b.buildNumber);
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
  buildNumber = null,
  historyMode = false,
  jenkinsJobName,
  pipelineId = null,
  projectId,
  projectName,
  queueItemId,
  repositoryLabel,
}: {
  buildNumber?: number | null;
  historyMode?: boolean;
  jenkinsJobName: string | null;
  pipelineId?: string | null;
  projectId: string | null;
  projectName: string | null;
  queueItemId: number | null;
  repositoryLabel: string | null;
}) {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const wsStreamRef = useRef<WebSocket | null>(null);
  const sseStreamRef = useRef<EventSource | null>(null);
  const sseReconnectTimerRef = useRef<number | null>(null);
  const sseReconnectAttemptsRef = useRef(0);
  const latestBuildNumberRef = useRef<number | null>(buildNumber ?? null);
  const latestJobNameRef = useRef<string | null>(null);
  const pendingReconnectResetRef = useRef(false);
  const unmountedRef = useRef(false);
  const streamLogContainerRef = useRef<HTMLDivElement | null>(null);
  const streamDoneRef = useRef(false);
  const streamFailureHintRef = useRef<string | null>(null);
  const sseFallbackStartedRef = useRef(false);
  const startedRef = useRef(false);
  const redirectTimeoutRef = useRef<number | null>(null);

  const cleanProjectName =
    projectName &&
    projectName.trim().length > 0 &&
    projectName.trim().toLowerCase() !== "undefined" &&
    projectName.trim().toLowerCase() !== "null"
      ? projectName.trim()
      : null;
  const resolvedProjectName = cleanProjectName || "Microservice workspace";
  const resolvedJobName = resolveJenkinsJobName(
    jenkinsJobName || "deploy-microservices",
  );
  const resolvedQueueItemId = queueItemId;
  const resolvedInitialBuildNumber =
    typeof buildNumber === "number" && buildNumber > 0 ? buildNumber : null;
  const hasRequiredDeploymentContext = Boolean(
    projectId && (resolvedQueueItemId !== null || resolvedInitialBuildNumber !== null),
  );
  const missingContextMessage =
    "Project id or deployment build/queue identifier is missing.";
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
  const [currentBuildNumber, setCurrentBuildNumber] = useState<number | null>(
    resolvedInitialBuildNumber,
  );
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
    historyMode || !projectId || !projectName || initialProjectCheckDone;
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
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (wsStreamRef.current) {
        wsStreamRef.current.close(1000, "Page cleanup");
        wsStreamRef.current = null;
      }
      if (sseStreamRef.current) {
        sseStreamRef.current.close();
        sseStreamRef.current = null;
      }
      if (sseReconnectTimerRef.current) {
        window.clearTimeout(sseReconnectTimerRef.current);
        sseReconnectTimerRef.current = null;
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
      (resolvedQueueItemId === null && resolvedInitialBuildNumber === null)
    ) {
      return;
    }

    const currentJobName = resolvedJobName;
    const currentQueueItemId = resolvedQueueItemId;
    const initialBuildNum = resolvedInitialBuildNumber;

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

    function startSseFallbackStream(
      jobName: string,
      buildNumber?: number | null,
      queueId?: number | null,
      isReconnect = false,
    ) {
      if (
        typeof window === "undefined" ||
        unmountedRef.current ||
        streamDoneRef.current ||
        sseStreamRef.current
      ) {
        return;
      }

      const effectiveBuildNumber = buildNumber ?? latestBuildNumberRef.current;
      const effectiveJobName = latestJobNameRef.current || jobName;

      const rawSseUrl = effectiveBuildNumber
        ? buildJenkinsSseUrl(effectiveJobName, effectiveBuildNumber)
        : queueId
          ? buildJenkinsQueueSseUrl(effectiveJobName, queueId)
          : null;
      if (!rawSseUrl) {
        handleEarlyStreamDisconnect();
        return;
      }

      const enrichedSseUrl = new URL(rawSseUrl);
      if (projectId) {
        enrichedSseUrl.searchParams.set("projectId", projectId);
      }
      if (pipelineId) {
        enrichedSseUrl.searchParams.set("pipelineId", pipelineId);
      }
      if (isReconnect) {
        pendingReconnectResetRef.current = true;
      }
      const eventSource = new EventSource(enrichedSseUrl.toString());
      sseStreamRef.current = eventSource;
      setPhase(effectiveBuildNumber ? "streaming" : "queued");
      setStreamError(null);
      setMessage(
        isReconnect
          ? "Reconnected to live deployment stream."
          : "Connected to live deployment stream.",
      );
      setStreamStatus(
        effectiveBuildNumber
          ? `Streaming Jenkins build #${effectiveBuildNumber} logs...`
          : "Connected to Jenkins stream. Waiting for build to start...",
      );

      const parseSseJson = (rawData: string) => {
        try {
          return JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          return null;
        }
      };

      eventSource.addEventListener("open", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const raw = (event as MessageEvent<string>).data || "";
        const message = parseStreamMessage(raw);
        if (typeof message?.build === "number" && message.build > 0) {
          latestBuildNumberRef.current = message.build;
          setCurrentBuildNumber(message.build);
        }
        if (typeof message?.job === "string" && message.job.trim()) {
          latestJobNameRef.current = message.job.trim();
          setCurrentStreamJobName(message.job.trim());
        }
      });

      eventSource.addEventListener("log", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const raw = (event as MessageEvent<string>).data || "";
        const message = parseStreamMessage(raw);
        const rawObj = parseSseJson(raw);
        const buildNum =
          typeof message?.build === "number"
            ? message.build
            : typeof rawObj?.buildNumber === "number"
              ? rawObj.buildNumber
              : null;
        if (buildNum && buildNum > 0) {
          latestBuildNumberRef.current = buildNum;
          setCurrentBuildNumber(buildNum);
          setPhase("streaming");
          setStreamStatus(`Streaming Jenkins build #${buildNum} logs...`);
        }

        const chunkText =
          message?.chunk ??
          (typeof rawObj?.text === "string"
            ? sanitizeJenkinsConsoleText(rawObj.text)
            : null);
        if (chunkText) {
          notePotentialBuildFailure(chunkText);
          if (pendingReconnectResetRef.current) {
            pendingReconnectResetRef.current = false;
            setStreamOutput(chunkText);
          } else {
            setStreamOutput((current) => appendLogChunk(current, chunkText));
          }
        }
      });

      eventSource.addEventListener("status", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const rawObj = parseSseJson((event as MessageEvent<string>).data || "");
        if (typeof rawObj?.message === "string" && rawObj.message.trim()) {
          setStreamStatus(rawObj.message.trim());
        }
      });

      eventSource.addEventListener("queued", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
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

      const handleSseComplete = (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        pendingReconnectResetRef.current = false;
        const raw = (event as MessageEvent<string>).data || "";
        const message = parseStreamMessage(raw);
        const rawObj = parseSseJson(raw);
        const completedMessage: JenkinsStreamMessage | null =
          message ??
          (rawObj
            ? {
                type: "done",
                build:
                  typeof rawObj.buildNumber === "number"
                    ? rawObj.buildNumber
                    : undefined,
                result:
                  typeof rawObj.result === "string" ? rawObj.result : "SUCCESS",
              }
            : null);
        handleBuildStreamDone(completedMessage);
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      };

      eventSource.addEventListener("done", handleSseComplete);
      eventSource.addEventListener("complete", handleSseComplete);

      eventSource.addEventListener("error", () => {
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
        if (streamDoneRef.current || unmountedRef.current) {
          return;
        }

        // Long Jenkins builds (e.g. 6 parallel services) can exceed proxy/SSE idle
        // timeouts while the parent orchestrator waits for child builds. Auto-reconnect
        // seamlessly to the resolved build instead of falsely marking the deployment failed.
        const nextAttempt = sseReconnectAttemptsRef.current + 1;
        sseReconnectAttemptsRef.current = nextAttempt;
        const maxReconnectAttempts = 20;

        if (nextAttempt <= maxReconnectAttempts) {
          const retryDelayMs = Math.min(2000 + nextAttempt * 1000, 6000);
          const reconnectBuild = latestBuildNumberRef.current ?? buildNumber ?? null;
          setPhase(reconnectBuild ? "streaming" : "queued");
          setStreamError(null);
          setStreamStatus(
            reconnectBuild
              ? `Stream paused — reconnecting to Jenkins build #${reconnectBuild} (${nextAttempt}/${maxReconnectAttempts})...`
              : `Stream paused — reconnecting to Jenkins (${nextAttempt}/${maxReconnectAttempts})...`,
          );
          if (sseReconnectTimerRef.current) {
            window.clearTimeout(sseReconnectTimerRef.current);
          }
          sseReconnectTimerRef.current = window.setTimeout(() => {
            sseReconnectTimerRef.current = null;
            startSseFallbackStream(effectiveJobName, reconnectBuild, queueId, true);
          }, retryDelayMs);
          return;
        }

        setPhase("error");
        setMessage("Live deployment streaming disconnected.");
        setStreamError(
          "Lost connection to the live log stream after multiple retries. Your Jenkins build may still be running — refresh the page to re-attach.",
        );
        setStreamStatus("Stream disconnected.");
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
      } catch {
        if (!sseFallbackStartedRef.current) {
          sseFallbackStartedRef.current = true;
          startSseFallbackStream(jobName, null, queueId);
        }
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

        if ((activeBuildNumber || queueId) && !sseFallbackStartedRef.current) {
          sseFallbackStartedRef.current = true;
          startSseFallbackStream(jobName, activeBuildNumber, queueId);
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

        if ((activeBuildNumber || queueId) && !sseFallbackStartedRef.current) {
          sseFallbackStartedRef.current = true;
          startSseFallbackStream(jobName, activeBuildNumber, queueId);
          return;
        }

        handleEarlyStreamDisconnect();
      };
    }

    if (initialBuildNum !== null) {
      sseFallbackStartedRef.current = true;
      startSseFallbackStream(currentJobName, initialBuildNum, currentQueueItemId);
    } else if (currentQueueItemId !== null) {
      void startQueueLogStreaming(currentJobName, currentQueueItemId);
    }
  }, [
    deploymentCompletionChecked,
    handleBuildStreamDone,
    handleEarlyStreamDisconnect,
    initialProjectCheckSettled,
    hasRequiredDeploymentContext,
    markBuildCompletedForQueue,
    notePotentialBuildFailure,
    pipelineId,
    projectId,
    resolvedInitialBuildNumber,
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

  const [copiedLogs, setCopiedLogs] = useState(false);
  const [logFilter, setLogFilter] = useState<"all" | "error" | "warn" | "success">("all");
  const [logSearch, setLogSearch] = useState("");
  const [activeLogTab, setActiveLogTab] = useState<string>("orchestrator");
  const [childLogsByKey, setChildLogsByKey] = useState<Record<string, ChildLogState>>({});
  const childSseRef = useRef<EventSource | null>(null);
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false);
  const [serviceSearch, setServiceSearch] = useState("");
  const serviceDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!serviceDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        serviceDropdownRef.current &&
        !serviceDropdownRef.current.contains(event.target as Node)
      ) {
        setServiceDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setServiceDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [serviceDropdownOpen]);

  const discoveredChildBuilds = useMemo(
    () => parseChildBuildsFromOrchestratorLog(streamOutput),
    [streamOutput],
  );

  const childBuildTabs = useMemo(
    () =>
      discoveredChildBuilds.map((child) => {
        const cached = childLogsByKey[child.key];
        const serviceName = child.serviceName || cached?.serviceName || null;
        const status =
          child.status !== "running"
            ? child.status
            : cached?.status ?? "running";
        return {
          ...child,
          serviceName,
          status,
        };
      }),
    [discoveredChildBuilds, childLogsByKey],
  );

  const activeChildTab = useMemo(
    () =>
      activeLogTab === "orchestrator"
        ? null
        : childBuildTabs.find((item) => item.key === activeLogTab) ?? null,
    [activeLogTab, childBuildTabs],
  );

  const filteredChildBuildTabs = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return childBuildTabs;
    return childBuildTabs.filter((child) => {
      const label = (child.serviceName || child.job).toLowerCase();
      return (
        label.includes(q) ||
        `#${child.buildNumber}`.includes(q) ||
        child.status.includes(q)
      );
    });
  }, [childBuildTabs, serviceSearch]);

  const childStatusSummary = useMemo(() => {
    let running = 0;
    let success = 0;
    let failed = 0;
    for (const c of childBuildTabs) {
      if (c.status === "failed") failed += 1;
      else if (c.status === "success") success += 1;
      else running += 1;
    }
    return { running, success, failed };
  }, [childBuildTabs]);

  // Stream the selected parallel child build (e.g. deploy-service #12) on demand via SSE.
  useEffect(() => {
    if (childSseRef.current) {
      childSseRef.current.close();
      childSseRef.current = null;
    }

    if (!activeChildTab) {
      return;
    }

    const existing = childLogsByKey[activeChildTab.key];
    if (existing?.completed) {
      return;
    }

    const tabKey = activeChildTab.key;
    const sseUrl = buildJenkinsSseUrl(activeChildTab.job, activeChildTab.buildNumber);

    setChildLogsByKey((prev) => ({
      ...prev,
      [tabKey]: {
        output: "",
        serviceName: prev[tabKey]?.serviceName ?? activeChildTab.serviceName,
        status: prev[tabKey]?.status ?? activeChildTab.status,
        completed: false,
        error: null,
      },
    }));

    let childCancelled = false;
    let childCompleted = false;
    let childReconnectAttempts = 0;
    let childReconnectTimer: number | null = null;
    let pendingChildReset = false;

    const connectChildStream = (isReconnect = false) => {
      if (childCancelled || childCompleted) {
        return;
      }

      if (isReconnect) {
        pendingChildReset = true;
      }

      const source = new EventSource(sseUrl);
      childSseRef.current = source;

      const handleChildEvent = (event: MessageEvent) => {
        childReconnectAttempts = 0;
        let rawText = "";
        let isComplete = false;
        let eventStatus = "";
        try {
          const parsed = JSON.parse(event.data);
          if (parsed && typeof parsed === "object") {
            if (typeof parsed.text === "string") rawText = parsed.text;
            else if (typeof parsed.chunk === "string") rawText = parsed.chunk;
            else if (typeof parsed.data === "string") rawText = parsed.data;
            if (parsed.complete === true || parsed.done === true) isComplete = true;
            if (typeof parsed.status === "string") eventStatus = parsed.status.toUpperCase();
            else if (typeof parsed.result === "string") eventStatus = parsed.result.toUpperCase();
          }
        } catch {
          if (typeof event.data === "string") {
            rawText = event.data;
          }
        }

        const cleaned = rawText ? sanitizeJenkinsConsoleText(rawText) : "";
        const serviceMatch = cleaned.match(/SERVICE_NAME=([A-Za-z0-9._-]+)/);
        const finishedMatch = cleaned.match(/Finished:\s*(SUCCESS|FAILURE|ABORTED|UNSTABLE)/i);
        const shouldReplace = pendingChildReset && Boolean(cleaned);
        if (shouldReplace) {
          pendingChildReset = false;
        }

        setChildLogsByKey((prev) => {
          const current = prev[tabKey] ?? {
            output: "",
            serviceName: activeChildTab.serviceName,
            status: activeChildTab.status,
            completed: false,
            error: null,
          };
          const nextOutput = cleaned
            ? shouldReplace
              ? cleaned
              : appendLogChunk(current.output, cleaned)
            : current.output;
          const nextServiceName = serviceMatch?.[1] || current.serviceName;
          const resolvedTerminal = (finishedMatch?.[1] || eventStatus).toUpperCase();
          const nextStatus: ChildLogState["status"] =
            resolvedTerminal === "SUCCESS"
              ? "success"
              : resolvedTerminal === "FAILURE" ||
                  resolvedTerminal === "ABORTED" ||
                  resolvedTerminal === "UNSTABLE" ||
                  resolvedTerminal === "FAILED"
                ? "failed"
                : current.status;
          if (isComplete || finishedMatch) {
            childCompleted = true;
          }
          return {
            ...prev,
            [tabKey]: {
              output: nextOutput,
              serviceName: nextServiceName,
              status: nextStatus,
              completed: isComplete || Boolean(finishedMatch) || current.completed,
              error: null,
            },
          };
        });

        if (isComplete || finishedMatch) {
          childCompleted = true;
          source.close();
          if (childSseRef.current === source) {
            childSseRef.current = null;
          }
        }
      };

      source.onmessage = handleChildEvent;
      source.addEventListener("log", handleChildEvent as EventListener);
      source.addEventListener("complete", ((event: MessageEvent) => {
        childCompleted = true;
        handleChildEvent(event);
        setChildLogsByKey((prev) => {
          const current = prev[tabKey];
          if (!current) return prev;
          return {
            ...prev,
            [tabKey]: { ...current, completed: true },
          };
        });
        source.close();
        if (childSseRef.current === source) {
          childSseRef.current = null;
        }
      }) as EventListener);

      source.onerror = () => {
        source.close();
        if (childSseRef.current === source) {
          childSseRef.current = null;
        }
        if (childCancelled || childCompleted) {
          return;
        }

        childReconnectAttempts += 1;
        if (childReconnectAttempts <= 15) {
          const delayMs = Math.min(2000 + childReconnectAttempts * 1000, 6000);
          childReconnectTimer = window.setTimeout(() => {
            childReconnectTimer = null;
            connectChildStream(true);
          }, delayMs);
          return;
        }

        setChildLogsByKey((prev) => {
          const current = prev[tabKey];
          if (!current) return prev;
          return {
            ...prev,
            [tabKey]: {
              ...current,
              completed: true,
              error: current.output ? null : "Could not stream this service build log.",
            },
          };
        });
      };
    };

    connectChildStream(false);

    return () => {
      childCancelled = true;
      if (childReconnectTimer) {
        window.clearTimeout(childReconnectTimer);
        childReconnectTimer = null;
      }
      if (childSseRef.current) {
        childSseRef.current.close();
        childSseRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChildTab?.key]);

  const activeDisplayedOutput =
    activeLogTab === "orchestrator"
      ? streamOutput
      : childLogsByKey[activeLogTab]?.output ?? "";

  const handleCopyLogs = useCallback(async () => {
    if (!activeDisplayedOutput || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(activeDisplayedOutput);
      setCopiedLogs(true);
      window.setTimeout(() => setCopiedLogs(false), 1800);
    } catch {
      // Ignore clipboard permission errors.
    }
  }, [activeDisplayedOutput]);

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

  const allLogEntries = useMemo(
    () => (activeDisplayedOutput ? toEnterpriseLogEntries(activeDisplayedOutput) : []),
    [activeDisplayedOutput],
  );
  const logLevelCounts = useMemo(() => {
    let error = 0;
    let warn = 0;
    let success = 0;
    for (const entry of allLogEntries) {
      if (entry.level === "error") error += 1;
      else if (entry.level === "warn") warn += 1;
      else if (entry.level === "success") success += 1;
    }
    return {
      all: allLogEntries.length,
      error,
      warn,
      success,
    };
  }, [allLogEntries]);
  const filteredLogEntries = useMemo(() => {
    const query = logSearch.trim().toLowerCase();
    return allLogEntries.filter((entry) => {
      if (logFilter !== "all" && entry.level !== logFilter) {
        return false;
      }
      if (query && !entry.message.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [allLogEntries, logFilter, logSearch]);
  const activeStepIndex =
    effectivePhase === "error"
      ? -1
      : effectivePhase === "success" || buildCompletedForQueue
        ? 2
        : effectivePhase === "streaming" || currentBuildNumber !== null
          ? 1
          : 0;
  const deploymentSteps = ["Queued in Jenkins", "Building & Scanning", "Deploying to Cluster"];

  return (
    <section
      className="grid w-full px-4 py-5"
      style={{
        minHeight: "calc(100vh - 110px)",
        alignContent: "center",
      }}
    >
      <MicroserviceDeploymentReadinessWatcher
        allowRecoveryPolling={recoveryPollingActive && !historyMode}
        enabled={deploymentCompletionChecked && !historyMode}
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
        className="grid w-full gap-4 rounded-2xl border border-(--dashboard-border)"
        style={{
          width: "min(100%, 80vw)",
          margin: "0 auto",
          padding: "20px 24px",
          background:
            "var(--dashboard-panel)",
        }}
      >
        {/* Top Standard Header Bar */}
        <header className="flex items-start justify-between gap-4 flex-wrap border-b border-(--dashboard-border-soft) pb-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span
              className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-xl border"
              style={{
                width: 42,
                height: 42,
                borderColor:
                  effectivePhase === "error"
                    ? "color-mix(in srgb, #e11d48 35%, var(--dashboard-border) 65%)"
                    : "var(--dashboard-border)",
                background:
                  effectivePhase === "error"
                    ? "color-mix(in srgb, #e11d48 12%, var(--dashboard-panel) 88%)"
                    : "var(--dashboard-accent-soft)",
                color:
                  effectivePhase === "error"
                    ? "#e11d48"
                    : "var(--dashboard-accent)",
              }}
            >
              {effectivePhase === "error" ? (
                <AlertTriangle size={20} />
              ) : isBusy ? (
                <LoaderCircle size={20} className="animate-spin" />
              ) : (
                <CheckCircle2 size={20} />
              )}
            </span>

            <div className="grid gap-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1
                  style={{
                    ...typography.title,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(20px, 2vw, 26px)",
                    lineHeight: 1.2,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {cleanProjectName ? cleanProjectName : t(statusTitle)}
                </h1>

                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    borderColor:
                      effectivePhase === "error"
                        ? "color-mix(in srgb, #e11d48 35%, var(--dashboard-border) 65%)"
                        : "var(--dashboard-border)",
                    background:
                      effectivePhase === "error"
                        ? "color-mix(in srgb, #e11d48 10%, var(--dashboard-panel) 90%)"
                        : "color-mix(in srgb, var(--dashboard-accent) 10%, var(--dashboard-panel) 90%)",
                    color:
                      effectivePhase === "error"
                        ? "#e11d48"
                        : "var(--dashboard-accent)",
                  }}
                >
                  {effectivePhase === "error" ? (
                    <AlertTriangle size={11} />
                  ) : (
                    <Sparkles size={11} />
                  )}
                  {t(statusTitle)}
                </span>

                {currentBuildNumber !== null ? (
                  <span
                    className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-[11px] font-mono"
                    style={{
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Build #{currentBuildNumber}
                  </span>
                ) : resolvedQueueItemId ? (
                  <span
                    className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-[11px] font-mono"
                    style={{
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {t("Queue #")}{resolvedQueueItemId}
                  </span>
                ) : null}

                {repositoryLabel ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-[11px]"
                    style={{
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    <GitBranch size={11} />
                    {t(repositoryLabel)}
                  </span>
                ) : null}
              </div>

              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {t(effectiveStreamStatus)}
              </p>
            </div>
          </div>

          <Link
            href={historyMode && projectId ? `/project/${encodeURIComponent(projectId)}/deployments` : "/project"}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-(--dashboard-border) px-3 text-xs font-medium no-underline transition hover:opacity-85"
            style={{
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
            }}
          >
            <ArrowLeft size={14} />
            {historyMode && projectId ? t("Back to deployments") : t("Back to dashboard")}
          </Link>
        </header>

        {/* Horizontal 3-Stage Pipeline Bar */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {deploymentSteps.map((stepLabel, idx) => {
            const isDone = activeStepIndex > idx;
            const isActive = activeStepIndex === idx;
            return (
              <div
                key={stepLabel}
                className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors"
                style={{
                  borderColor: isActive
                    ? "var(--dashboard-accent)"
                    : isDone
                      ? "color-mix(in srgb, #10b981 40%, var(--dashboard-border) 60%)"
                      : "var(--dashboard-border)",
                  background: isActive
                    ? "color-mix(in srgb, var(--dashboard-accent) 8%, var(--dashboard-panel) 92%)"
                    : isDone
                      ? "color-mix(in srgb, #10b981 8%, var(--dashboard-panel) 92%)"
                      : "var(--dashboard-panel)",
                  color: isActive
                    ? "var(--dashboard-accent)"
                    : isDone
                      ? "#10b981"
                      : "var(--dashboard-muted)",
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      background: isDone
                        ? "rgba(16, 185, 129, 0.16)"
                        : isActive
                          ? "color-mix(in srgb, var(--dashboard-accent) 16%, transparent)"
                          : "var(--dashboard-panel-soft)",
                    }}
                  >
                    {isDone ? (
                      <Check size={12} />
                    ) : isActive ? (
                      <LoaderCircle size={12} className="animate-spin" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="truncate">{t(stepLabel)}</span>
                </div>
                <span className="text-[11px] opacity-75">
                  {isDone ? t("Done") : isActive ? t("Running") : t("Pending")}
                </span>
              </div>
            );
          })}
        </div>

        {effectiveStreamError ? (
          <div
            className="flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs"
            style={{
              borderColor:
                "color-mix(in srgb, #e11d48 35%, var(--dashboard-border) 65%)",
              background:
                "color-mix(in srgb, #e11d48 10%, var(--dashboard-panel) 90%)",
              color: "#e11d48",
            }}
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <div className="grid gap-0.5">
              <strong className="font-semibold">{t("Deployment update")}</strong>
              <span>{t(effectiveStreamError)}</span>
            </div>
          </div>
        ) : null}

        {/* Standard Terminal Log Console */}
        <div
          className="rounded-xl border"
          style={{
            borderColor: "#1e293b",
            background: "#0b1120",
            margin: 0,
          }}
        >
          <div
            className="flex items-center justify-between gap-3 flex-wrap rounded-t-xl border-b px-4 py-2.5"
            style={{
              borderColor: "#1e293b",
              background: "#0f172a",
            }}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                <Terminal size={13} className="text-sky-700 dark:text-sky-300" />
                <span>{t("Build Logs")}</span>
                {isBusy ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    {t("Live")}
                  </span>
                ) : null}
              </div>

              {/* Searchable Service Stream Selector Dropdown */}
              <div ref={serviceDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setServiceDropdownOpen((open) => !open)}
                  className="inline-flex h-7 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/95 px-2.5 text-[11px] font-medium text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-800/90"
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      activeChildTab
                        ? activeChildTab.status === "failed"
                          ? "bg-rose-400"
                          : activeChildTab.status === "success"
                            ? "bg-emerald-400"
                            : "animate-pulse bg-amber-400"
                        : effectivePhase === "error"
                          ? "bg-rose-400"
                          : isBusy
                            ? "animate-pulse bg-sky-400"
                            : "bg-emerald-400"
                    }`}
                  />
                  <span className="max-w-[180px] truncate">
                    {activeChildTab
                      ? activeChildTab.serviceName || activeChildTab.job
                      : "Orchestrator"}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    #
                    {activeChildTab
                      ? activeChildTab.buildNumber
                      : currentBuildNumber ?? "—"}
                  </span>
                  {childBuildTabs.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-400">
                      <Layers size={10} />
                      {childBuildTabs.length}
                    </span>
                  ) : null}
                  <ChevronDown
                    size={12}
                    className={`text-slate-400 transition-transform ${
                      serviceDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {serviceDropdownOpen ? (
                  <div
                    className="a8s-pop absolute left-0 top-full z-40 mt-1.5 w-72 overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/98 shadow-[var(--glass-panel-shadow)]"
                  >
                    <div className="border-b border-slate-800 p-2">
                      <div className="relative">
                        <Search
                          size={12}
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-soft"
                        />
                        <input
                          type="text"
                          value={serviceSearch}
                          onChange={(event) => setServiceSearch(event.target.value)}
                          placeholder={t("Search service or #build...")}
                          autoFocus
                          className="h-7 w-full rounded-full border border-slate-800 bg-slate-900 pl-7 pr-2 text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-sky-500/60 focus:outline-none"
                        />
                      </div>
                      {childBuildTabs.length > 0 ? (
                        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-400">
                          <span>{childBuildTabs.length}{" "}{t("parallel services")}</span>
                          <span className="flex items-center gap-2 font-mono">
                            {childStatusSummary.running > 0 ? (
                              <span className="text-amber-300">{childStatusSummary.running} run</span>
                            ) : null}
                            {childStatusSummary.success > 0 ? (
                              <span className="text-emerald-300">{childStatusSummary.success} ok</span>
                            ) : null}
                            {childStatusSummary.failed > 0 ? (
                              <span className="text-rose-300">{childStatusSummary.failed} fail</span>
                            ) : null}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="max-h-64 overflow-y-auto p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveLogTab("orchestrator");
                          setServiceDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-[11px] transition ${
                          activeLogTab === "orchestrator"
                            ? "bg-sky-500/10 text-sky-200"
                            : "text-slate-300 hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              effectivePhase === "error"
                                ? "bg-rose-400"
                                : isBusy
                                  ? "animate-pulse bg-sky-400"
                                  : "bg-emerald-400"
                            }`}
                          />
                          <span className="truncate font-medium">Orchestrator (Parent)</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {currentBuildNumber !== null ? (
                            <span className="font-mono text-[11px] text-slate-400">
                              #{currentBuildNumber}
                            </span>
                          ) : null}
                          {activeLogTab === "orchestrator" ? (
                            <Check size={12} className="text-sky-700 dark:text-sky-300" />
                          ) : null}
                        </div>
                      </button>

                      {childBuildTabs.length > 0 ? (
                        <div className="my-1 border-t border-slate-800/90" />
                      ) : null}

                      {filteredChildBuildTabs.length > 0 ? (
                        filteredChildBuildTabs.map((child) => {
                          const isSelected = activeLogTab === child.key;
                          return (
                            <button
                              key={child.key}
                              type="button"
                              onClick={() => {
                                setActiveLogTab(child.key);
                                setServiceDropdownOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-[11px] transition ${
                                isSelected
                                  ? "bg-sky-500/10 text-sky-200"
                                  : "text-slate-300 hover:bg-slate-800/80"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    child.status === "failed"
                                      ? "bg-rose-400"
                                      : child.status === "success"
                                        ? "bg-emerald-400"
                                        : "animate-pulse bg-amber-400"
                                  }`}
                                />
                                <span className="truncate font-medium">
                                  {child.serviceName || child.job}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                                    child.status === "failed"
                                      ? "bg-rose-500/10 text-rose-300"
                                      : child.status === "success"
                                        ? "bg-emerald-500/10 text-emerald-300"
                                        : "bg-amber-500/10 text-amber-300"
                                  }`}
                                >
                                  {child.status === "failed"
                                    ? t("Failed")
                                    : child.status === "success"
                                      ? t("OK")
                                      : t("Run")}
                                </span>
                                <span className="font-mono text-[11px] text-slate-400">
                                  #{child.buildNumber}
                                </span>
                                {isSelected ? (
                                  <Check size={12} className="text-sky-700 dark:text-sky-300" />
                                ) : null}
                              </div>
                            </button>
                          );
                        })
                      ) : childBuildTabs.length > 0 ? (
                        <div className="px-2.5 py-3 text-center text-[11px] text-soft">
                          {t("No services match “")}{serviceSearch.trim()}&rdquo;
                        </div>
                      ) : (
                        <div className="px-2.5 py-2 text-[11px] text-soft">
                          {t("Parallel service builds will appear here as soon as they start.")}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search
                  size={12}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-soft"
                />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(event) => setLogSearch(event.target.value)}
                  placeholder={t("Filter logs...")}
                  className="h-7 w-40 rounded-full border border-slate-800 bg-slate-900/90 pl-7 pr-2 text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-sky-500/60 focus:outline-none sm:w-48"
                />
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-0.5">
                {(
                  [
                    { key: "all", label: "All", count: logLevelCounts.all, activeClass: "bg-slate-700 text-white" },
                    { key: "error", label: "Error", count: logLevelCounts.error, activeClass: "bg-rose-500/25 text-rose-300 border border-rose-500/40" },
                    { key: "warn", label: "Warning", count: logLevelCounts.warn, activeClass: "bg-amber-500/25 text-amber-300 border border-amber-500/40" },
                    { key: "success", label: "Success", count: logLevelCounts.success, activeClass: "bg-emerald-500/25 text-emerald-300 border border-emerald-500/40" },
                  ] as const
                ).map((item) => {
                  const isActiveFilter = logFilter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setLogFilter(item.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium transition ${
                        isActiveFilter
                          ? item.activeClass
                          : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                      }`}
                    >
                      <span>{t(item.label)}</span>
                      <span className="rounded-full bg-black/25 px-1 font-mono text-[11px] opacity-85">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeDisplayedOutput ? (
                <button
                  type="button"
                  onClick={handleCopyLogs}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700"
                >
                  {copiedLogs ? (
                    <>
                      <Check size={12} className="text-emerald-700 dark:text-emerald-300" />
                      {t("Copied")}
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      {t("Copy")}
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>

          <div className="overflow-hidden rounded-b-xl" style={{ height: 460 }}>
            {activeDisplayedOutput ? (
              filteredLogEntries.length > 0 ? (
                <EnterpriseLogViewer
                  entries={filteredLogEntries}
                  height={460}
                  showSource={false}
                  showTimestamps
                  wrapText
                />
              ) : (
                <div
                  className="grid h-full place-items-center px-6 text-center text-xs text-slate-400"
                  style={{
                    background: "#0b1120",
                    fontFamily:
                      "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace",
                  }}
                >
                  {t("No {0} log lines matched", [logFilter === "warn" ? "warning" : logFilter])}
                  {logSearch.trim() ? ` "${logSearch.trim()}"` : ""}.
                </div>
              )
            ) : (
              <div
                className="grid h-full place-items-center px-6 text-center"
                style={{
                  background:
                    "#0f1315",
                  color: "#94a3b8",
                  fontFamily:
                    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace",
                }}
              >
                <div className="grid justify-items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 px-3.5 py-1.5 text-xs text-slate-300">
                    <LoaderCircle size={13} className="animate-spin text-sky-700 dark:text-sky-300" />
                    <span>
                      {activeChildTab
                        ? t("Streaming {0} #{1}...", [activeChildTab.serviceName || activeChildTab.job, activeChildTab.buildNumber])
                        : t("Waiting for the first deployment log line...")}
                    </span>
                  </div>
                  <span className="text-xs text-soft">
                    {activeChildTab
                      ? t(childLogsByKey[activeChildTab.key]?.error) ||
                        t("Loading parallel service build logs from Jenkins...")
                      : t("Jenkins logs will stream here automatically as soon as the build starts.")}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compact Status Footer */}
        <footer className="flex items-center justify-between gap-3 flex-wrap text-xs">
          <span style={{ color: "var(--dashboard-muted)" }}>
            {t("Streaming via Jenkins SSE · Auto-redirects when services are ready")}
          </span>
          <span
            className="inline-flex items-center gap-2 rounded-full border border-(--dashboard-border) px-3 py-1"
            style={{
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted)",
            }}
          >
            {isBusy ? (
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
            ) : null}
            {t(message)}
          </span>
        </footer>
      </article>
    </section>
  );
}
