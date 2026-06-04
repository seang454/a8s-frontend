type StoredMicroserviceJenkinsContext = {
  jenkinsJobName: string | null;
  queueItemId: number | null;
  updatedAt: number;
};

type StoredMicroserviceDeploymentFailure = {
  jenkinsJobName: string | null;
  queueItemId: number | null;
  message: string | null;
  updatedAt: number;
};

const STORAGE_PREFIX = "a8s:microservice-jenkins-context:";
const FAILURE_STORAGE_PREFIX = "a8s:microservice-jenkins-failure:";
const MAX_CONTEXT_AGE_MS = 6 * 60 * 60 * 1000;
const STATUS_CHANGE_EVENT = "a8s:microservice-jenkins-status-changed";

function getStorageKey(projectId: string) {
  return `${STORAGE_PREFIX}${projectId}`;
}

function getFailureStorageKey(projectId: string) {
  return `${FAILURE_STORAGE_PREFIX}${projectId}`;
}

function getDeploymentCompletionStorageKey(
  projectId: string,
  queueItemId: number,
) {
  return `a8s-microservice-deployment-complete:${projectId}:${queueItemId}`;
}

export function markMicroserviceDeploymentCompleted(
  projectId: string | null | undefined,
  queueItemId: number | null | undefined,
) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedProjectId = projectId?.trim();
  if (
    !normalizedProjectId ||
    typeof queueItemId !== "number" ||
    !Number.isInteger(queueItemId) ||
    queueItemId <= 0
  ) {
    return;
  }

  window.sessionStorage.setItem(
    getDeploymentCompletionStorageKey(normalizedProjectId, queueItemId),
    "true",
  );
  notifyMicroserviceStatusChange(normalizedProjectId);
}

function notifyMicroserviceStatusChange(
  projectId: string | null | undefined,
) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(STATUS_CHANGE_EVENT, {
      detail: { projectId: normalizedProjectId },
    }),
  );
}

function isRelevantStorageKey(
  key: string | null,
  projectId: string | null | undefined,
) {
  if (!key) {
    return false;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return true;
  }

  return (
    key === getStorageKey(normalizedProjectId) ||
    key === getFailureStorageKey(normalizedProjectId) ||
    key.startsWith(`a8s-microservice-deployment-complete:${normalizedProjectId}:`)
  );
}

export function subscribeMicroserviceStatusChanges(
  projectId: string | null | undefined,
  onChange: () => void,
) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (isRelevantStorageKey(event.key, projectId)) {
      onChange();
    }
  };

  const handleCustomEvent = (event: Event) => {
    const detail = (event as CustomEvent<{ projectId?: string | null }>).detail;
    if (!projectId || detail?.projectId === projectId.trim()) {
      onChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STATUS_CHANGE_EVENT, handleCustomEvent as EventListener);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(
      STATUS_CHANGE_EVENT,
      handleCustomEvent as EventListener,
    );
  };
}

export function storeMicroserviceJenkinsContext(input: {
  projectId: string | null | undefined;
  jenkinsJobName: string | null | undefined;
  queueItemId: number | null | undefined;
}) {
  if (typeof window === "undefined") {
    return;
  }

  const projectId = input.projectId?.trim();
  if (!projectId) {
    return;
  }

  const payload: StoredMicroserviceJenkinsContext = {
    jenkinsJobName: input.jenkinsJobName?.trim() || null,
    queueItemId:
      typeof input.queueItemId === "number" && Number.isInteger(input.queueItemId) && input.queueItemId > 0
        ? input.queueItemId
        : null,
    updatedAt: Date.now(),
  };

  window.localStorage.setItem(getStorageKey(projectId), JSON.stringify(payload));
  window.localStorage.removeItem(getFailureStorageKey(projectId));
  notifyMicroserviceStatusChange(projectId);
}

export function readMicroserviceJenkinsContext(projectId: string | null | undefined) {
  if (typeof window === "undefined") {
    return null;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return null;
  }

  const rawValue = window.localStorage.getItem(getStorageKey(normalizedProjectId));
  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<StoredMicroserviceJenkinsContext> | null;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const updatedAt =
      typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0;
    if (!updatedAt || Date.now() - updatedAt > MAX_CONTEXT_AGE_MS) {
      window.localStorage.removeItem(getStorageKey(normalizedProjectId));
      notifyMicroserviceStatusChange(normalizedProjectId);
      return null;
    }

    return {
      jenkinsJobName:
        typeof parsed.jenkinsJobName === "string" && parsed.jenkinsJobName.trim()
          ? parsed.jenkinsJobName.trim()
          : null,
      queueItemId:
        typeof parsed.queueItemId === "number" &&
        Number.isInteger(parsed.queueItemId) &&
        parsed.queueItemId > 0
          ? parsed.queueItemId
          : null,
      updatedAt,
    } satisfies StoredMicroserviceJenkinsContext;
  } catch {
    return null;
  }
}

export function readPendingMicroserviceJenkinsContext(
  projectId: string | null | undefined,
) {
  const context = readMicroserviceJenkinsContext(projectId);
  if (!context?.queueItemId || typeof window === "undefined") {
    return null;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return null;
  }

  const completionKey = getDeploymentCompletionStorageKey(
    normalizedProjectId,
    context.queueItemId,
  );

  if (window.sessionStorage.getItem(completionKey) === "true") {
    return null;
  }

  return context;
}

export function clearMicroserviceJenkinsContext(projectId: string | null | undefined) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return;
  }

  window.localStorage.removeItem(getStorageKey(normalizedProjectId));
  notifyMicroserviceStatusChange(normalizedProjectId);
}

export function storeMicroserviceDeploymentFailure(input: {
  projectId: string | null | undefined;
  jenkinsJobName: string | null | undefined;
  queueItemId: number | null | undefined;
  message: string | null | undefined;
}) {
  if (typeof window === "undefined") {
    return;
  }

  const projectId = input.projectId?.trim();
  if (!projectId) {
    return;
  }

  const payload: StoredMicroserviceDeploymentFailure = {
    jenkinsJobName: input.jenkinsJobName?.trim() || null,
    queueItemId:
      typeof input.queueItemId === "number" && Number.isInteger(input.queueItemId) && input.queueItemId > 0
        ? input.queueItemId
        : null,
    message: input.message?.trim() || null,
    updatedAt: Date.now(),
  };

  window.localStorage.setItem(getFailureStorageKey(projectId), JSON.stringify(payload));
  notifyMicroserviceStatusChange(projectId);
}

export function readMicroserviceDeploymentFailure(
  projectId: string | null | undefined,
) {
  if (typeof window === "undefined") {
    return null;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return null;
  }

  const rawValue = window.localStorage.getItem(getFailureStorageKey(normalizedProjectId));
  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<StoredMicroserviceDeploymentFailure> | null;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const updatedAt =
      typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0;
    if (!updatedAt || Date.now() - updatedAt > MAX_CONTEXT_AGE_MS) {
      window.localStorage.removeItem(getFailureStorageKey(normalizedProjectId));
      notifyMicroserviceStatusChange(normalizedProjectId);
      return null;
    }

    return {
      jenkinsJobName:
        typeof parsed.jenkinsJobName === "string" && parsed.jenkinsJobName.trim()
          ? parsed.jenkinsJobName.trim()
          : null,
      queueItemId:
        typeof parsed.queueItemId === "number" &&
        Number.isInteger(parsed.queueItemId) &&
        parsed.queueItemId > 0
          ? parsed.queueItemId
          : null,
      message:
        typeof parsed.message === "string" && parsed.message.trim()
          ? parsed.message.trim()
          : null,
      updatedAt,
    } satisfies StoredMicroserviceDeploymentFailure;
  } catch {
    return null;
  }
}

export function clearMicroserviceDeploymentFailure(
  projectId: string | null | undefined,
) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return;
  }

  window.localStorage.removeItem(getFailureStorageKey(normalizedProjectId));
  notifyMicroserviceStatusChange(normalizedProjectId);
}

export function resolveStoredMicroserviceDisplayStatus(input: {
  projectId: string | null | undefined;
  status: string | null | undefined;
  deployUrl?: string | null | undefined;
  readinessReady?: boolean | null | undefined;
}) {
  const baseStatus = input.status?.trim() || "PENDING";

  if (readPendingMicroserviceJenkinsContext(input.projectId)) {
    return "BUILDING";
  }

  if (readMicroserviceDeploymentFailure(input.projectId)) {
    const runtimeReady = Boolean(input.readinessReady) || Boolean(input.deployUrl?.trim());
    return runtimeReady ? "DEPLOY_FAILED_READY" : "FAILED";
  }

  return baseStatus;
}
