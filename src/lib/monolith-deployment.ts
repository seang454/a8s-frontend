import type {
  JenkinsStreamMessage,
  MonolithDeployResponse,
} from "@/types/monolith-deployment";
import { toProjectName } from "@/lib/project-name";
import type { RepositoryListItem } from "@/store/slices/repo-import-slice";

const JENKINS_CONSOLE_NOTE_PATTERN = /\u001B\[8m[\s\S]*?\u001B\[0m/g;
const ANSI_ESCAPE_PATTERN =
  /(?:\u001B\][^\u0007]*(?:\u0007|\u001B\\))|(?:\u001B\[[0-?]*[ -/]*[@-~])/g;

function sanitizeJenkinsConsoleText(value: string) {
  return value
    .replace(JENKINS_CONSOLE_NOTE_PATTERN, "")
    .replace(ANSI_ESCAPE_PATTERN, "")
    .replace(/\r(?!\n)/g, "\n");
}

function parsePositiveInteger(value: unknown) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function resolveJenkinsJobName(jobName: string | null | undefined) {
  return jobName?.trim() || "deploy-pipeline";
}

function buildJenkinsQueueWsUrl(
  wsBaseUrl: string,
  jobName: string,
  queueItemId: number,
  token: string,
) {
  const endpoint = new URL("/ws/jenkins/logs", wsBaseUrl);
  endpoint.searchParams.set("job", jobName);
  endpoint.searchParams.set("queueItem", String(queueItemId));
  endpoint.searchParams.set("token", token);
  return endpoint.toString();
}

function buildJenkinsSseUrl(jobName: string, buildNumber: number) {
  const endpoint = new URL("/api/jenkins/logs", window.location.origin);
  endpoint.searchParams.set("job", jobName);
  endpoint.searchParams.set("build", String(buildNumber));
  return endpoint.toString();
}

function buildJenkinsQueueSseUrl(jobName: string, queueItemId: number) {
  const endpoint = new URL("/api/jenkins/logs", window.location.origin);
  endpoint.searchParams.set("job", jobName);
  endpoint.searchParams.set("queueItem", String(queueItemId));
  return endpoint.toString();
}

function parseStreamMessage(payload: string) {
  try {
    const message = JSON.parse(payload) as JenkinsStreamMessage;
    const chunk = message.chunk ?? message.text;
    return {
      ...message,
      build: message.build ?? (message.buildNumber || undefined),
      chunk: typeof chunk === "string" ? sanitizeJenkinsConsoleText(chunk) : chunk,
      detail:
        typeof message.detail === "string"
          ? sanitizeJenkinsConsoleText(message.detail)
          : message.detail,
      job:
        typeof message.job === "string"
          ? sanitizeJenkinsConsoleText(message.job)
          : message.job,
      message:
        typeof message.message === "string"
          ? sanitizeJenkinsConsoleText(message.message)
          : message.message,
      result:
        typeof message.result === "string"
          ? sanitizeJenkinsConsoleText(message.result)
          : message.result,
      timestamp:
        typeof message.timestamp === "string"
          ? sanitizeJenkinsConsoleText(message.timestamp)
          : message.timestamp,
      type: message.type,
    } satisfies JenkinsStreamMessage;
  } catch {
    return null;
  }
}

function suggestProjectName(repository: RepositoryListItem) {
  return toProjectName(
    ((repository.fullName || repository.name).split("/").at(-1) || repository.name).replace(/\.git$/i, ""),
  );
}

function normalizeMonolithDeployResponse(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const rawResponse = payload as Record<string, unknown>;
  const projectId =
    typeof rawResponse.projectId === "string" && rawResponse.projectId.trim().length > 0
      ? rawResponse.projectId.trim()
      : null;
  const name =
    typeof rawResponse.name === "string" && rawResponse.name.trim().length > 0
      ? rawResponse.name.trim()
      : null;
  const status =
    typeof rawResponse.status === "string" && rawResponse.status.trim().length > 0
      ? rawResponse.status.trim()
      : null;

  if (!projectId || !name || !status) {
    return null;
  }

  const rawWebhook =
    rawResponse.webhook && typeof rawResponse.webhook === "object"
      ? (rawResponse.webhook as Record<string, unknown>)
      : null;
  const webhook = rawWebhook
    ? {
        events:
          typeof rawWebhook.events === "string" ? rawWebhook.events.trim() : null,
        secret:
          typeof rawWebhook.secret === "string" ? rawWebhook.secret.trim() : null,
        url: typeof rawWebhook.url === "string" ? rawWebhook.url.trim() : null,
      }
    : null;

  const normalizedResponse: MonolithDeployResponse = {
    autoDeployEnabled: Boolean(rawResponse.autoDeployEnabled),
    deployUrl:
      typeof rawResponse.deployUrl === "string" && rawResponse.deployUrl.trim().length > 0
        ? rawResponse.deployUrl.trim()
        : null,
    envCount:
      typeof rawResponse.envCount === "number" &&
      Number.isInteger(rawResponse.envCount) &&
      rawResponse.envCount >= 0
        ? rawResponse.envCount
        : null,
    jenkinsJobName:
      typeof rawResponse.jenkinsJobName === "string"
        ? rawResponse.jenkinsJobName.trim() || null
        : null,
    name,
    projectId,
    queueItemId: parsePositiveInteger(rawResponse.queueItemId),
    queueUrl:
      typeof rawResponse.queueUrl === "string" && rawResponse.queueUrl.trim().length > 0
        ? rawResponse.queueUrl.trim()
        : null,
    repoProvider:
      typeof rawResponse.repoProvider === "string"
        ? rawResponse.repoProvider.trim() || null
        : null,
    status,
    webhook,
  };

  return normalizedResponse;
}

/** The build whose version a deployment put online: of a rollback this is an earlier build. */
export function getOnlineBuild(release: { buildNumber: number | null; rollbackTo?: number | null }) {
  return release.rollbackTo ?? release.buildNumber;
}

export {
  buildJenkinsQueueWsUrl,
  buildJenkinsQueueSseUrl,
  buildJenkinsSseUrl,
  normalizeMonolithDeployResponse,
  parsePositiveInteger,
  parseStreamMessage,
  resolveJenkinsJobName,
  sanitizeJenkinsConsoleText,
  suggestProjectName,
};
