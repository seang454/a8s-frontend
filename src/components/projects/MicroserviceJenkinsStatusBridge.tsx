"use client";

import { useEffect, useRef } from "react";
import {
  buildJenkinsQueueSseUrl,
  parsePositiveInteger,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import { followJenkinsLog } from "@/lib/jenkins-log-stream";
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
  // Kept in a ref: a page that passes a new function on every render must not open the log again each time.
  const onTerminalStateRef = useRef(onTerminalState);
  useEffect(() => {
    onTerminalStateRef.current = onTerminalState;
  });

  useEffect(() => {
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

    return followJenkinsLog(
      buildJenkinsQueueSseUrl(effectiveJobName, effectiveQueueItemId),
      {
        onDone: (message) => {
          const buildResult = normalizeJenkinsBuildResult(message?.result);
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
          onTerminalStateRef.current?.();
        },
        onError: (detail) => {
          const failureMessage = extractJenkinsFailureMessage(detail);
          if (!failureMessage) {
            return;
          }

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
          onTerminalStateRef.current?.();
        },
      },
    );
  }, [jenkinsJobName, projectId, queueItemId, status]);

  return null;
}
