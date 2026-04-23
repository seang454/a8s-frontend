"use client";

import type {
  LiveProjectListItemRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
} from "@/types/live-project";

type ClientLiveProjectResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
};

function readTrimmedString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readTimestampString(value: unknown) {
  const directString = readTrimmedString(value);
  if (directString) {
    return directString;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }

  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day, hour = 0, minute = 0, second = 0, nanos = 0] = value;
    const parts = [year, month, day, hour, minute, second, nanos];

    if (parts.every((part) => typeof part === "number" && Number.isFinite(part))) {
      const milliseconds = Math.trunc((nanos as number) / 1_000_000);
      return new Date(
        Date.UTC(
          year as number,
          (month as number) - 1,
          day as number,
          hour as number,
          minute as number,
          second as number,
          milliseconds,
        ),
      ).toISOString();
    }
  }

  return null;
}

function readRequiredString(value: unknown) {
  return readTrimmedString(value) || null;
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : false;
}

function readInteger(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isMonolithArchitectureType(value: unknown) {
  const normalizedValue = readTrimmedString(value)?.toLowerCase();
  return normalizedValue === "monolith" || normalizedValue === "monolithic";
}

function shouldTreatPayloadAsMonolith(payload: Record<string, unknown>) {
  if (isMonolithArchitectureType(payload.architectureType)) {
    return true;
  }

  if (readTrimmedString(payload.architectureType)) {
    return false;
  }

  const repoUrl = readTrimmedString(payload.repoUrl);
  const repoFullName = readTrimmedString(payload.repoFullName);
  const currentReleaseId = readTrimmedString(payload.currentReleaseId);
  const name = readTrimmedString(payload.name);
  const status = readTrimmedString(payload.status);

  return Boolean(name && status && (repoUrl || repoFullName || currentReleaseId));
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => readTrimmedString(item))
    .filter((item): item is string => item !== null);
}

async function parseClientPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractClientMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "details" in payload &&
    typeof payload.details === "string" &&
    payload.details.trim().length > 0
  ) {
    return payload.details.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

async function createClientResult<TData>(
  response: Response,
  fallbackMessage: string,
  normalizeData: (payload: unknown) => TData | null,
): Promise<ClientLiveProjectResult<TData>> {
  const payload = await parseClientPayload(response);

  return {
    ok: response.ok,
    data: response.ok ? normalizeData(payload) : null,
    status: response.status,
    message: response.ok ? null : extractClientMessage(payload, fallbackMessage),
  };
}

function normalizeLiveMonolithProjectRecord(
  payload: unknown,
): LiveMonolithProjectRecord | null {
  if (!isRecord(payload) || !shouldTreatPayloadAsMonolith(payload)) {
    return null;
  }

  if (payload.isDeleted === true) {
    return null;
  }

  const id = readRequiredString(payload.id);
  const name = readRequiredString(payload.name);
  const status = readRequiredString(payload.status);
  const createdAt = readTimestampString(payload.createdAt);
  const updatedAt = readTimestampString(payload.updatedAt);

  if (!id || !name || !status || !createdAt || !updatedAt) {
    return null;
  }

  return {
    id,
    name,
    architectureType: readTrimmedString(payload.architectureType) || "monolithic",
    repoUrl: readTrimmedString(payload.repoUrl),
    repoFullName: readTrimmedString(payload.repoFullName),
    repoProvider: readTrimmedString(payload.repoProvider),
    branch: readTrimmedString(payload.branch),
    framework: readTrimmedString(payload.framework),
    appPort: readInteger(payload.appPort),
    customDomain: readTrimmedString(payload.customDomain),
    status,
    deployUrl: readTrimmedString(payload.deployUrl),
    currentReleaseId: readTrimmedString(payload.currentReleaseId),
    autoDeployEnabled: readBoolean(payload.autoDeployEnabled),
    createdAt,
    updatedAt,
  };
}

function normalizeLiveProjectListItem(
  payload: unknown,
): LiveProjectListItemRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const kind = readTrimmedString(payload.kind);
  const id = readRequiredString(payload.id);
  const name = readRequiredString(payload.name);
  const status = readRequiredString(payload.status);
  const createdAt = readTimestampString(payload.createdAt);
  const updatedAt = readTimestampString(payload.updatedAt);

  if (
    (kind !== "database" && kind !== "monolith")
    || !id
    || !name
    || !status
    || !createdAt
    || !updatedAt
  ) {
    return null;
  }

  return {
    kind,
    id,
    name,
    status,
    createdAt,
    updatedAt,
    engine: readTrimmedString(payload.engine),
    deploymentMode: readTrimmedString(payload.deploymentMode),
    version: readTrimmedString(payload.version),
    projectName: readTrimmedString(payload.projectName),
    databaseName: readTrimmedString(payload.databaseName),
    namespace: readTrimmedString(payload.namespace),
    deploymentCount: readInteger(payload.deploymentCount) ?? 0,
    databaseDeploymentIds: normalizeStringArray(payload.databaseDeploymentIds),
    architectureType: readTrimmedString(payload.architectureType),
    repoUrl: readTrimmedString(payload.repoUrl),
    repoFullName: readTrimmedString(payload.repoFullName),
    repoProvider: readTrimmedString(payload.repoProvider),
    branch: readTrimmedString(payload.branch),
    framework: readTrimmedString(payload.framework),
    appPort: readInteger(payload.appPort),
    deployUrl: readTrimmedString(payload.deployUrl),
    currentReleaseId: readTrimmedString(payload.currentReleaseId),
    autoDeployEnabled: readBoolean(payload.autoDeployEnabled),
    deletable: readBoolean(payload.deletable),
  };
}

function normalizeLiveMonolithProjectReleaseRecord(
  payload: unknown,
): LiveMonolithProjectReleaseRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const id = readRequiredString(payload.id);
  const projectId = readRequiredString(payload.projectId);
  const appName = readRequiredString(payload.appName);
  const status = readRequiredString(payload.status);
  const createdAt = readTimestampString(payload.createdAt);
  const updatedAt = readTimestampString(payload.updatedAt);

  if (!id || !projectId || !appName || !status || !createdAt || !updatedAt) {
    return null;
  }

  return {
    id,
    projectId,
    appName,
    versionNumber: readInteger(payload.versionNumber),
    versionName: readTrimmedString(payload.versionName),
    versionTag: readTrimmedString(payload.versionTag),
    branch: readTrimmedString(payload.branch),
    framework: readTrimmedString(payload.framework),
    appPort: readInteger(payload.appPort),
    customDomain: readTrimmedString(payload.customDomain),
    url: readTrimmedString(payload.url),
    repoUrl: readTrimmedString(payload.repoUrl),
    repoFullName: readTrimmedString(payload.repoFullName),
    triggerType: readTrimmedString(payload.triggerType),
    status,
    statusMessage: readTrimmedString(payload.statusMessage),
    buildNumber: readInteger(payload.buildNumber),
    createdAt,
    updatedAt,
    deployedAt: readTrimmedString(payload.deployedAt),
  };
}

function normalizeLiveMonolithProjectList(
  payload: unknown,
): LiveMonolithProjectRecord[] | null {
  if (!Array.isArray(payload)) {
    return null;
  }

  return payload
    .map((item) => normalizeLiveMonolithProjectRecord(item))
    .filter((item): item is LiveMonolithProjectRecord => item !== null)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function normalizeLiveProjectList(
  payload: unknown,
): LiveProjectListItemRecord[] | null {
  if (!Array.isArray(payload)) {
    return null;
  }

  return payload
    .map((item) => normalizeLiveProjectListItem(item))
    .filter((item): item is LiveProjectListItemRecord => item !== null)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function normalizeLiveMonolithProjectDetail(
  payload: unknown,
): LiveMonolithProjectDetailRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const project = normalizeLiveMonolithProjectRecord(payload.project);
  if (!project) {
    return null;
  }

  const releases = Array.isArray(payload.releases)
    ? payload.releases
        .map((item) => normalizeLiveMonolithProjectReleaseRecord(item))
        .filter((item): item is LiveMonolithProjectReleaseRecord => item !== null)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    : [];

  return {
    project,
    releases,
  };
}

export async function fetchLiveProjects() {
  const response = await fetch("/api/projects/live", {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<LiveProjectListItemRecord[]>(
    response,
    "Could not load live projects.",
    normalizeLiveProjectList,
  );
}

export async function fetchLiveMonolithProjectDetail(projectId: string) {
  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}`, {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<LiveMonolithProjectDetailRecord>(
    response,
    "Could not load the monolith project detail.",
    normalizeLiveMonolithProjectDetail,
  );
}

export function getLiveMonolithProjectStatusPalette(status: string) {
  switch (status.trim().toUpperCase()) {
    case "DEPLOYED":
      return {
        label: "Ready",
        text: "#45d0bd",
        border: "color-mix(in srgb, #45d0bd 26%, var(--dashboard-border) 74%)",
        background: "color-mix(in srgb, #45d0bd 10%, transparent)",
      };
    case "FAILED":
      return {
        label: "Failed",
        text: "#ff6b6b",
        border: "color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
        background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
      };
    default:
      return {
        label: "Deploying",
        text: "var(--dashboard-accent)",
        border:
          "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
        background: "var(--dashboard-accent-soft)",
      };
  }
}

export type { ClientLiveProjectResult };
