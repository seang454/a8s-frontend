"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  GitBranch,
  LoaderCircle,
  Search,
  Sparkles,
  Square,
  Terminal,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { getMonolithZipFile } from "@/lib/monolith-zip-file-cache";
import {
  buildJenkinsQueueSseUrl,
  buildJenkinsSseUrl,
  normalizeMonolithDeployResponse,
  parseStreamMessage,
  resolveJenkinsJobName,
  sanitizeJenkinsConsoleText,
  suggestProjectName,
} from "@/lib/monolith-deployment";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import {
  selectProjectSetupMonolithBranch,
  selectProjectSetupMonolithRootDirectory,
  selectProjectSetupMonolithEnableCodeQuality,
  selectProjectSetupMonolithEnableVulnerabilityScan,
  selectProjectSetupMonolithEnableSecurityReport,
  selectProjectSetupMonolithDeployment,
  selectProjectSetupMonolithEnvFileContent,
  selectProjectSetupMonolithEnvVars,
  selectProjectSetupMonolithSourceType,
  selectProjectSetupMonolithZipFileId,
  selectProjectSetupMonolithZipFileName,
  selectProjectSetupMonolithZipSourceName,
  selectProjectSetupProjectName,
  selectProjectSetupTargetClusterId,
  selectProjectSetupTargetClusterName,
} from "@/store/selectors/project-setup-selectors";
import {
  appendProjectSetupMonolithStreamOutput,
  defaultMonolithStreamStatus,
  updateProjectSetupMonolithDeployment,
  type MonolithDeploymentState,
} from "@/store/slices/project-setup-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { EnterpriseLogViewer, type EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";

function splitLogLines(output: string | null | undefined) {
  return (output || "")
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);
}

function inferLogLevel(line: string): EnterpriseLogEntry["level"] {
  const normalized = line.toLowerCase();
  if (
    normalized.includes("error") ||
    normalized.includes("exception") ||
    normalized.includes("failed") ||
    normalized.includes("fatal")
  ) {
    return "error";
  }
  if (
    normalized.includes("warn") ||
    normalized.includes("retry") ||
    normalized.includes("waiting")
  ) {
    return "warn";
  }
  if (
    normalized.includes("success") ||
    normalized.includes("ready") ||
    normalized.includes("completed") ||
    normalized.includes("finished")
  ) {
    return "success";
  }
  return "info";
}

function toEnterpriseLogEntries(output: string | null | undefined): EnterpriseLogEntry[] {
  const lines = splitLogLines(output);
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return lines.map((line, index) => {
    const message = sanitizeLogText(line);
    return {
      id: `monolith-deploy-${index}-${message.slice(0, 30)}`,
      timestamp,
      level: inferLogLevel(message),
      message,
    };
  });
}

import type {
  JenkinsStreamMessage,
  JenkinsWsTokenResponse,
  MonolithDeployResponse,
} from "@/types/monolith-deployment";
import type { MonolithEnvVarDraft } from "@/store/slices/project-setup-slice";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { detectJenkinsBuildFailure } from "@/lib/jenkins-build-failure";
import { ProblemBox } from "@/components/projects/workspace/ProblemBox";
import { useDiagnosis } from "@/lib/diagnosis";
import { toProjectName } from "@/lib/project-name";

const monolithFlowSteps = [
  { number: 1, label: "Import" },
  { number: 2, label: "Configure" },
  { number: 3, label: "Deploy" },
];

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

function normalizeEnvVarsForDeploy(envVars: MonolithEnvVarDraft[]) {
  const envNamePattern = /^[A-Za-z_][A-Za-z0-9_]*$/;
  const normalizedEnvVars: Array<{ name: string; secret: boolean; value: string }> = [];

  for (const envVar of envVars) {
    const name = envVar.name.trim();
    const hasValue = envVar.value.trim().length > 0;

    if (!name && !hasValue) {
      continue;
    }

    if (!name) {
      return {
        error: "Environment variable name is required.",
        envVars: normalizedEnvVars,
      };
    }

    if (!envNamePattern.test(name)) {
      return {
        error:
          "Environment variable names must start with a letter or underscore and use only letters, numbers, and underscores.",
        envVars: normalizedEnvVars,
      };
    }

    normalizedEnvVars.push({
      name,
      secret: Boolean(envVar.secret),
      value: envVar.value,
    });
  }

  return {
    error: null,
    envVars: normalizedEnvVars,
  };
}

function normalizeJenkinsBuildResult(result: string | null | undefined) {
  const normalized = result?.trim().toUpperCase() || "";
  return normalized || "UNKNOWN";
}

export function MonolithDeploymentLoadingPageContent({
  jenkinsJobName,
  projectId: queuedProjectId,
  projectName: queuedProjectName,
  queueItemId,
  repositoryLabel: queuedRepositoryLabel,
}: {
  jenkinsJobName: string | null;
  projectId: string | null;
  projectName: string | null;
  queueItemId: number | null;
  repositoryLabel: string | null;
}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const targetClusterId = useAppSelector(selectProjectSetupTargetClusterId);
  const targetClusterName = useAppSelector(selectProjectSetupTargetClusterName);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
  const monolithRootDirectory = useAppSelector(selectProjectSetupMonolithRootDirectory);
  const enableCodeQuality = useAppSelector(selectProjectSetupMonolithEnableCodeQuality);
  const enableVulnerabilityScan = useAppSelector(selectProjectSetupMonolithEnableVulnerabilityScan);
  const enableSecurityReport = useAppSelector(selectProjectSetupMonolithEnableSecurityReport);
  const envFileContent = useAppSelector(selectProjectSetupMonolithEnvFileContent);
  const envVars = useAppSelector(selectProjectSetupMonolithEnvVars);
  const monolithSourceType = useAppSelector(selectProjectSetupMonolithSourceType);
  const zipFileId = useAppSelector(selectProjectSetupMonolithZipFileId);
  const zipFileName = useAppSelector(selectProjectSetupMonolithZipFileName);
  const zipSourceName = useAppSelector(selectProjectSetupMonolithZipSourceName);
  const deployment = useAppSelector(selectProjectSetupMonolithDeployment);
  const wsStreamRef = useRef<WebSocket | null>(null);
  const sseStreamRef = useRef<EventSource | null>(null);
  const streamLogContainerRef = useRef<HTMLDivElement | null>(null);
  const streamDoneRef = useRef(false);
  const sseFallbackStartedRef = useRef(false);
  const submitStartedRef = useRef(false);
  const streamFailureHintRef = useRef<string | null>(null);
  const [logSearch, setLogSearch] = useState("");
  const [logFilter, setLogFilter] = useState<"all" | "error" | "warn" | "success">("all");
  const [copiedLogs, setCopiedLogs] = useState(false);

  const selectedRepositoryLabel =
    selectedRepository?.fullName || selectedRepository?.name || null;
  const isZipSource = monolithSourceType === "ZIP_URL" && Boolean(zipFileId || zipFileName || zipSourceName);
  const zipLabel = zipSourceName?.trim() || zipFileName?.replace(/\.zip$/i, "") || "zip-source";
  const repositoryLabel = queuedRepositoryLabel?.trim() || (isZipSource ? zipLabel : selectedRepositoryLabel);
  const repositoryUrl = selectedRepository?.htmlUrl || selectedRepository?.cloneUrl || null;
  const defaultBranch = selectedRepository?.defaultBranch?.trim() || "main";
  const branchValue = isZipSource ? "zip-file" : monolithBranch.trim() || defaultBranch;
  const normalizedQueuedProjectName = queuedProjectName?.trim() || null;
  const normalizedQueuedJobName = resolveJenkinsJobName(jenkinsJobName);
  const hasQueuedDeploymentContext = Boolean(
    queuedProjectId?.trim() && normalizedQueuedProjectName && queueItemId !== null,
  );
  const resolvedProjectName =
    normalizedQueuedProjectName ||
    projectName.trim() ||
    (isZipSource ? toProjectName(zipLabel) : "") ||
    (selectedRepository ? suggestProjectName(selectedRepository) : "");

  const startedProjectId = queuedProjectId?.trim() || deployment.response?.projectId || "";
  // The page also stops with an error when only the log is interrupted. Nothing is said about a build that still runs.
  const diagnosis = useDiagnosis(startedProjectId, Boolean(startedProjectId) && deployment.phase === "error");

  useEffect(() => {
    if (!streamLogContainerRef.current) {
      return;
    }

    streamLogContainerRef.current.scrollTop =
      streamLogContainerRef.current.scrollHeight;
  }, [deployment.streamOutput]);

  const sseReconnectAttemptsRef = useRef(0);
  const sseReconnectTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (sseReconnectTimerRef.current) {
        window.clearTimeout(sseReconnectTimerRef.current);
        sseReconnectTimerRef.current = null;
      }
      if (wsStreamRef.current) {
        wsStreamRef.current.close(1000, "Page cleanup");
        wsStreamRef.current = null;
      }
      if (sseStreamRef.current) {
        sseStreamRef.current.close();
        sseStreamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!hasQueuedDeploymentContext && !isZipSource && (!selectedRepository || !repositoryLabel || !repositoryUrl)) {
      router.replace("/project/new/import?architecture=monolith");
    }
  }, [hasQueuedDeploymentContext, isZipSource, repositoryLabel, repositoryUrl, router, selectedRepository]);

  useEffect(() => {
    if (!deployment.response || deployment.phase !== "success") {
      return;
    }

    const nextUrl = new URL("/project/new/success", window.location.origin);
    nextUrl.searchParams.set("architecture", "monolith");
    nextUrl.searchParams.set("projectId", deployment.response.projectId);
    nextUrl.searchParams.set("projectName", deployment.response.name);
    if (repositoryLabel) {
      nextUrl.searchParams.set("repository", repositoryLabel);
    }

    router.replace(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
  }, [deployment.phase, deployment.response, repositoryLabel, router]);

  useEffect(() => {
    if (
      (
        !hasQueuedDeploymentContext &&
        !isZipSource &&
        (!selectedRepository || !repositoryLabel || !repositoryUrl)
      ) ||
      submitStartedRef.current ||
      deployment.phase === "queued" ||
      deployment.phase === "streaming" ||
      deployment.phase === "success"
    ) {
      return;
    }

    submitStartedRef.current = true;
    const queuedDeploymentResponse: MonolithDeployResponse | null =
      hasQueuedDeploymentContext && queuedProjectId && normalizedQueuedProjectName && queueItemId !== null
        ? {
            autoDeployEnabled: false,
            deployUrl: null,
            envCount: null,
            jenkinsJobName: normalizedQueuedJobName,
            name: normalizedQueuedProjectName,
            projectId: queuedProjectId,
            queueItemId,
            queueUrl: null,
            repoProvider: null,
            status: "PENDING",
            webhook: null,
          }
        : null;

    if (!queuedDeploymentResponse) {
      dispatch(
        updateProjectSetupMonolithDeployment({
          currentBuildNumber: null,
          currentQueueItem: null,
          currentStreamJobName: null,
          isStreamingLogs: false,
          message: null,
          phase: "submitting",
          response: null,
          streamError: null,
          streamOutput: "",
          streamStatus: "Starting deployment...",
        }),
      );
    }

    function closeActiveLogStreams() {
      if (wsStreamRef.current) {
        wsStreamRef.current.close(1000, "Replacing stream");
        wsStreamRef.current = null;
      }
      if (sseStreamRef.current) {
        sseStreamRef.current.close();
        sseStreamRef.current = null;
      }
    }

    async function resolveJenkinsWsToken() {
      const response = await fetch("/api/jenkins/ws-token", {
        method: "GET",
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as JenkinsWsTokenResponse | null;

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            payload,
            "Could not authorize Jenkins log stream. Please sign in again.",
          ),
        );
      }

      const token = payload?.token?.trim();
      const wsBaseUrl = payload?.wsBaseUrl?.trim();
      if (!token || !wsBaseUrl) {
        throw new Error("Jenkins stream credentials are missing.");
      }

      return {
        token,
        wsBaseUrl,
      };
    }

    function updateStreamState(payload: Partial<MonolithDeploymentState>) {
      dispatch(updateProjectSetupMonolithDeployment(payload));
    }

    function notePotentialBuildFailure(chunk: string | null | undefined) {
      const hint = detectJenkinsBuildFailure(chunk);
      if (hint && !streamFailureHintRef.current) {
        streamFailureHintRef.current = hint;
      }
    }

    function handleBuildStreamDone(
      message: JenkinsStreamMessage | null,
      responsePayload: MonolithDeployResponse,
    ) {
      if (typeof message?.build === "number") {
        updateStreamState({ currentBuildNumber: message.build });
      }

      streamDoneRef.current = true;
      const buildResult = normalizeJenkinsBuildResult(message?.result);
      const failureHint = streamFailureHintRef.current;
      const buildFailed =
        buildResult !== "SUCCESS" &&
        (buildResult !== "UNKNOWN" || Boolean(failureHint));

      if (buildFailed) {
        updateStreamState({
          isStreamingLogs: false,
          message: `Deployment failed for ${responsePayload.name}.`,
          phase: "error",
          streamError: failureHint || `Jenkins finished with ${buildResult}.`,
          streamStatus: "Build failed.",
        });
        return;
      }

      updateStreamState({
        isStreamingLogs: false,
        message: "Deployment completed successfully.",
        phase: "success",
        streamError: null,
        streamStatus: "Build completed.",
      });
    }

    function startSseFallbackStream(
      jobName: string,
      buildNumber: number | null,
      responsePayload: MonolithDeployResponse,
      queueIdForReconnect?: number | null,
    ) {
      if (typeof window === "undefined" || sseStreamRef.current || unmountedRef.current) {
        return;
      }

      const rawSseUrl =
        buildNumber !== null && buildNumber > 0
          ? buildJenkinsSseUrl(jobName, buildNumber)
          : queueIdForReconnect !== null && queueIdForReconnect !== undefined
            ? buildJenkinsQueueSseUrl(jobName, queueIdForReconnect)
            : null;
      if (!rawSseUrl) {
        return;
      }

      const sseEndpoint = new URL(rawSseUrl);
      if (responsePayload.projectId) {
        sseEndpoint.searchParams.set("projectId", responsePayload.projectId);
      }

      const eventSource = new EventSource(sseEndpoint.toString());
      sseStreamRef.current = eventSource;
      let resolvedBuild: number | null = buildNumber;
      let replaceOnFirstLog = buildNumber !== null && buildNumber > 0;

      updateStreamState({
        isStreamingLogs: true,
        phase: resolvedBuild ? "streaming" : "queued",
        streamError: null,
        streamStatus: resolvedBuild
          ? `Streaming Jenkins build #${resolvedBuild}...`
          : "Reconnected to Jenkins queue...",
      });

      eventSource.addEventListener("open", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.build === "number" && message.build > 0) {
          resolvedBuild = message.build;
          updateStreamState({ currentBuildNumber: message.build });
        }
        if (typeof message?.job === "string" && message.job.trim()) {
          updateStreamState({ currentStreamJobName: message.job.trim() });
        }
      });

      eventSource.addEventListener("log", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const raw = (event as MessageEvent<string>).data || "";
        const parsed = parseStreamMessage(raw) as (JenkinsStreamMessage & {
          text?: string;
          buildNumber?: number;
        }) | null;
        const buildNum =
          typeof parsed?.buildNumber === "number" && parsed.buildNumber > 0
            ? parsed.buildNumber
            : typeof parsed?.build === "number" && parsed.build > 0
              ? parsed.build
              : null;
        if (buildNum !== null && buildNum !== resolvedBuild) {
          resolvedBuild = buildNum;
          updateStreamState({
            currentBuildNumber: buildNum,
            phase: "streaming",
            streamStatus: `Streaming Jenkins build #${buildNum}...`,
          });
        }
        const rawChunk = parsed?.text || parsed?.chunk || "";
        const chunkText = rawChunk ? sanitizeJenkinsConsoleText(rawChunk) : "";
        if (chunkText) {
          notePotentialBuildFailure(chunkText);
          if (replaceOnFirstLog) {
            replaceOnFirstLog = false;
            updateStreamState({ streamOutput: chunkText });
          } else {
            dispatch(appendProjectSetupMonolithStreamOutput(chunkText));
          }
        }
      });

      eventSource.addEventListener("queued", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.queueItemId === "number") {
          updateStreamState({ currentQueueItem: message.queueItemId });
        }
        if (message?.message) {
          updateStreamState({ streamStatus: message.message });
        }
      });

      eventSource.addEventListener("status", (event: Event) => {
        sseReconnectAttemptsRef.current = 0;
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        updateStreamState({
          phase: resolvedBuild ? "streaming" : "queued",
          streamStatus: message?.message || "Waiting for Jenkins executor...",
        });
      });

      eventSource.addEventListener("heartbeat", () => {
        sseReconnectAttemptsRef.current = 0;
        updateStreamState({
          phase: resolvedBuild ? "streaming" : "queued",
          streamStatus: resolvedBuild
            ? `Streaming Jenkins build #${resolvedBuild}...`
            : "Waiting for Jenkins executor...",
        });
      });

      const handleComplete = (event: Event) => {
        const raw = (event as MessageEvent<string>).data || "";
        const parsed = parseStreamMessage(raw) as (JenkinsStreamMessage & {
          buildNumber?: number;
        }) | null;
        if (
          parsed &&
          typeof parsed.buildNumber === "number" &&
          parsed.buildNumber > 0 &&
          typeof parsed.build !== "number"
        ) {
          parsed.build = parsed.buildNumber;
        }
        handleBuildStreamDone(parsed, responsePayload);
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      };

      eventSource.addEventListener("done", handleComplete);
      eventSource.addEventListener("complete", handleComplete);

      eventSource.addEventListener("error", (event: Event) => {
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
        if (streamDoneRef.current || unmountedRef.current) {
          return;
        }

        const rawData = (event as MessageEvent<string>).data || "";
        const message = rawData ? parseStreamMessage(rawData) : null;
        const failedBuild = /jenkins build failed/i.test(
          [message?.message, message?.detail].filter(Boolean).join(" "),
        );

        if (!rawData && !failedBuild) {
          const nextAttempt = sseReconnectAttemptsRef.current + 1;
          sseReconnectAttemptsRef.current = nextAttempt;
          const maxReconnectAttempts = 20;
          if (nextAttempt <= maxReconnectAttempts) {
            const retryDelayMs = Math.min(2000 + nextAttempt * 1000, 6000);
            updateStreamState({
              isStreamingLogs: true,
              phase: resolvedBuild ? "streaming" : "queued",
              streamError: null,
              streamStatus: resolvedBuild
                ? `Stream paused — reconnecting to Jenkins build #${resolvedBuild} (${nextAttempt}/${maxReconnectAttempts})...`
                : `Stream paused — reconnecting to Jenkins (${nextAttempt}/${maxReconnectAttempts})...`,
            });
            if (sseReconnectTimerRef.current) {
              window.clearTimeout(sseReconnectTimerRef.current);
            }
            sseReconnectTimerRef.current = window.setTimeout(() => {
              sseReconnectTimerRef.current = null;
              startSseFallbackStream(
                jobName,
                resolvedBuild,
                responsePayload,
                queueIdForReconnect,
              );
            }, retryDelayMs);
            return;
          }
        }

        updateStreamState({
          isStreamingLogs: false,
          message: failedBuild
            ? `Deployment failed for ${responsePayload.name}.`
            : message?.message || "Live Jenkins streaming disconnected.",
          phase: "error",
          streamError:
            message?.detail ||
            message?.message ||
            "Lost connection to live log stream after multiple retries. Jenkins may still be running.",
          streamStatus: failedBuild ? "Build failed." : "Stream disconnected.",
        });
      });
    }

    async function startQueueLogStreaming(
      responsePayload: MonolithDeployResponse,
      queueItemId: number,
    ) {
      const normalizedJobName = resolveJenkinsJobName(responsePayload.jenkinsJobName);
      closeActiveLogStreams();
      streamDoneRef.current = false;
      streamFailureHintRef.current = null;
      sseFallbackStartedRef.current = false;
      updateStreamState({
        currentBuildNumber: null,
        currentQueueItem: queueItemId,
        currentStreamJobName: normalizedJobName,
        isStreamingLogs: true,
        message: `Deployment queued for ${responsePayload.name}.`,
        phase: "queued",
        response: responsePayload,
        streamError: null,
        streamOutput: "",
        streamStatus: `Deployment queued (#${queueItemId}). Waiting for Jenkins build...`,
      });

      if (typeof window === "undefined") {
        return;
      }

      const queueSseEndpoint = new URL(
        buildJenkinsQueueSseUrl(normalizedJobName, queueItemId),
      );
      if (responsePayload.projectId) {
        queueSseEndpoint.searchParams.set("projectId", responsePayload.projectId);
      }
      const eventSource = new EventSource(queueSseEndpoint.toString());
      sseStreamRef.current = eventSource;
      let activeBuildNumber: number | null = null;

      const handleLogPayload = (raw: string) => {
        const parsed = parseStreamMessage(raw) as (JenkinsStreamMessage & {
          text?: string;
          buildNumber?: number;
        }) | null;
        const buildNum =
          typeof parsed?.buildNumber === "number" && parsed.buildNumber > 0
            ? parsed.buildNumber
            : typeof parsed?.build === "number" && parsed.build > 0
              ? parsed.build
              : null;
        if (buildNum !== null && buildNum !== activeBuildNumber) {
          activeBuildNumber = buildNum;
          updateStreamState({
            currentBuildNumber: buildNum,
            phase: "streaming",
            streamStatus: `Streaming Jenkins build #${buildNum}...`,
          });
        }
        const rawChunk = parsed?.text || parsed?.chunk || "";
        const chunkText = rawChunk ? sanitizeJenkinsConsoleText(rawChunk) : "";
        if (chunkText) {
          notePotentialBuildFailure(chunkText);
          dispatch(appendProjectSetupMonolithStreamOutput(chunkText));
        }
      };

      const handleCompletePayload = (raw: string) => {
        const parsed = parseStreamMessage(raw) as (JenkinsStreamMessage & {
          buildNumber?: number;
        }) | null;
        if (
          parsed &&
          typeof parsed.buildNumber === "number" &&
          parsed.buildNumber > 0 &&
          typeof parsed.build !== "number"
        ) {
          parsed.build = parsed.buildNumber;
        }
        handleBuildStreamDone(parsed, responsePayload);
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      };

      eventSource.addEventListener("queued", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.queueItemId === "number") {
          updateStreamState({ currentQueueItem: message.queueItemId });
        }
        updateStreamState({
          phase: "queued",
          streamStatus: message?.message || "Still waiting in Jenkins queue...",
        });
      });

      eventSource.addEventListener("status", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        updateStreamState({
          phase: "queued",
          streamStatus: message?.message || "Still waiting in Jenkins queue...",
        });
      });

      eventSource.addEventListener("open", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.job === "string" && message.job.trim()) {
          updateStreamState({ currentStreamJobName: message.job.trim() });
        }
        if (typeof message?.build === "number") {
          activeBuildNumber = message.build;
          updateStreamState({
            currentBuildNumber: message.build,
            phase: "streaming",
            streamStatus: `Streaming Jenkins build #${message.build}...`,
          });
        } else {
          updateStreamState({
            phase: "streaming",
            streamStatus: "Streaming Jenkins logs...",
          });
        }
      });

      eventSource.addEventListener("log", (event: Event) => {
        handleLogPayload((event as MessageEvent<string>).data || "");
      });

      eventSource.addEventListener("heartbeat", () => {
        updateStreamState({
          phase: activeBuildNumber ? "streaming" : "queued",
          streamStatus: activeBuildNumber
            ? `Streaming Jenkins build #${activeBuildNumber}...`
            : `Deployment queued (#${queueItemId}). Waiting for Jenkins build...`,
        });
      });

      eventSource.addEventListener("done", (event: Event) => {
        handleCompletePayload((event as MessageEvent<string>).data || "");
      });

      eventSource.addEventListener("complete", (event: Event) => {
        handleCompletePayload((event as MessageEvent<string>).data || "");
      });

      eventSource.addEventListener("error", (event: Event) => {
        if (streamDoneRef.current) {
          if (sseStreamRef.current === eventSource) {
            eventSource.close();
            sseStreamRef.current = null;
          }
          return;
        }

        const rawData = (event as MessageEvent<string>).data || "";
        const message = rawData ? parseStreamMessage(rawData) : null;

        if (!rawData && !sseFallbackStartedRef.current) {
          sseFallbackStartedRef.current = true;
          if (sseStreamRef.current === eventSource) {
            eventSource.close();
            sseStreamRef.current = null;
          }
          startSseFallbackStream(
            normalizedJobName,
            activeBuildNumber,
            responsePayload,
            queueItemId,
          );
          return;
        }

        const failedBuild = /jenkins build failed/i.test(
          [message?.message, message?.detail].filter(Boolean).join(" "),
        );
        updateStreamState({
          isStreamingLogs: false,
          message: failedBuild
            ? `Deployment failed for ${responsePayload.name}.`
            : message?.message || "Live Jenkins streaming failed.",
          phase: "error",
          streamError:
            message?.detail ||
            message?.message ||
            "SSE stream failed before Jenkins build completed.",
          streamStatus: failedBuild ? "Build failed." : "Stream failed.",
        });
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      });
    }

    async function deployMonolith() {
      try {
        const envVarsForDeploy = normalizeEnvVarsForDeploy(envVars);

        if (envVarsForDeploy.error) {
          updateStreamState({
            isStreamingLogs: false,
            message: envVarsForDeploy.error,
            phase: "error",
            response: null,
            streamError: null,
            streamStatus: "Deployment could not start.",
          });
          return;
        }

        let requestInit: RequestInit;
        if (isZipSource) {
          const zipFile = getMonolithZipFile(zipFileId);
          if (!zipFile) {
            updateStreamState({
              isStreamingLogs: false,
              message: "The selected ZIP file is no longer available. Go back and choose the ZIP again.",
              phase: "error",
              response: null,
              streamError: null,
              streamStatus: "Deployment could not start.",
            });
            return;
          }

          const formData = new FormData();
          formData.set("architectureType", "monolithic");
          formData.set("sourceType", "ZIP_FILE");
          formData.set("projectName", resolvedProjectName);
          formData.set("repoFullName", repositoryLabel || zipLabel);
          formData.set("zipFileName", zipFile.name);
          formData.set("zipFile", zipFile, zipFile.name);
          formData.set("rootDirectory", monolithRootDirectory.trim() || ".");
          formData.set("enableSonarQubeScan", String(enableCodeQuality));
          formData.set("enableTrivyScan", String(enableVulnerabilityScan));
          formData.set("uploadDefectDojo", String(enableSecurityReport));
          if (envFileContent.trim().length > 0) {
            formData.set("envFileContent", envFileContent);
          }
          if (envVarsForDeploy.envVars.length > 0) {
            formData.set("envVars", JSON.stringify(envVarsForDeploy.envVars));
          }
          if (targetClusterId) {
            formData.set("targetClusterId", targetClusterId);
            formData.set("targetClusterName", targetClusterId.startsWith("cluster-") ? targetClusterId : `cluster-${targetClusterId}`);
          } else if (targetClusterName) {
            formData.set("targetClusterName", targetClusterName);
          }
          requestInit = { method: "POST", body: formData };
        } else {
          requestInit = {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              architectureType: "monolithic",
              branch: branchValue,
              envFileContent:
                envFileContent.trim().length > 0 ? envFileContent : undefined,
              envVars:
                envVarsForDeploy.envVars.length > 0
                  ? envVarsForDeploy.envVars
                  : undefined,
              projectName: resolvedProjectName,
              repoFullName: repositoryLabel,
              repoUrl: repositoryUrl,
              rootDirectory: monolithRootDirectory.trim() || ".",
              enableSonarQubeScan: enableCodeQuality,
              enableTrivyScan: enableVulnerabilityScan,
              uploadDefectDojo: enableSecurityReport,
              targetClusterId: targetClusterId || undefined,
              targetClusterName: targetClusterId
                ? targetClusterId.startsWith("cluster-")
                  ? targetClusterId
                  : `cluster-${targetClusterId}`
                : targetClusterName || undefined,
            }),
          };
        }

        const response = await fetch("/api/projects/monolithic", requestInit);
        const payload = await response.json().catch(() => null);
        const normalizedResponse = normalizeMonolithDeployResponse(payload);

        if (!response.ok || !normalizedResponse) {
          const reason = extractErrorMessage(
            payload,
            "The backend rejected the monolithic deployment request.",
          );
          updateStreamState({
            isStreamingLogs: false,
            message: reason,
            phase: "error",
            response: null,
            streamError: reason,
            streamStatus: "Deployment could not start.",
          });
          return;
        }

        updateStreamState({
          message: `Deployment queued for ${normalizedResponse.name}.`,
          phase: "queued",
          response: normalizedResponse,
        });

        if (normalizedResponse.queueItemId) {
          const nextUrl = new URL("/project/new/deploy", window.location.origin);
          nextUrl.searchParams.set("architecture", "monolith");
          nextUrl.searchParams.set("projectId", normalizedResponse.projectId);
          nextUrl.searchParams.set("projectName", normalizedResponse.name);
          nextUrl.searchParams.set("queueItemId", String(normalizedResponse.queueItemId));
          nextUrl.searchParams.set(
            "jenkinsJobName",
            resolveJenkinsJobName(normalizedResponse.jenkinsJobName),
          );
          if (repositoryLabel) {
            nextUrl.searchParams.set("repository", repositoryLabel);
          }
          router.replace(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);

          void startQueueLogStreaming(
            normalizedResponse,
            normalizedResponse.queueItemId,
          );
          return;
        }

        updateStreamState({
          isStreamingLogs: false,
          message: "Live logs could not start because the queue item ID is missing.",
          phase: "error",
          response: normalizedResponse,
          streamError:
            "Live logs could not start because the queue item ID is missing.",
          streamStatus: "Deployment started without log streaming.",
        });
      } catch {
        updateStreamState({
          isStreamingLogs: false,
          message: "The deployment request could not reach the backend.",
          phase: "error",
          response: null,
          streamError: null,
          streamStatus: "Deployment could not start.",
        });
      }
    }

    if (queuedDeploymentResponse && queuedDeploymentResponse.queueItemId) {
      void startQueueLogStreaming(
        queuedDeploymentResponse,
        queuedDeploymentResponse.queueItemId,
      );
      return;
    }

    void deployMonolith();
  }, [
    branchValue,
    deployment.phase,
    dispatch,
    envFileContent,
    envVars,
    hasQueuedDeploymentContext,
    isZipSource,
    normalizedQueuedJobName,
    normalizedQueuedProjectName,
    projectName,
    queueItemId,
    queuedProjectId,
    resolvedProjectName,
    repositoryLabel,
    repositoryUrl,
    router,
    selectedRepository,
    zipFileId,
    zipLabel,
  ]);

  const isBusy =
    deployment.phase === "submitting" ||
    deployment.phase === "queued" ||
    deployment.phase === "streaming";
  const statusTitle =
    deployment.phase === "error"
      ? "Deployment failed"
      : deployment.phase === "success"
        ? "Deployment completed"
        : "Deploying monolith";

  const deploymentSteps = [
    "Queued in Jenkins",
    "Building & Scanning",
    "Deploying to Cluster",
  ];
  const activeStepIndex = useMemo(() => {
    if (deployment.phase === "success") return 3;
    const output = (deployment.streamOutput || "").toLowerCase();
    if (
      output.includes("update-gitops") ||
      output.includes("gitops") ||
      output.includes("argocd") ||
      output.includes("deploying to") ||
      output.includes("helm")
    ) {
      return 2;
    }
    if (deployment.phase === "streaming" || deployment.currentBuildNumber || output.length > 0) {
      return 1;
    }
    return 0;
  }, [deployment.phase, deployment.streamOutput, deployment.currentBuildNumber]);

  const allLogEntries = useMemo(
    () => toEnterpriseLogEntries(deployment.streamOutput),
    [deployment.streamOutput],
  );

  const logLevelCounts = useMemo(() => {
    let error = 0;
    let warn = 0;
    let success = 0;
    for (const entry of allLogEntries) {
      if (entry.level === "error") error++;
      else if (entry.level === "warn") warn++;
      else if (entry.level === "success") success++;
    }
    return { all: allLogEntries.length, error, warn, success };
  }, [allLogEntries]);

  const filteredLogEntries = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return allLogEntries.filter((entry) => {
      if (logFilter !== "all" && entry.level !== logFilter) return false;
      if (q && !entry.message.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allLogEntries, logFilter, logSearch]);

  const handleCopyLogs = async () => {
    if (!deployment.streamOutput) return;
    try {
      await navigator.clipboard.writeText(deployment.streamOutput);
      setCopiedLogs(true);
      window.setTimeout(() => setCopiedLogs(false), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleStopLogs = () => {
    if (wsStreamRef.current) {
      wsStreamRef.current.close(1000, "Stopped by user");
      wsStreamRef.current = null;
    }
    if (sseStreamRef.current) {
      sseStreamRef.current.close();
      sseStreamRef.current = null;
    }
    dispatch(
      updateProjectSetupMonolithDeployment({
        isStreamingLogs: false,
        message: "Log stream stopped.",
        phase: deployment.phase === "success" ? "success" : "error",
        streamStatus: "Stream stopped.",
      }),
    );
  };

  return (
    <section
      className="grid w-full gap-5"
      style={{
        minHeight: "calc(100vh - 150px)",
      }}
    >
      <SetupFlowHeader
        backHref="/project/new/setup?architecture=monolith"
        title="Deploy Monolith"
        description={t("The repository is locked in. We’re submitting the deployment and streaming the live Jenkins output.")}
        currentStep={3}
        steps={monolithFlowSteps}
      />

      {diagnosis ? (
        <div className="mx-auto w-full max-w-[1140px]">
          <ProblemBox projectId={startedProjectId} diagnosis={diagnosis} linkToLog={diagnosis.source === "app"} />
        </div>
      ) : null}

      <article
        className="grid w-full gap-5 rounded-2xl border border-(--dashboard-border)"
        style={{
          width: "min(100%, 1140px)",
          margin: "0 auto",
          padding: "24px",
          background:
            "var(--dashboard-panel)",
        }}
      >
        {/* Top Standard Header Bar (Matches Microservice Deploy UI) */}
        <header className="flex items-start justify-between gap-4 flex-wrap border-b border-(--dashboard-border-soft) pb-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span
              className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-xl border"
              style={{
                width: 42,
                height: 42,
                borderColor:
                  deployment.phase === "error"
                    ? "color-mix(in srgb, #e11d48 35%, var(--dashboard-border) 65%)"
                    : deployment.phase === "success"
                      ? "color-mix(in srgb, #10b981 35%, var(--dashboard-border) 65%)"
                      : "var(--dashboard-border)",
                background:
                  deployment.phase === "error"
                    ? "color-mix(in srgb, #e11d48 12%, var(--dashboard-panel) 88%)"
                    : deployment.phase === "success"
                      ? "color-mix(in srgb, #10b981 12%, var(--dashboard-panel) 88%)"
                      : "var(--dashboard-accent-soft)",
                color:
                  deployment.phase === "error"
                    ? "#e11d48"
                    : deployment.phase === "success"
                      ? "#10b981"
                      : "var(--dashboard-accent)",
              }}
            >
              {deployment.phase === "error" ? (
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
                  {resolvedProjectName || t(statusTitle)}
                </h1>

                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    borderColor:
                      deployment.phase === "error"
                        ? "color-mix(in srgb, #e11d48 35%, var(--dashboard-border) 65%)"
                        : deployment.phase === "success"
                          ? "color-mix(in srgb, #10b981 35%, var(--dashboard-border) 65%)"
                          : "var(--dashboard-border)",
                    background:
                      deployment.phase === "error"
                        ? "color-mix(in srgb, #e11d48 10%, var(--dashboard-panel) 90%)"
                        : deployment.phase === "success"
                          ? "color-mix(in srgb, #10b981 10%, var(--dashboard-panel) 90%)"
                          : "color-mix(in srgb, var(--dashboard-accent) 10%, var(--dashboard-panel) 90%)",
                    color:
                      deployment.phase === "error"
                        ? "#e11d48"
                        : deployment.phase === "success"
                          ? "#10b981"
                          : "var(--dashboard-accent)",
                  }}
                >
                  {deployment.phase === "error" ? (
                    <AlertTriangle size={11} />
                  ) : deployment.phase === "success" ? (
                    <CheckCircle2 size={11} />
                  ) : (
                    <Sparkles size={11} />
                  )}
                  {t(statusTitle)}
                </span>

                {deployment.currentBuildNumber ? (
                  <span
                    className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-[11px] font-mono"
                    style={{
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Build #{deployment.currentBuildNumber}
                  </span>
                ) : deployment.currentQueueItem ? (
                  <span
                    className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-[11px] font-mono"
                    style={{
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {t("Queue #")}{deployment.currentQueueItem}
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
                    {t(repositoryLabel)} · {branchValue}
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
                {t(deployment.streamStatus) || t(defaultMonolithStreamStatus)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {deployment.isStreamingLogs ? (
              <button
                type="button"
                onClick={handleStopLogs}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-(--dashboard-border) px-3 text-xs font-medium transition hover:opacity-85"
                style={{
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-text)",
                }}
              >
                <Square size={12} />
                {t("Stop logs")}
              </button>
            ) : null}

            <Link
              href="/project/new/setup?architecture=monolith"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-(--dashboard-border) px-3 text-xs font-medium no-underline transition hover:opacity-85"
              style={{
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
              }}
            >
              <ArrowLeft size={14} />
              {t("Back to form")}
            </Link>
          </div>
        </header>

        {/* Horizontal 3-Stage Pipeline Bar */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {deploymentSteps.map((stepLabel, idx) => {
            const isDone = activeStepIndex > idx;
            const isActive = activeStepIndex === idx && deployment.phase !== "error";
            const isFailed = activeStepIndex === idx && deployment.phase === "error";
            return (
              <div
                key={stepLabel}
                className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors"
                style={{
                  borderColor: isFailed
                    ? "color-mix(in srgb, #e11d48 40%, var(--dashboard-border) 60%)"
                    : isActive
                      ? "var(--dashboard-accent)"
                      : isDone
                        ? "color-mix(in srgb, #10b981 40%, var(--dashboard-border) 60%)"
                        : "var(--dashboard-border)",
                  background: isFailed
                    ? "color-mix(in srgb, #e11d48 8%, var(--dashboard-panel) 92%)"
                    : isActive
                      ? "color-mix(in srgb, var(--dashboard-accent) 8%, var(--dashboard-panel) 92%)"
                      : isDone
                        ? "color-mix(in srgb, #10b981 8%, var(--dashboard-panel) 92%)"
                        : "var(--dashboard-panel)",
                  color: isFailed
                    ? "#e11d48"
                    : isActive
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
                      background: isFailed
                        ? "rgba(225, 29, 72, 0.16)"
                        : isDone
                          ? "rgba(16, 185, 129, 0.16)"
                          : isActive
                            ? "color-mix(in srgb, var(--dashboard-accent) 16%, transparent)"
                            : "var(--dashboard-panel-soft)",
                    }}
                  >
                    {isFailed ? (
                      <AlertTriangle size={12} />
                    ) : isDone ? (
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
                  {isFailed ? t("Failed") : isDone ? t("Done") : isActive ? t("Running") : t("Pending")}
                </span>
              </div>
            );
          })}
        </div>

        {deployment.streamError && !diagnosis ? (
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
              <span>{t(deployment.streamError)}</span>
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
                {deployment.currentStreamJobName ? (
                  <span className="rounded-full border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {deployment.currentStreamJobName}
                  </span>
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

              {deployment.streamOutput ? (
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

          <div
            ref={streamLogContainerRef}
            className="overflow-hidden rounded-b-xl"
            style={{ height: 460 }}
          >
            {deployment.streamOutput ? (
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
                    {deployment.phase === "error" ? (
                      <>
                        <AlertTriangle size={13} className="text-rose-700 dark:text-rose-300" />
                        <span>{t("Deployment stopped before log output began")}</span>
                      </>
                    ) : (
                      <>
                        <LoaderCircle size={13} className="animate-spin text-sky-700 dark:text-sky-300" />
                        <span>{t("Waiting for the first deployment log line...")}</span>
                      </>
                    )}
                  </div>
                  <span className="text-xs text-soft">
                    {deployment.phase === "error"
                      ? t(deployment.streamError) || t("Check the deployment error message above and try again from the form.")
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
            {t("Streaming via Jenkins · Auto-redirects when deployment is ready")}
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
            {deployment.message || t(deployment.streamStatus) || t(defaultMonolithStreamStatus)}
          </span>
        </footer>
      </article>
    </section>
  );
}
