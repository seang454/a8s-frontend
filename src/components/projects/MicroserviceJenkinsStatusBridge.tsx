"use client";

import { useEffect, useRef } from "react";
import {
  buildJenkinsQueueSseUrl,
  parsePositiveInteger,
  parseStreamMessage,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import {
  clearMicroserviceDeploymentFailure,
  markMicroserviceDeploymentCompleted,
  readPendingMicroserviceJenkinsContext,
  storeMicroserviceDeploymentFailure,
} from "@/lib/microservice-jenkins-context";

const PENDING_PROJECT_STATUSES = new Set([
  "BUILDING",
  "DEPLOYING",
  "INITIALIZING",
  "PENDING",
  "STARTING",
  "WAITING",
]);

function normalizeJenkinsBuildResult(result: string | null | undefined) {
  const normalized = result?.trim().toUpperCase() || "";
  return normalized || "UNKNOWN";
}

function extractJenkinsFailureMessage(detail: string | null | undefined) {
  const content = detail?.trim();
  if (!content) {
    return null;
  }

  const finishedMatch = content.match(
    /finished with result\s+(FAILURE|ABORTED|UNSTABLE|NOT_BUILT)/i,
  );
  if (finishedMatch) {
    return `Jenkins finished with ${finishedMatch[1].toUpperCase()}.`;
  }

  if (/script returned exit code\s+\d+/i.test(content)) {
    return "Jenkins pipeline exited with a non-zero status.";
  }

  if (/NoSuchMethodError/i.test(content)) {
    return "Jenkins pipeline failed with a NoSuchMethodError.";
  }

  if (/Pipeline error/i.test(content)) {
    return "Jenkins reported a pipeline error.";
  }

  if (/BUILD FAILURE/i.test(content)) {
    return "Jenkins reported a build failure.";
  }

  if (/jenkins build failed|failure|failed|aborted|unstable|not_built/i.test(content)) {
    return content;
  }

  return null;
}

type MicroserviceJenkinsStatusBridgeProps = {
  projectId: string | null | undefined;
  status: string | null | undefined;
  queueItemId: string | number | null | undefined;
  jenkinsJobName: string | null | undefined;
  onTerminalState?: () => void;
};

export function MicroserviceJenkinsStatusBridge({
  projectId,
  status,
  queueItemId,
  jenkinsJobName,
  onTerminalState,
}: MicroserviceJenkinsStatusBridgeProps) {
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    if (typeof window === "undefined") {
      return;
    }

    const normalizedProjectId = projectId?.trim();
    if (!normalizedProjectId) {
      return;
    }

    const normalizedStatus = status?.trim().toUpperCase() || "";
    const pendingContext = readPendingMicroserviceJenkinsContext(normalizedProjectId);
    const effectiveQueueItemId =
      pendingContext?.queueItemId ?? parsePositiveInteger(queueItemId);
    const effectiveJobName = resolveJenkinsJobName(
      pendingContext?.jenkinsJobName || jenkinsJobName || "deploy-microservices",
    );

    if (
      !effectiveQueueItemId ||
      (!PENDING_PROJECT_STATUSES.has(normalizedStatus) && !pendingContext)
    ) {
      return;
    }

    const eventSource = new EventSource(
      buildJenkinsQueueSseUrl(effectiveJobName, effectiveQueueItemId),
    );
    eventSourceRef.current = eventSource;
    let streamDone = false;

    eventSource.addEventListener("done", (event: Event) => {
      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      const buildResult = normalizeJenkinsBuildResult(message?.result);
      streamDone = true;
      markMicroserviceDeploymentCompleted(
        normalizedProjectId,
        effectiveQueueItemId,
      );

      if (buildResult === "SUCCESS") {
        clearMicroserviceDeploymentFailure(normalizedProjectId);
      } else {
        storeMicroserviceDeploymentFailure({
          projectId: normalizedProjectId,
          jenkinsJobName: effectiveJobName,
          queueItemId: effectiveQueueItemId,
          message: `Jenkins finished with ${buildResult}.`,
        });
      }

      if (eventSourceRef.current === eventSource) {
        eventSource.close();
        eventSourceRef.current = null;
      }
      onTerminalState?.();
    });

    eventSource.addEventListener("error", (event: Event) => {
      if (streamDone) {
        return;
      }

      const message = parseStreamMessage(
        (event as MessageEvent<string>).data || "",
      );
      const detail =
        message?.detail ||
        message?.message ||
        "The Jenkins log stream closed before completion.";
      const failureMessage = extractJenkinsFailureMessage(detail);

      if (!failureMessage) {
        return;
      }

      streamDone = true;
      markMicroserviceDeploymentCompleted(
        normalizedProjectId,
        effectiveQueueItemId,
      );
      storeMicroserviceDeploymentFailure({
        projectId: normalizedProjectId,
        jenkinsJobName: effectiveJobName,
        queueItemId: effectiveQueueItemId,
        message: failureMessage,
      });

      if (eventSourceRef.current === eventSource) {
        eventSource.close();
        eventSourceRef.current = null;
      }
      onTerminalState?.();
    });

    return () => {
      streamDone = true;
      if (eventSourceRef.current === eventSource) {
        eventSourceRef.current = null;
      }
      eventSource.close();
    };
  }, [jenkinsJobName, onTerminalState, projectId, queueItemId, status]);

  return null;
}
