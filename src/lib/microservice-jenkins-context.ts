type StoredMicroserviceJenkinsContext = {
  jenkinsJobName: string | null;
  queueItemId: number | null;
  updatedAt: number;
};

const STORAGE_PREFIX = "a8s:microservice-jenkins-context:";
const MAX_CONTEXT_AGE_MS = 6 * 60 * 60 * 1000;

function getStorageKey(projectId: string) {
  return `${STORAGE_PREFIX}${projectId}`;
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

export function clearMicroserviceJenkinsContext(projectId: string | null | undefined) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedProjectId = projectId?.trim();
  if (!normalizedProjectId) {
    return;
  }

  window.localStorage.removeItem(getStorageKey(normalizedProjectId));
}
