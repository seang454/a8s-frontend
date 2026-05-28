"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Sparkles,
  Square,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { getMonolithZipFile } from "@/lib/monolith-zip-file-cache";
import {
  buildJenkinsQueueWsUrl,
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
  selectProjectSetupMonolithDeployment,
  selectProjectSetupMonolithEnvFileContent,
  selectProjectSetupMonolithEnvVars,
  selectProjectSetupMonolithSourceType,
  selectProjectSetupMonolithZipFileId,
  selectProjectSetupMonolithZipFileName,
  selectProjectSetupMonolithZipSourceName,
  selectProjectSetupProjectName,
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

  const trivyCriticalMatch = content.match(
    /Total:\s*\d+\s*\(CRITICAL:\s*(\d+)\)/i,
  );
  if (trivyCriticalMatch) {
    const criticalCount = Number.parseInt(trivyCriticalMatch[1] || "0", 10);
    if (Number.isFinite(criticalCount) && criticalCount > 0) {
      const noun = criticalCount === 1 ? "vulnerability" : "vulnerabilities";
      return `Deployment blocked by Trivy security gate: ${criticalCount} CRITICAL ${noun} detected.`;
    }
  }

  if (/trivy/i.test(content) && /critical/i.test(content) && /vulnerabilities?/i.test(content)) {
    return "Deployment blocked by Trivy security gate due to CRITICAL vulnerabilities.";
  }

  if (/script returned exit code\s+\d+/i.test(content)) {
    return "Jenkins pipeline exited with a non-zero status.";
  }

  return null;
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
  const dispatch = useAppDispatch();
  const router = useRouter();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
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
    (isZipSource ? zipLabel : "") ||
    (selectedRepository ? suggestProjectName(selectedRepository) : "");

  useEffect(() => {
    if (!streamLogContainerRef.current) {
      return;
    }

    streamLogContainerRef.current.scrollTop =
      streamLogContainerRef.current.scrollHeight;
  }, [deployment.streamOutput]);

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
      buildNumber: number,
      responsePayload: MonolithDeployResponse,
    ) {
      if (typeof window === "undefined" || sseStreamRef.current) {
        return;
      }

      const eventSource = new EventSource(buildJenkinsSseUrl(jobName, buildNumber));
      sseStreamRef.current = eventSource;
      updateStreamState({
        isStreamingLogs: true,
        phase: "streaming",
        streamError: null,
        streamStatus: `WebSocket disconnected. Continuing via SSE for Jenkins build #${buildNumber}...`,
      });

      eventSource.addEventListener("open", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (typeof message?.build === "number") {
          updateStreamState({ currentBuildNumber: message.build });
        }
        if (typeof message?.job === "string" && message.job.trim()) {
          updateStreamState({ currentStreamJobName: message.job.trim() });
        }
      });

      eventSource.addEventListener("log", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        if (message?.chunk) {
          notePotentialBuildFailure(message.chunk);
          dispatch(appendProjectSetupMonolithStreamOutput(message.chunk));
        }
      });

      eventSource.addEventListener("queued", (event: Event) => {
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

      eventSource.addEventListener("done", (event: Event) => {
        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
        handleBuildStreamDone(message, responsePayload);
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
      });

      eventSource.addEventListener("error", (event: Event) => {
        if (streamDoneRef.current) {
          if (sseStreamRef.current === eventSource) {
            eventSource.close();
            sseStreamRef.current = null;
          }
          return;
        }

        const message = parseStreamMessage(
          (event as MessageEvent<string>).data || "",
        );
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
            "SSE stream failed. Please run deployment again.",
          streamStatus: failedBuild ? "Build failed." : "Stream failed.",
        });
        if (sseStreamRef.current === eventSource) {
          eventSource.close();
          sseStreamRef.current = null;
        }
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

      let streamToken: string;
      let wsBaseUrl: string;
      try {
        const streamAuth = await resolveJenkinsWsToken();
        streamToken = streamAuth.token;
        wsBaseUrl = streamAuth.wsBaseUrl;
      } catch (error) {
        updateStreamState({
          isStreamingLogs: false,
          message: "Could not open live Jenkins logs.",
          phase: "error",
          streamError:
            error instanceof Error
              ? error.message
              : "Could not resolve Jenkins stream credentials.",
          streamStatus: "Stream failed.",
        });
        return;
      }

      const socket = new WebSocket(
        buildJenkinsQueueWsUrl(wsBaseUrl, normalizedJobName, queueItemId, streamToken),
      );
      wsStreamRef.current = socket;
      let activeBuildNumber: number | null = null;

      socket.onmessage = (event: MessageEvent<string>) => {
        const message = parseStreamMessage(event.data) as JenkinsStreamMessage | null;

        if (!message) {
          dispatch(
            appendProjectSetupMonolithStreamOutput(
              sanitizeJenkinsConsoleText(event.data),
            ),
          );
          return;
        }

        switch (message.type) {
          case "queued":
            if (typeof message.queueItemId === "number") {
              updateStreamState({ currentQueueItem: message.queueItemId });
            }
            updateStreamState({
              phase: "queued",
              streamStatus: message.message || "Still waiting in Jenkins queue...",
            });
            return;
          case "open":
            if (typeof message.build === "number") {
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
            return;
          case "log":
            if (message.chunk) {
              notePotentialBuildFailure(message.chunk);
              dispatch(appendProjectSetupMonolithStreamOutput(message.chunk));
            }
            return;
          case "heartbeat":
            updateStreamState({
              phase: "streaming",
              streamStatus: activeBuildNumber
                ? `Streaming Jenkins build #${activeBuildNumber}...`
                : "Streaming Jenkins logs...",
            });
            return;
          case "done":
            handleBuildStreamDone(message, responsePayload);
            if (wsStreamRef.current === socket) {
              wsStreamRef.current = null;
            }
            socket.close(1000, "Log stream completed");
            return;
          case "error":
            streamDoneRef.current = true;
            const failedBuild = /jenkins build failed/i.test(
              [message.message, message.detail].filter(Boolean).join(" "),
            );
            updateStreamState({
              isStreamingLogs: false,
              message: failedBuild
                ? `Deployment failed for ${responsePayload.name}.`
                : "Live Jenkins streaming failed.",
              phase: "error",
              streamError:
                message.detail || message.message || "WebSocket stream failed.",
              streamStatus: failedBuild ? "Build failed." : "Stream failed.",
            });
            if (wsStreamRef.current === socket) {
              wsStreamRef.current = null;
            }
            socket.close(1011, "Log stream failed");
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
          startSseFallbackStream(
            normalizedJobName,
            activeBuildNumber,
            responsePayload,
          );
          return;
        }

        updateStreamState({
          isStreamingLogs: false,
          message: "Live Jenkins streaming failed.",
          phase: "error",
          streamError:
            "WebSocket stream failed before Jenkins build number was resolved.",
          streamStatus: "Stream failed.",
        });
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
          startSseFallbackStream(
            normalizedJobName,
            activeBuildNumber,
            responsePayload,
          );
          return;
        }

        updateStreamState({
          isStreamingLogs: false,
          message: "Live Jenkins streaming closed unexpectedly.",
          phase: "error",
          streamStatus: "Stream closed.",
        });
      };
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
          if (envFileContent.trim().length > 0) {
            formData.set("envFileContent", envFileContent);
          }
          if (envVarsForDeploy.envVars.length > 0) {
            formData.set("envVars", JSON.stringify(envVarsForDeploy.envVars));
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
            }),
          };
        }

        const response = await fetch("/api/projects/monolithic", requestInit);
        const payload = await response.json().catch(() => null);
        const normalizedResponse = normalizeMonolithDeployResponse(payload);

        if (!response.ok || !normalizedResponse) {
          updateStreamState({
            isStreamingLogs: false,
            message: extractErrorMessage(
              payload,
              "The backend rejected the monolithic deployment request.",
            ),
            phase: "error",
            response: null,
            streamError: null,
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

  return (
    <section
      className="grid w-full gap-6"
      style={{
        minHeight: "calc(100vh - 150px)",
      }}
    >
      <SetupFlowHeader
        backHref="/project/new/setup?architecture=monolith"
        title="Deploy Monolith"
        description="The repository is locked in. We’re submitting the deployment and streaming the live Jenkins output."
        currentStep={3}
        steps={monolithFlowSteps}
      />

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
              color:
                deployment.phase === "error"
                  ? "#f87171"
                  : deployment.phase === "success"
                    ? "#34d399"
                    : "var(--dashboard-accent)",
            }}
          >
            {deployment.phase === "error" ? (
              <AlertTriangle size={14} />
            ) : deployment.phase === "success" ? (
              <CheckCircle2 size={14} />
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
                  deployment.phase === "error"
                    ? "color-mix(in srgb, #ef4444 18%, var(--dashboard-panel) 82%)"
                    : "var(--dashboard-accent-soft)",
                color:
                  deployment.phase === "error"
                    ? "#f87171"
                    : "var(--dashboard-accent)",
              }}
            >
              {deployment.phase === "error" ? (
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
                {deployment.streamStatus || defaultMonolithStreamStatus}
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
            <span>{resolvedProjectName}</span>
            <span>·</span>
            <span>{repositoryLabel}</span>
            <span>·</span>
            <span>{branchValue}</span>
          </div>
        </div>

        <div
          className="grid gap-3"
          style={{
            paddingTop: 6,
            borderTop: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1">
              <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                Streaming logs
              </strong>
              <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                The backend is rendering Helm values, applying the release, and streaming deployment progress in real time.
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {deployment.currentStreamJobName ? (
                <span
                  className="type-caption"
                  style={{
                    padding: "4px 8px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  Job: {deployment.currentStreamJobName}
                </span>
              ) : null}
              {deployment.currentQueueItem ? (
                <span
                  className="type-caption"
                  style={{
                    padding: "4px 8px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  Queue: {deployment.currentQueueItem}
                </span>
              ) : null}
              {deployment.currentBuildNumber ? (
                <span
                  className="type-caption"
                  style={{
                    padding: "4px 8px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  Build: {deployment.currentBuildNumber}
                </span>
              ) : null}
            </div>
          </div>

          {deployment.streamError ? (
            <div
              className="grid gap-1 rounded-[var(--radius-lg)] border"
              style={{
                padding: "10px 12px",
                borderColor: "color-mix(in srgb, #ef4444 28%, var(--dashboard-border) 72%)",
                background: "color-mix(in srgb, #ef4444 10%, transparent)",
              }}
            >
              <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                {deployment.streamError}
              </span>
            </div>
          ) : null}

          <div
            ref={streamLogContainerRef}
            className="m-0 overflow-hidden rounded-[var(--radius-lg)] border border-(--dashboard-border)"
            style={{
              height: 320,
            }}
          >
            {deployment.streamOutput ? (
              <EnterpriseLogViewer
                entries={toEnterpriseLogEntries(deployment.streamOutput)}
                height={320}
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
                  fontSize: 13,
                }}
              >
                Waiting for Jenkins log output...
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            href="/project/new/setup?architecture=monolith"
            className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
            style={{
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              ...typography.bodySm,
            }}
          >
            <ArrowLeft size={15} />
            Back to form
          </Link>

          <button
            type="button"
            onClick={() => {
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
            }}
            disabled={!deployment.isStreamingLogs}
            className="inline-flex min-h-10 items-center justify-center gap-2"
            style={{
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              cursor: deployment.isStreamingLogs ? "pointer" : "not-allowed",
              opacity: deployment.isStreamingLogs ? 1 : 0.6,
              ...typography.bodySm,
            }}
          >
            <Square size={13} />
            Stop logs
          </button>
        </div>
      </article>
    </section>
  );
}
