"use client";

import type {
  DomainRecordTargetRecord,
  GitRepositoryBranchRecord,
  LiveApplicationProjectDetailRecord,
  LiveMicroserviceDeploymentHistoryRecord,
  LiveMicroserviceProjectRollbackOptionRecord,
  LiveMicroserviceProjectRollbackServiceVersionRecord,
  LiveMicroserviceProjectPublicUrlRecord,
  LiveMicroserviceProjectReadinessRecord,
  LiveMicroserviceProjectReadinessServiceRecord,
  LiveMicroserviceProjectRecord,
  LiveMicroserviceProjectServiceRecord,
  LiveMicroserviceServiceEnvironmentRecord,
  LiveDefectDojoDashboardAccessRecord,
  LiveProjectListItemRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithDomainRecord,
  LiveMonolithProjectEnvironmentRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
  LiveMonolithWebhookRecord,
  MicroserviceWebhookUpdate,
  LiveSonarQubeDashboardAccessRecord,
  LiveSonarQubeMetricRecord,
  LiveSonarQubeProjectSummaryRecord,
  LiveSonarQubeQualityGateConditionRecord,
  MonolithAutoDeployTrigger,
  MonolithAutoDeployUpdate,
  MonolithWebhookUpdate,
  LiveMicroserviceRuntimePodRecord,
  LiveMicroserviceRuntimePodServiceRecord,
  LiveMicroserviceRuntimePodsRecord,
} from "@/types/live-project";

type ClientLiveProjectResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
};

export const APP_KEPT = "The app keeps running, because another project uses the same name.";

type LiveProjectDeleteResult = {
  /** Another project has the same name, so the app is also that project's. */
  appKept: boolean;
  status: string | null;
  message: string | null;
  queueItemId: string | null;
  jenkinsJobName: string | null;
};

export type RouteCheckResultRecord = {
  path: string;
  url: string | null;
  finalUrl: string | null;
  httpStatus: number | null;
  browserOk: boolean;
  durationMs: number | null;
  consoleErrors: string[];
  error: string | null;
  warning: boolean;
};

export type RouteCheckJobRecord = {
  jobId: string;
  projectId: string;
  status: "RUNNING" | "COMPLETED" | "FAILED" | string;
  baseUrl: string | null;
  summary: {
    discovered: number;
    passed: number;
    failed: number;
    warnings: number;
  };
  routes: RouteCheckResultRecord[];
  errorMessage: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createInvalidIdentifierResult<TData>(
  message: string,
): ClientLiveProjectResult<TData> {
  return {
    ok: false,
    data: null,
    message,
    status: 400,
  };
}

function isUuidString(value: string) {
  return uuidPattern.test(value.trim());
}

function readTrimmedString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readOptionalText(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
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

function readAutoDeployTrigger(value: unknown): MonolithAutoDeployTrigger {
  const normalizedValue = readTrimmedString(value)?.toUpperCase().replaceAll("-", "_");
  if (normalizedValue === "RELEASE" || normalizedValue === "TAG_PUSH" || normalizedValue === "TAG") {
    return "RELEASE";
  }
  if (
    normalizedValue === "POLL"
    || normalizedValue === "POLLING"
    || normalizedValue === "SCHEDULE"
    || normalizedValue === "SCHEDULED"
    || normalizedValue === "AUTO"
    || normalizedValue === "AUTO_DEPLOY"
  ) {
    return "POLLING";
  }
  return "BRANCH";
}

function readMicroserviceReleaseTriggerMode(value: unknown) {
  const normalizedValue = readTrimmedString(value)?.toUpperCase().replaceAll("-", "_");
  if (
    normalizedValue === "PUBLISHED_RELEASE"
    || normalizedValue === "RELEASE_PUBLISHED"
    || normalizedValue === "PUBLISHED"
    || normalizedValue === "RELEASE_ONLY"
  ) {
    return "PUBLISHED_RELEASE" as const;
  }
  if (
    normalizedValue === "TAG_PUSH"
    || normalizedValue === "RELEASE_TAG_PUSH"
    || normalizedValue === "TAG"
    || normalizedValue === "TAGS"
    || normalizedValue === "VERSION_TAG"
  ) {
    return "TAG_PUSH" as const;
  }
  if (
    normalizedValue === "BOTH"
    || normalizedValue === "RELEASE_BOTH"
    || normalizedValue === "RELEASE"
  ) {
    return "BOTH" as const;
  }
  return null;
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

function normalizeDomainRecordTarget(
  payload: unknown,
): DomainRecordTargetRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const recordType = readTrimmedString(payload.recordType);
  const recordValue = readTrimmedString(payload.recordValue);

  return recordType || recordValue ? { recordType, recordValue } : null;
}

function isMonolithArchitectureType(value: unknown) {
  const normalizedValue = readTrimmedString(value)?.toLowerCase();
  return normalizedValue === "monolith" || normalizedValue === "monolithic";
}

function isMicroserviceArchitectureType(value: unknown) {
  const normalizedValue = readTrimmedString(value)?.toLowerCase();
  return normalizedValue === "microservice" || normalizedValue === "microservices";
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

function normalizeEnvironmentVariables(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as Array<{ name: string; value: string | null; secret?: boolean | null }>;
  }

  return value
    .map((entry) => {
      if (!isRecord(entry)) {
        return null;
      }

      const envName = readRequiredString(entry.name);
      if (!envName) {
        return null;
      }

      return {
        name: envName,
        value: readTrimmedString(entry.value),
        secret: readBoolean(entry.secret),
      };
    })
    .filter((entry) => entry !== null) as Array<{
      name: string;
      value: string | null;
      secret?: boolean | null;
    }>;
}

function normalizeRouteCheckJob(payload: unknown): RouteCheckJobRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const jobId = readRequiredString(payload.jobId);
  const projectId = readRequiredString(payload.projectId);
  const status = readRequiredString(payload.status);

  if (!jobId || !projectId || !status) {
    return null;
  }

  const summaryPayload = isRecord(payload.summary) ? payload.summary : {};
  const routes = Array.isArray(payload.routes)
    ? payload.routes
        .map((entry) => {
          if (!isRecord(entry)) {
            return null;
          }
          const path = readRequiredString(entry.path);
          if (!path) {
            return null;
          }
          return {
            path,
            url: readTrimmedString(entry.url),
            finalUrl: readTrimmedString(entry.finalUrl),
            httpStatus: readInteger(entry.httpStatus),
            browserOk: readBoolean(entry.browserOk),
            durationMs: readInteger(entry.durationMs),
            consoleErrors: normalizeStringArray(entry.consoleErrors),
            error: readOptionalText(entry.error),
            warning: readBoolean(entry.warning),
          } satisfies RouteCheckResultRecord;
        })
        .filter((entry): entry is RouteCheckResultRecord => entry !== null)
    : [];

  return {
    jobId,
    projectId,
    status,
    baseUrl: readTrimmedString(payload.baseUrl),
    summary: {
      discovered: readInteger(summaryPayload.discovered) ?? routes.length,
      passed: readInteger(summaryPayload.passed) ?? routes.filter((route) => route.browserOk).length,
      failed: readInteger(summaryPayload.failed) ?? routes.filter((route) => !route.browserOk).length,
      warnings: readInteger(summaryPayload.warnings) ?? routes.filter((route) => route.warning).length,
    },
    routes,
    errorMessage: readOptionalText(payload.errorMessage),
    createdAt: readTimestampString(payload.createdAt),
    updatedAt: readTimestampString(payload.updatedAt),
  };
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
    typeof payload === "string" &&
    /<html[\s>]|<!doctype html/i.test(payload)
  ) {
    return fallback;
  }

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
  const status = readRequiredString(payload.status) || "PENDING";
  const createdAt = readTimestampString(payload.createdAt) || new Date().toISOString();
  const updatedAt = readTimestampString(payload.updatedAt) || createdAt;

  if (!id || !name) {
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
    domainRecordTarget: normalizeDomainRecordTarget(payload.domainRecordTarget),
    status,
    deployUrl: readTrimmedString(payload.deployUrl),
    currentReleaseId: readTrimmedString(payload.currentReleaseId),
    autoDeployEnabled: readBoolean(payload.autoDeployEnabled),
    autoDeployTrigger: readAutoDeployTrigger(payload.autoDeployTrigger),
    releaseTagPattern: readTrimmedString(payload.releaseTagPattern),
    alias: readTrimmedString(payload.alias),
    operatorNote: readOptionalText(payload.operatorNote),
    failureAlerts: payload.failureAlerts !== undefined ? readBoolean(payload.failureAlerts) : true,
    maintenanceMode: readBoolean(payload.maintenanceMode),
    protectFromDelete: readBoolean(payload.protectFromDelete),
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

  const rawKind = readTrimmedString(payload.kind)?.toLowerCase();
  const rawArch = readTrimmedString(payload.architectureType)?.toLowerCase();
  const kind =
    rawKind === "database" ||
    rawKind === "monolith" ||
    rawKind === "microservices" ||
    rawKind === "dbcluster"
      ? rawKind
      : isMicroserviceArchitectureType(rawArch)
        ? "microservices"
        : isMonolithArchitectureType(rawArch)
          ? "monolith"
          : rawArch === "database-cluster" || rawArch === "dbcluster"
            ? "dbcluster"
            : rawArch === "database"
              ? "database"
              : null;
  const id = readRequiredString(payload.id);
  const name = readRequiredString(payload.name);
  const status = readRequiredString(payload.status) || "INITIALIZING";
  const createdAt = readTimestampString(payload.createdAt) || new Date().toISOString();
  const updatedAt = readTimestampString(payload.updatedAt) || createdAt;

  if (!kind || !id || !name) {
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
    autoDeployTrigger: readAutoDeployTrigger(payload.autoDeployTrigger),
    releaseTagPattern: readTrimmedString(payload.releaseTagPattern),
    deletable: readBoolean(payload.deletable),
    clusterReleaseName: readTrimmedString(payload.clusterReleaseName),
    targetClusterName: readTrimmedString(payload.targetClusterName),
    protectFromDelete: readBoolean(payload.protectFromDelete),
    maintenanceMode: readBoolean(payload.maintenanceMode),
  };
}


function normalizeLiveMicroserviceProjectServiceRecord(
  payload: unknown,
): LiveMicroserviceProjectServiceRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const id = readRequiredString(payload.id);
  const name = readRequiredString(payload.name);
  if (!id || !name) {
    return null;
  }

  return {
    id,
    name,
    repoFullName: readTrimmedString(payload.repoFullName),
    repoUrl: readTrimmedString(payload.repoUrl),
    repoProvider: readTrimmedString(payload.repoProvider),
    path: readTrimmedString(payload.path),
    manifest: readTrimmedString(payload.manifest),
    branch: readTrimmedString(payload.branch),
    appPort: readInteger(payload.appPort),
    serviceType: readTrimmedString(payload.serviceType),
    framework: readTrimmedString(payload.framework),
    exposePublic: readBoolean(payload.exposePublic),
    primaryPublic: readBoolean(payload.primaryPublic),
    customDomain: readTrimmedString(payload.customDomain),
    platformSubdomain: readTrimmedString(payload.platformSubdomain),
    repoCredentialsId: readTrimmedString(payload.repoCredentialsId),
    canvasPositionX:
      typeof payload.canvasPositionX === "number" && Number.isFinite(payload.canvasPositionX)
        ? payload.canvasPositionX
        : null,
    canvasPositionY:
      typeof payload.canvasPositionY === "number" && Number.isFinite(payload.canvasPositionY)
        ? payload.canvasPositionY
        : null,
    env: normalizeEnvironmentVariables(payload.env),
    runtimeConfigFile:
      isRecord(payload.runtimeConfigFile)
        && readRequiredString(payload.runtimeConfigFile.fileName)
        && typeof payload.runtimeConfigFile.content === "string"
        ? {
            fileName: readRequiredString(payload.runtimeConfigFile.fileName) as string,
            content: payload.runtimeConfigFile.content,
            mountPath: readTrimmedString(payload.runtimeConfigFile.mountPath),
          }
        : null,
    relationships: Array.isArray(payload.relationships)
      ? payload.relationships
          .map((entry) => {
            if (!isRecord(entry)) {
              return null;
            }
            const relationshipName = readRequiredString(entry.name);
            if (!relationshipName) {
              return null;
            }
            return {
              name: relationshipName,
              value: readTrimmedString(entry.value),
            };
          })
          .filter((entry): entry is { name: string; value: string | null } => entry !== null)
      : [],
    dependsOn: normalizeStringArray(payload.dependsOn),
  };
}

function normalizeLiveMicroserviceProjectPublicUrlRecord(
  payload: unknown,
): LiveMicroserviceProjectPublicUrlRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const serviceName = readRequiredString(payload.serviceName);
  if (!serviceName) {
    return null;
  }

  return {
    serviceName,
    serviceType: readTrimmedString(payload.serviceType),
    url: readTrimmedString(payload.url),
    primary: readBoolean(payload.primary),
  };
}

function normalizeLiveMicroserviceProjectReadinessServiceRecord(
  payload: unknown,
): LiveMicroserviceProjectReadinessServiceRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const name = readRequiredString(payload.name);
  if (!name) {
    return null;
  }

  return {
    name,
    runtimeServiceName: readTrimmedString(payload.runtimeServiceName),
    serviceType: readTrimmedString(payload.serviceType),
    appPort: readInteger(payload.appPort),
    deploymentPresent: readBoolean(payload.deploymentPresent),
    deploymentReady: readBoolean(payload.deploymentReady),
    desiredReplicas: readInteger(payload.desiredReplicas) ?? 0,
    availableReplicas: readInteger(payload.availableReplicas) ?? 0,
    servicePresent: readBoolean(payload.servicePresent),
    ready: readBoolean(payload.ready),
  };
}

function normalizeLiveMicroserviceProjectReadinessRecord(
  payload: unknown,
): LiveMicroserviceProjectReadinessRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  return {
    projectId,
    namespace: readTrimmedString(payload.namespace),
    projectStatus: readTrimmedString(payload.projectStatus),
    ready: readBoolean(payload.ready),
    kubernetesReachable: readBoolean(payload.kubernetesReachable),
    message: readTrimmedString(payload.message),
    expectedServices: readInteger(payload.expectedServices) ?? 0,
    readyServices: readInteger(payload.readyServices) ?? 0,
    presentServices: readInteger(payload.presentServices) ?? 0,
    services: Array.isArray(payload.services)
      ? payload.services
          .map((item) => normalizeLiveMicroserviceProjectReadinessServiceRecord(item))
          .filter((item): item is LiveMicroserviceProjectReadinessServiceRecord => item !== null)
      : [],
  };
}

function normalizeLiveMicroserviceRuntimePodRecord(
  payload: unknown,
): LiveMicroserviceRuntimePodRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const name = readRequiredString(payload.name);
  if (!name) {
    return null;
  }

  return {
    name,
    phase: readTrimmedString(payload.phase),
    podIP: readTrimmedString(payload.podIP),
    nodeName: readTrimmedString(payload.nodeName),
  };
}

function normalizeLiveMicroserviceRuntimePodServiceRecord(
  payload: unknown,
): LiveMicroserviceRuntimePodServiceRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const serviceId = readRequiredString(payload.serviceId);
  const serviceName = readRequiredString(payload.serviceName);
  if (!serviceId || !serviceName) {
    return null;
  }

  return {
    serviceId,
    serviceName,
    runtimeServiceName: readTrimmedString(payload.runtimeServiceName),
    pods: Array.isArray(payload.pods)
      ? payload.pods
          .map((item) => normalizeLiveMicroserviceRuntimePodRecord(item))
          .filter((item): item is LiveMicroserviceRuntimePodRecord => item !== null)
      : [],
  };
}

function normalizeLiveMicroserviceRuntimePodsRecord(
  payload: unknown,
): LiveMicroserviceRuntimePodsRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  return {
    projectId,
    namespace: readTrimmedString(payload.namespace),
    services: Array.isArray(payload.services)
      ? payload.services
          .map((item) => normalizeLiveMicroserviceRuntimePodServiceRecord(item))
          .filter((item): item is LiveMicroserviceRuntimePodServiceRecord => item !== null)
      : [],
  };
}

function normalizeLiveMicroserviceServiceEnvironmentRecord(
  payload: unknown,
): LiveMicroserviceServiceEnvironmentRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  const serviceId = readRequiredString(payload.serviceId);
  const serviceName = readRequiredString(payload.serviceName);
  if (!projectId || !serviceId || !serviceName) {
    return null;
  }

  return {
    projectId,
    serviceId,
    serviceName,
    envVars: normalizeEnvironmentVariables(payload.envVars),
    runtimeConfigFile:
      isRecord(payload.runtimeConfigFile)
        && readRequiredString(payload.runtimeConfigFile.fileName)
        && typeof payload.runtimeConfigFile.content === "string"
        ? {
            fileName: readRequiredString(payload.runtimeConfigFile.fileName) as string,
            content: payload.runtimeConfigFile.content,
            mountPath: readTrimmedString(payload.runtimeConfigFile.mountPath),
          }
        : null,
  };
}

function normalizeLiveMonolithProjectEnvironmentRecord(
  payload: unknown,
): LiveMonolithProjectEnvironmentRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  const envVars = normalizeEnvironmentVariables(payload.envVars);

  return {
    projectId,
    envCount: readInteger(payload.envCount) ?? envVars.length,
    envVars,
    envJson: readTrimmedString(payload.envJson) || "[]",
  };
}

function normalizeLiveMicroserviceProjectRollbackServiceVersionRecord(
  payload: unknown,
): LiveMicroserviceProjectRollbackServiceVersionRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const serviceName = readRequiredString(payload.serviceName);
  if (!serviceName) {
    return null;
  }

  return {
    serviceName,
    imageTag: readTrimmedString(payload.imageTag),
  };
}

function normalizeLiveMicroserviceProjectRollbackOptionRecord(
  payload: unknown,
): LiveMicroserviceProjectRollbackOptionRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const snapshotId = readRequiredString(payload.snapshotId);
  const createdAt = readTimestampString(payload.createdAt);
  if (!snapshotId || !createdAt) {
    return null;
  }

  return {
    snapshotId,
    createdAt,
    deployUrl: readTrimmedString(payload.deployUrl),
    serviceVersions: Array.isArray(payload.serviceVersions)
      ? payload.serviceVersions
          .map((item) =>
            normalizeLiveMicroserviceProjectRollbackServiceVersionRecord(item),
          )
          .filter(
            (item): item is LiveMicroserviceProjectRollbackServiceVersionRecord =>
              item !== null,
          )
      : [],
  };
}

function normalizeLiveMicroserviceDeploymentHistory(
  payload: unknown,
): LiveMicroserviceDeploymentHistoryRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  return {
    projectId,
    history: Array.isArray(payload.history)
      ? payload.history
          .map((item) => normalizeLiveMicroserviceProjectRollbackOptionRecord(item))
          .filter(
            (
              item,
            ): item is LiveMicroserviceProjectRollbackOptionRecord => item !== null,
          )
      : [],
  };
}

function normalizeLiveMicroserviceProjectRecord(
  payload: unknown,
): LiveMicroserviceProjectRecord | null {
  if (!isRecord(payload) || !isMicroserviceArchitectureType(payload.architectureType)) {
    return null;
  }

  const id = readRequiredString(payload.id);
  const name = readRequiredString(payload.name);
  const status = readRequiredString(payload.status) || "PENDING";
  const createdAt = readTimestampString(payload.createdAt) || new Date().toISOString();
  const updatedAt = readTimestampString(payload.updatedAt) || createdAt;

  if (!id || !name) {
    return null;
  }

  return {
    id,
    name,
    architectureType: readTrimmedString(payload.architectureType) || "microservices",
    status,
    deployUrl: readTrimmedString(payload.deployUrl),
    autoDeployEnabled: readBoolean(payload.autoDeployEnabled),
    repoProvider: readTrimmedString(payload.repoProvider),
    branch: readTrimmedString(payload.branch),
    workspaceId: readTrimmedString(payload.workspaceId),
    workspaceNamespace: readTrimmedString(payload.workspaceNamespace),
    alias: readTrimmedString(payload.alias),
    operatorNote: readOptionalText(payload.operatorNote),
    failureAlerts: payload.failureAlerts !== undefined ? readBoolean(payload.failureAlerts) : true,
    maintenanceMode: readBoolean(payload.maintenanceMode),
    protectFromDelete: readBoolean(payload.protectFromDelete),
    createdAt,
    updatedAt,
    publicUrls: Array.isArray(payload.publicUrls)
      ? payload.publicUrls
          .map((item) => normalizeLiveMicroserviceProjectPublicUrlRecord(item))
          .filter((item): item is LiveMicroserviceProjectPublicUrlRecord => item !== null)
      : [],
    domainRecordTarget: normalizeDomainRecordTarget(payload.domainRecordTarget),
    services: Array.isArray(payload.services)
      ? payload.services
          .map((item) => normalizeLiveMicroserviceProjectServiceRecord(item))
          .filter((item): item is LiveMicroserviceProjectServiceRecord => item !== null)
      : [],
    platformDomain: readTrimmedString(payload.platformDomain),
    readiness: normalizeLiveMicroserviceProjectReadinessRecord(payload.readiness),
    rollbackAvailable: readBoolean(payload.rollbackAvailable),
    rollbackTargetCreatedAt: readTimestampString(payload.rollbackTargetCreatedAt),
    rollbackUnavailableReason: readTrimmedString(payload.rollbackUnavailableReason),
    rollbackOptions: Array.isArray(payload.rollbackOptions)
      ? payload.rollbackOptions
          .map((item) => normalizeLiveMicroserviceProjectRollbackOptionRecord(item))
          .filter((item): item is LiveMicroserviceProjectRollbackOptionRecord => item !== null)
      : [],
    queueItemId: readTrimmedString(payload.queueItemId),
    jenkinsJobName: readTrimmedString(payload.jenkinsJobName),
  };
}

function normalizeLiveMonolithWebhookRecord(
  payload: unknown,
): LiveMonolithWebhookRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  const rawWebhook = isRecord(payload.webhook) ? payload.webhook : null;

  return {
    projectId,
    repoProvider: readTrimmedString(payload.repoProvider),
    repoFullName: readTrimmedString(payload.repoFullName),
    branch: readTrimmedString(payload.branch),
    name: readTrimmedString(payload.name),
    autoDeployEnabled: readBoolean(payload.autoDeployEnabled),
    autoDeployTrigger: readAutoDeployTrigger(payload.autoDeployTrigger),
    releaseTagPattern: readTrimmedString(payload.releaseTagPattern),
    releaseTriggerMode: readMicroserviceReleaseTriggerMode(
      payload.releaseTriggerMode,
    ),
    webhookConfigured: readBoolean(payload.webhookConfigured),
    webhookProviderId: readTrimmedString(payload.webhookProviderId),
    webhookAutoCreated: readBoolean(payload.webhookAutoCreated),
    syncedProvider: readBoolean(payload.syncedProvider),
    lastDeliveryStatus: readTrimmedString(payload.lastDeliveryStatus),
    lastDeliveryAt: readTrimmedString(payload.lastDeliveryAt),
    webhook: rawWebhook
      ? {
          events: readTrimmedString(rawWebhook.events),
          secret: readTrimmedString(rawWebhook.secret),
          url: readTrimmedString(rawWebhook.url),
        }
      : null,
  };
}

function normalizeGitRepositoryBranchRecord(
  payload: unknown,
): GitRepositoryBranchRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const name = readRequiredString(payload.name);
  if (!name) {
    return null;
  }

  return {
    name,
    commitSha: readTrimmedString(payload.commitSha),
    protectedBranch: readBoolean(payload.protectedBranch),
  };
}

function normalizeGitRepositoryBranchList(
  payload: unknown,
): GitRepositoryBranchRecord[] | null {
  if (!Array.isArray(payload)) {
    return null;
  }

  return payload
    .map((item) => normalizeGitRepositoryBranchRecord(item))
    .filter((item): item is GitRepositoryBranchRecord => item !== null);
}

function normalizeSonarQubeCondition(
  payload: unknown,
): LiveSonarQubeQualityGateConditionRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  return {
    metricKey: readTrimmedString(payload.metricKey),
    comparator: readTrimmedString(payload.comparator),
    errorThreshold: readTrimmedString(payload.errorThreshold),
    actualValue: readTrimmedString(payload.actualValue),
    status: readTrimmedString(payload.status),
  };
}

function normalizeSonarQubeMetric(payload: unknown): LiveSonarQubeMetricRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const metric = readRequiredString(payload.metric);
  if (!metric) {
    return null;
  }

  return {
    metric,
    value: readTrimmedString(payload.value),
    bestValue: typeof payload.bestValue === "boolean" ? payload.bestValue : null,
  };
}

function normalizeSonarQubeMeasures(
  payload: unknown,
): Record<string, LiveSonarQubeMetricRecord> {
  if (!isRecord(payload)) {
    return {};
  }

  return Object.entries(payload).reduce<Record<string, LiveSonarQubeMetricRecord>>(
    (accumulator, [key, value]) => {
      const metric = normalizeSonarQubeMetric(value);
      if (metric) {
        accumulator[key] = metric;
      }
      return accumulator;
    },
    {},
  );
}

function normalizeLiveSonarQubeProjectSummary(
  payload: unknown,
): LiveSonarQubeProjectSummaryRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  const projectKey = readRequiredString(payload.projectKey);
  if (!projectId || !projectKey) {
    return null;
  }

  const conditions = Array.isArray(payload.conditions)
    ? payload.conditions
        .map(normalizeSonarQubeCondition)
        .filter((condition): condition is LiveSonarQubeQualityGateConditionRecord => condition !== null)
    : [];

  return {
    projectId,
    projectName: readTrimmedString(payload.projectName),
    projectKey,
    dashboardUrl: readTrimmedString(payload.dashboardUrl),
    configured: readBoolean(payload.configured),
    available: readBoolean(payload.available),
    qualityGateStatus: readTrimmedString(payload.qualityGateStatus),
    caycStatus: readTrimmedString(payload.caycStatus),
    ignoredConditions:
      typeof payload.ignoredConditions === "boolean" ? payload.ignoredConditions : null,
    conditions,
    measures: normalizeSonarQubeMeasures(payload.measures),
    message: readTrimmedString(payload.message),
    fetchedAt: readTimestampString(payload.fetchedAt),
  };
}

function normalizeLiveSonarQubeDashboardAccess(
  payload: unknown,
): LiveSonarQubeDashboardAccessRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  const projectKey = readRequiredString(payload.projectKey);
  const login = readRequiredString(payload.login);
  if (!projectId || !projectKey || !login) {
    return null;
  }

  return {
    projectId,
    projectName: readTrimmedString(payload.projectName),
    projectKey,
    dashboardUrl: readTrimmedString(payload.dashboardUrl),
    login,
    temporaryPassword: readTrimmedString(payload.temporaryPassword),
    createdAccount: readBoolean(payload.createdAccount),
    passwordGenerated: readBoolean(payload.passwordGenerated),
    projectPrivate: readBoolean(payload.projectPrivate),
    permissionGranted: readBoolean(payload.permissionGranted),
    message: readTrimmedString(payload.message),
    provisionedAt: readTimestampString(payload.provisionedAt),
  };
}

function normalizeLiveDefectDojoDashboardAccess(
  payload: unknown,
): LiveDefectDojoDashboardAccessRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  return {
    projectId,
    projectName: readTrimmedString(payload.projectName),
    dashboardUrl: readTrimmedString(payload.dashboardUrl),
    username: readTrimmedString(payload.username),
    productId: readInteger(payload.productId),
    userId: readInteger(payload.userId),
    configured: readBoolean(payload.configured),
    available: readBoolean(payload.available),
    tokenConfigured: readBoolean(payload.tokenConfigured),
    jenkinsCredentialId: readTrimmedString(payload.jenkinsCredentialId),
    passwordManagedExternally: readBoolean(payload.passwordManagedExternally),
    message: readTrimmedString(payload.message),
    provisionedAt: readTimestampString(payload.provisionedAt),
    password: readTrimmedString(payload.password),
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
  const appName = readRequiredString(payload.appName) || "monolith-app";
  const status = readRequiredString(payload.status) || "PENDING";
  const createdAt = readTimestampString(payload.createdAt) || new Date().toISOString();
  const updatedAt = readTimestampString(payload.updatedAt) || createdAt;

  if (!id || !projectId) {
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
    rollbackTo: readInteger(payload.rollbackTo),
    queueItemId: readTrimmedString(payload.queueItemId),
    jenkinsJobName: readTrimmedString(payload.jenkinsJobName),
    logText: readOptionalText(payload.logText),
    createdAt,
    updatedAt,
    deployedAt: readTrimmedString(payload.deployedAt),
  };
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
        .map((release) => ({
          ...release,
          framework: release.framework || project.framework,
          status:
            project.currentReleaseId && release.id === project.currentReleaseId
              ? project.status
              : release.status,
        }))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    : [];

  return {
    project,
    releases,
  };
}

function normalizeLiveMonolithDomainRecord(
  payload: unknown,
): LiveMonolithDomainRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const projectId = readRequiredString(payload.projectId);
  if (!projectId) {
    return null;
  }

  return {
    projectId,
    workspace: readTrimmedString(payload.workspace),
    defaultHost: readTrimmedString(payload.defaultHost),
    customDomain: readTrimmedString(payload.customDomain),
    url: readTrimmedString(payload.url),
    domainRecordTarget: normalizeDomainRecordTarget(payload.domainRecordTarget),
  };
}

function normalizeLiveApplicationProjectDetail(
  payload: unknown,
): LiveApplicationProjectDetailRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const kind = readTrimmedString(payload.kind)?.toLowerCase();
  if (kind === "microservices") {
    const project = normalizeLiveMicroserviceProjectRecord(payload.project);
    if (!project) {
      return null;
    }
    return {
      kind: "microservices",
      project,
    };
  }

  const monolith = normalizeLiveMonolithProjectDetail(payload);
  if (!monolith) {
    return null;
  }

  return {
    kind: "monolith",
    project: monolith.project,
    releases: monolith.releases,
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
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithProjectDetailRecord>(
      "Project link is invalid.",
    );
  }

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

export async function fetchLiveApplicationProjectDetail(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveApplicationProjectDetailRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}`, {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<LiveApplicationProjectDetailRecord>(
    response,
    "Could not load the project detail.",
    normalizeLiveApplicationProjectDetail,
  );
}

export async function fetchLiveMicroserviceDeploymentHistory(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMicroserviceDeploymentHistoryRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/history`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<LiveMicroserviceDeploymentHistoryRecord>(
    response,
    "Could not load the microservice deployment history.",
    normalizeLiveMicroserviceDeploymentHistory,
  );
}

export async function deleteLiveApplicationProject(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<null>("Project link is invalid.");
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}`, {
    method: "DELETE",
  });

  return createClientResult<LiveProjectDeleteResult>(
    response,
    "Could not remove the project.",
    (payload) => {
      if (!isRecord(payload)) {
        return null;
      }
      return {
        appKept: payload.appKept === true,
        status: readOptionalText(payload.status),
        message: readOptionalText(payload.message),
        queueItemId: readOptionalText(payload.queueItemId),
        jenkinsJobName: readOptionalText(payload.jenkinsJobName),
      };
    },
  );
}

export async function fetchLiveMonolithWebhook(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithWebhookRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/webhook`, {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<LiveMonolithWebhookRecord>(
    response,
    "Could not load the monolith webhook settings.",
    normalizeLiveMonolithWebhookRecord,
  );
}

export async function fetchLiveMicroserviceWebhook(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithWebhookRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/webhook?kind=microservices`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<LiveMonolithWebhookRecord>(
    response,
    "Could not load the microservice webhook settings.",
    normalizeLiveMonolithWebhookRecord,
  );
}

export async function fetchLiveMonolithRepositoryBranches(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<GitRepositoryBranchRecord[]>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/branches`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<GitRepositoryBranchRecord[]>(
    response,
    "Could not load monolith repository branches.",
    normalizeGitRepositoryBranchList,
  );
}

export async function fetchLiveSonarQubeProjectSummary(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveSonarQubeProjectSummaryRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/sonarqube`, {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<LiveSonarQubeProjectSummaryRecord>(
    response,
    "Could not load SonarQube data.",
    normalizeLiveSonarQubeProjectSummary,
  );
}

export async function provisionLiveSonarQubeDashboardAccess(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveSonarQubeDashboardAccessRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/sonarqube`, {
    method: "POST",
    cache: "no-store",
  });

  return createClientResult<LiveSonarQubeDashboardAccessRecord>(
    response,
    "Could not prepare SonarQube dashboard access.",
    normalizeLiveSonarQubeDashboardAccess,
  );
}

export async function fetchLiveDefectDojoDashboardAccess(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveDefectDojoDashboardAccessRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/defectdojo`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<LiveDefectDojoDashboardAccessRecord>(
    response,
    "Could not load DefectDojo access for this project.",
    normalizeLiveDefectDojoDashboardAccess,
  );
}

export async function saveLiveDefectDojoApiToken(projectId: string, apiToken: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveDefectDojoDashboardAccessRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/defectdojo`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ apiToken }),
    },
  );

  return createClientResult<LiveDefectDojoDashboardAccessRecord>(
    response,
    "Could not save the DefectDojo token.",
    normalizeLiveDefectDojoDashboardAccess,
  );
}

export async function updateLiveMonolithAutoDeploy(
  projectId: string,
  payload: MonolithAutoDeployUpdate,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithWebhookRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/auto-deploy`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  return createClientResult<LiveMonolithWebhookRecord>(
    response,
    "Could not update auto deploy settings.",
    normalizeLiveMonolithWebhookRecord,
  );
}

export async function syncLiveMonolithProject(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<Record<string, unknown>>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/domain/sync`,
    {
      method: "POST",
      cache: "no-store",
    },
  );

  return createClientResult<Record<string, unknown>>(
    response,
    "Could not trigger domain-only redeploy for this project.",
    (payload) => (isRecord(payload) ? payload : null),
  );
}

export async function redeployLiveMonolithProject(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<Record<string, unknown>>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/sync`,
    {
      method: "POST",
      cache: "no-store",
    },
  );

  return createClientResult<Record<string, unknown>>(
    response,
    "Could not redeploy this project.",
    (payload) => (isRecord(payload) ? payload : null),
  );
}

export async function startLiveMonolithRouteCheck(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<RouteCheckJobRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/route-check`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        maxRoutes: 50,
        maxDepth: 2,
        timeoutMs: 10000,
      }),
      cache: "no-store",
    },
  );

  return createClientResult<RouteCheckJobRecord>(
    response,
    "Could not start route check.",
    normalizeRouteCheckJob,
  );
}

export async function fetchLiveMonolithRouteCheckJob(projectId: string, jobId: string) {
  if (!isUuidString(projectId) || !isUuidString(jobId)) {
    return createInvalidIdentifierResult<RouteCheckJobRecord>(
      "Route check link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/route-check/${encodeURIComponent(jobId)}?ts=${Date.now()}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<RouteCheckJobRecord>(
    response,
    "Could not load route check result.",
    normalizeRouteCheckJob,
  );
}

export async function updateLiveMonolithDomain(
  projectId: string,
  customDomain: string | null,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithDomainRecord>(
      "Project link is invalid.",
    );
  }

  const trimmedDomain =
    typeof customDomain === "string" && customDomain.trim().length > 0
      ? customDomain.trim()
      : null;

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/domain`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      customDomain: trimmedDomain,
    }),
    cache: "no-store",
  });

  return createClientResult<LiveMonolithDomainRecord>(
    response,
    "Could not update the custom domain.",
    normalizeLiveMonolithDomainRecord,
  );
}

export async function configureLiveMonolithWebhook(
  projectId: string,
  payload: MonolithWebhookUpdate,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithWebhookRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  return createClientResult<LiveMonolithWebhookRecord>(
    response,
    "Could not configure the monolith webhook.",
    normalizeLiveMonolithWebhookRecord,
  );
}

export async function configureLiveMicroserviceWebhook(
  projectId: string,
  payload: MicroserviceWebhookUpdate,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithWebhookRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/webhook?kind=microservices`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  return createClientResult<LiveMonolithWebhookRecord>(
    response,
    "Could not configure the microservice webhook.",
    normalizeLiveMonolithWebhookRecord,
  );
}

export async function rollbackLiveMonolithRelease(projectId: string, releaseId: string) {
  if (!isUuidString(projectId) || !isUuidString(releaseId)) {
    return createInvalidIdentifierResult<Record<string, unknown>>("Project link is invalid.");
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/releases/${encodeURIComponent(releaseId)}/rollback`,
    {
      method: "POST",
      cache: "no-store",
    },
  );

  return createClientResult<Record<string, unknown>>(
    response,
    "Could not trigger rollback for this release.",
    (payload) => (isRecord(payload) ? payload : null),
  );
}

export async function deleteLiveMonolithRelease(projectId: string, releaseId: string) {
  if (!isUuidString(projectId) || !isUuidString(releaseId)) {
    return createInvalidIdentifierResult<Record<string, unknown>>("Project link is invalid.");
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/releases/${encodeURIComponent(releaseId)}`,
    {
      method: "DELETE",
      cache: "no-store",
    },
  );

  return createClientResult<Record<string, unknown>>(
    response,
    "Could not delete this deployment.",
    (payload) => (isRecord(payload) ? payload : null),
  );
}

export async function updateLiveMicroserviceDomains(
  projectId: string,
  services: Array<{ serviceId: string; customDomain: string | null; platformSubdomain: string | null }>,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveApplicationProjectDetailRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/domains`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      services,
    }),
    cache: "no-store",
  });

  return createClientResult<LiveApplicationProjectDetailRecord>(
    response,
    "Could not update the microservice domains.",
    normalizeLiveApplicationProjectDetail,
  );
}

export async function rollbackLiveMicroserviceProject(
  projectId: string,
  snapshotId: string,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveApplicationProjectDetailRecord>(
      "Project link is invalid.",
    );
  }

  if (!snapshotId.trim()) {
    return createInvalidIdentifierResult<LiveApplicationProjectDetailRecord>(
      "Rollback target is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/rollback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      snapshotId,
    }),
    cache: "no-store",
  });

  return createClientResult<LiveApplicationProjectDetailRecord>(
    response,
    "Could not trigger rollback for this microservice project.",
    normalizeLiveApplicationProjectDetail,
  );
}

export async function deleteLiveMicroserviceDeploymentHistory(
  projectId: string,
  snapshotId: string,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<null>(
      "Project link is invalid.",
    );
  }

  if (!snapshotId.trim()) {
    return createInvalidIdentifierResult<null>(
      "Deployment snapshot is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/history/${encodeURIComponent(snapshotId)}`,
    {
      method: "DELETE",
      cache: "no-store",
    },
  );

  return createClientResult<null>(
    response,
    "Could not delete this deployment.",
    () => null,
  );
}

export async function redeployLiveMicroserviceProject(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveApplicationProjectDetailRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/redeploy`, {
    method: "POST",
    cache: "no-store",
  });

  return createClientResult<LiveApplicationProjectDetailRecord>(
    response,
    "Could not redeploy this microservice project.",
    normalizeLiveApplicationProjectDetail,
  );
}

export async function fetchLiveMonolithProjectEnvironment(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithProjectEnvironmentRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/environment`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<LiveMonolithProjectEnvironmentRecord>(
    response,
    "Could not load the project environment.",
    normalizeLiveMonolithProjectEnvironmentRecord,
  );
}

export async function updateLiveMonolithProjectEnvironment(
  projectId: string,
  envVars: Array<{ name: string; value: string }>,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithProjectEnvironmentRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/environment`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ envVars }),
      cache: "no-store",
    },
  );

  return createClientResult<LiveMonolithProjectEnvironmentRecord>(
    response,
    "Could not save the project environment.",
    normalizeLiveMonolithProjectEnvironmentRecord,
  );
}

export async function clearLiveMonolithProjectEnvironment(projectId: string) {
  return updateLiveMonolithProjectEnvironment(projectId, []);
}

export async function importLiveMonolithProjectEnvironment(
  projectId: string,
  file: File,
) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMonolithProjectEnvironmentRecord>(
      "Project link is invalid.",
    );
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/environment/import`,
    {
      method: "POST",
      body: formData,
      cache: "no-store",
    },
  );

  return createClientResult<LiveMonolithProjectEnvironmentRecord>(
    response,
    "Could not import the project environment file.",
    normalizeLiveMonolithProjectEnvironmentRecord,
  );
}

export async function fetchLiveMicroserviceServiceEnvironment(
  projectId: string,
  serviceId: string,
) {
  if (!isUuidString(projectId) || !isUuidString(serviceId)) {
    return createInvalidIdentifierResult<LiveMicroserviceServiceEnvironmentRecord>(
      "Service link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceId)}/environment`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<LiveMicroserviceServiceEnvironmentRecord>(
    response,
    "Could not load the service environment.",
    normalizeLiveMicroserviceServiceEnvironmentRecord,
  );
}

export async function fetchLiveMicroserviceProjectRuntimePods(projectId: string) {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult<LiveMicroserviceRuntimePodsRecord>(
      "Project link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/runtime-pods`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<LiveMicroserviceRuntimePodsRecord>(
    response,
    "Could not load runtime pods for this microservice project.",
    normalizeLiveMicroserviceRuntimePodsRecord,
  );
}

export async function updateLiveMicroserviceServiceEnvironment(
  projectId: string,
  serviceId: string,
  payload: {
    envVars: Array<{ name: string; value: string; secret?: boolean }>;
    runtimeConfigFile?: {
      fileName: string;
      content: string;
    } | null;
  },
) {
  if (!isUuidString(projectId) || !isUuidString(serviceId)) {
    return createInvalidIdentifierResult<LiveMicroserviceServiceEnvironmentRecord>(
      "Service link is invalid.",
    );
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceId)}/environment`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  return createClientResult<LiveMicroserviceServiceEnvironmentRecord>(
    response,
    "Could not save the service environment.",
    normalizeLiveMicroserviceServiceEnvironmentRecord,
  );
}

export async function clearLiveMicroserviceServiceEnvironment(
  projectId: string,
  serviceId: string,
) {
  if (!isUuidString(projectId) || !isUuidString(serviceId)) {
    return createInvalidIdentifierResult<null>("Service link is invalid.");
  }

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceId)}/environment`,
    {
      method: "DELETE",
      cache: "no-store",
    },
  );

  return createClientResult<null>(
    response,
    "Could not clear the service environment.",
    () => null,
  );
}

export async function importLiveMicroserviceServiceEnvironment(
  projectId: string,
  serviceId: string,
  file: File,
) {
  if (!isUuidString(projectId) || !isUuidString(serviceId)) {
    return createInvalidIdentifierResult<LiveMicroserviceServiceEnvironmentRecord>(
      "Service link is invalid.",
    );
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    `/api/projects/live/${encodeURIComponent(projectId)}/services/${encodeURIComponent(serviceId)}/environment/import`,
    {
      method: "POST",
      body: formData,
      cache: "no-store",
    },
  );

  return createClientResult<LiveMicroserviceServiceEnvironmentRecord>(
    response,
    "Could not import the service environment file.",
    normalizeLiveMicroserviceServiceEnvironmentRecord,
  );
}

export function getLiveMonolithProjectStatusPalette(status: string) {
  const normalized = status.trim().toUpperCase();
  
  switch (normalized) {
    case "DEPLOYED":
    case "READY":
    case "SUCCESS":
    case "SUCCEEDED":
    case "COMPLETED":
    case "RUNNING":
      return {
        label: "Ready",
        text: "var(--success-fg)",
        border: "color-mix(in srgb, var(--success-fg) 24%, transparent)",
        background: "var(--success-bg)",
      };
    // Not from a build, but from the cluster: see resolveAppStatus
    case "CRASHING":
    case "NOT_RUNNING":
      return {
        label: normalized === "CRASHING" ? "Crashing" : "Not running",
        text: "var(--danger-fg)",
        border: "color-mix(in srgb, var(--danger-fg) 24%, transparent)",
        background: "var(--danger-bg)",
      };
    case "FAILED":
    case "FAIL":
    case "FAILURE":
    case "ERROR":
    case "ABORTED":
    case "TIMED_OUT":
    case "CRASHED":
    case "UNHEALTHY":
    case "DEPLOY_FAILED_READY":
    case "LAST_DEPLOY_FAILED":
      return {
        label: "Failed",
        text: "var(--danger-fg)",
        border: "color-mix(in srgb, var(--danger-fg) 24%, transparent)",
        background: "var(--danger-bg)",
      };
    case "CANCELED":
    case "CANCELLED":
      return {
        label: "Canceled",
        text: "var(--app-text-muted)",
        border: "var(--app-border)",
        background: "var(--app-surface-strong)",
      };
    case "BUILDING":
      return {
        label: "Building",
        text: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
      };
    case "STARTING":
      return {
        label: "Starting",
        text: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
      };
    case "DEPLOYING":
    case "INITIALIZING":
    case "PENDING":
    case "WAITING":
      return {
        label: "Pending",
        text: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
      };
    default:
      return {
        label: "Pending",
        text: "var(--warning-fg)",
        border: "color-mix(in srgb, var(--warning-fg) 24%, transparent)",
        background: "var(--warning-bg)",
      };
  }
}

export type { ClientLiveProjectResult };

export async function updateLiveProjectSettings(
  projectId: string,
  updates: {
    alias?: string | null;
    operatorNote?: string | null;
    failureAlerts?: boolean;
    maintenanceMode?: boolean;
    protectFromDelete?: boolean;
  }
): Promise<ClientLiveProjectResult<Record<string, unknown>>> {
  if (!isUuidString(projectId)) {
    return createInvalidIdentifierResult("Invalid project identifier.");
  }

  try {
    const response = await fetch(`/api/projects/live/${projectId}/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

const body = await response.json();
return await createClientResult(response, "Failed to update project settings.", () => body);
  } catch (error) {
    return {
      ok: false,
      data: null,
      message: error instanceof Error ? error.message : "A network error occurred.",
      status: 0,
    };
  }
}

export async function updateDatabaseDeploymentSettings(
  deploymentId: string,
  updates: {
    alias?: string | null;
    operatorNote?: string | null;
    failureAlerts?: boolean;
    maintenanceMode?: boolean;
    protectFromDelete?: boolean;
  }
): Promise<ClientLiveProjectResult<void>> {
  if (!isUuidString(deploymentId)) {
    return createInvalidIdentifierResult("Invalid deployment identifier.");
  }

  try {
    const response = await fetch(`/api/database-deployments/${deploymentId}/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    return await createClientResult(response, "Failed to update database settings.", () => null);
  } catch (error) {
    return {
      ok: false,
      data: null,
      message: error instanceof Error ? error.message : "A network error occurred.",
      status: 0,
    };
  }
}

export async function updateClusterSettings(
  namespace: string,
  clusterId: string,
  updates: {
    alias?: string | null;
    operatorNote?: string | null;
    failureAlerts?: boolean;
    maintenanceMode?: boolean;
    protectFromDelete?: boolean;
  }
): Promise<ClientLiveProjectResult<void>> {
  if (!isUuidString(clusterId)) {
    return createInvalidIdentifierResult("Invalid cluster identifier.");
  }

  try {
    const response = await fetch(`/api/cluster-deployments/${namespace}/${clusterId}/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    return await createClientResult(response, "Failed to update cluster settings.", () => null);
  } catch (error) {
    return {
      ok: false,
      data: null,
      message: error instanceof Error ? error.message : "A network error occurred.",
      status: 0,
    };
  }
}
