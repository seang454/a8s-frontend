"use client";

import { warnAboutKeptDisks } from "@/lib/database-disks";
import type {
  ClusterConfigRecord,
  KubernetesDeploymentResult,
  DeploymentRecordResponse,
} from "@/types/cluster-deployment";

type ClientClusterDeploymentResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
};

type DeleteClusterDeploymentOptions = {
  deleteData?: boolean;
};

type UpgradeClusterVersionInput = {
  version: string;
};

type CloneClusterFromBackupInput = {
  sourceClusterId: string;
  backupRunId: string;
  releaseName?: string;
  projectName: string;
  databaseName?: string;
  username?: string;
  password?: string;
  version?: string;
  sizeProfile?: string;
  storageSize?: string;
  storageClass?: string;
  instances?: number;
  tlsEnabled?: boolean;
  monitoringEnabled?: boolean;
};

const CLUSTER_DELETE_TIMEOUT_MS = 120_000;

async function resolveClusterNamespace(namespace: string) {
  return namespace.trim() || "default";
}

async function parseClientPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function isMeaningfulClientMessage(value: string | null | undefined) {
  if (!value || value.trim().length < 4) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return ![
    "ok",
    "out",
    "stdout",
    "stderr",
    "null",
    "none",
    "done",
    "fail",
    "error",
  ].includes(normalized);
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
    isMeaningfulClientMessage(payload.details)
  ) {
    return payload.details.trim();
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    isMeaningfulClientMessage(payload.message)
  ) {
    return payload.message.trim();
  }

  if (typeof payload === "string" && isMeaningfulClientMessage(payload)) {
    return payload.trim();
  }

  return fallback;
}

async function createClientResult<TData>(
  response: Response,
  fallbackMessage: string,
): Promise<ClientClusterDeploymentResult<TData>> {
  const payload = await parseClientPayload(response);

  return {
    ok: response.ok,
    data: response.ok ? (payload as TData) : null,
    status: response.status,
    message: response.ok ? null : extractClientMessage(payload, fallbackMessage),
  };
}

function buildDeleteClusterDeploymentPath(
  namespace: string,
  clusterId: string,
  options?: DeleteClusterDeploymentOptions,
) {
  const path = `/api/cluster-deployments/${encodeURIComponent(namespace)}/${encodeURIComponent(clusterId)}`;

  if (!options?.deleteData) {
    return path;
  }

  return `${path}?deleteData=true`;
}

function createTimeoutSignal(timeoutMs: number) {
  const timeoutFactory = (
    AbortSignal as typeof AbortSignal & {
      timeout?: (milliseconds: number) => AbortSignal;
    }
  ).timeout;

  if (typeof timeoutFactory === "function") {
    return timeoutFactory(timeoutMs);
  }

  const controller = new AbortController();
  globalThis.setTimeout(() => controller.abort(), timeoutMs);
  return controller.signal;
}

function isTimeoutOrAbortError(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

export async function fetchClusterDeployments(namespace: string) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(`/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}`, {
      method: "GET",
      cache: "no-store",
    });

    return createClientResult<ClusterConfigRecord[]>(
      response,
      "Could not load cluster deployments.",
    );
  } catch (error) {
    console.error("Failed to fetch cluster deployments:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not reach the server.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function createClusterDeployment(
  namespace: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  input: any, // We will use the raw ClusterDeploymentRequest JSON from the frontend
) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(`/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    return createClientResult<KubernetesDeploymentResult>(
      response,
      "The cluster deployment could not be completed.",
    );
  } catch (error) {
    console.error("Failed to create cluster deployment:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not send deployment request.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function fetchClusterDeploymentById(namespace: string, clusterId: string) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}/${encodeURIComponent(clusterId)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    return createClientResult<ClusterConfigRecord>(
      response,
      "Could not load the latest cluster status.",
    );
  } catch (error) {
    console.error("Failed to fetch cluster deployment:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not load cluster details.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function fetchClusterDeploymentRecords(namespace: string, clusterId: string) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}/${encodeURIComponent(clusterId)}/deployments`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    return createClientResult<DeploymentRecordResponse[]>(
      response,
      "Could not load the cluster deployment records.",
    );
  } catch (error) {
    console.error("Failed to fetch cluster deployment records:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not load deployment history.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function rotateClusterPassword(namespace: string, clusterId: string, password?: string) {
  const resolvedNamespace = await resolveClusterNamespace(namespace);
  const response = await fetch(
    `/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}/${encodeURIComponent(clusterId)}/rotate-password`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    },
  );
  return createClientResult<{ password: string; message: string }>(response, "Could not rotate the cluster password.");
}

export async function updateClusterDeployment(
  namespace: string,
  clusterId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  input: any,
) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}/${encodeURIComponent(clusterId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      },
    );

    return createClientResult<KubernetesDeploymentResult>(
      response,
      "Could not update the cluster.",
    );
  } catch (error) {
    console.error("Failed to update cluster deployment:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not send update request.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function upgradeClusterDeploymentVersion(
  namespace: string,
  clusterId: string,
  input: UpgradeClusterVersionInput,
) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}/${encodeURIComponent(clusterId)}/upgrade-version`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      },
    );

    return createClientResult<KubernetesDeploymentResult>(
      response,
      "Could not start the cluster version upgrade.",
    );
  } catch (error) {
    console.error("Failed to upgrade cluster version:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not send version upgrade request.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function cloneClusterDeploymentFromBackup(
  namespace: string,
  input: CloneClusterFromBackupInput,
) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(resolvedNamespace)}/clone-from-backup`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      },
    );

    return createClientResult<KubernetesDeploymentResult>(
      response,
      "Could not start the cluster clone.",
    );
  } catch (error) {
    console.error("Failed to clone cluster deployment:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: "Network error: Could not send cluster clone request.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export async function deleteClusterDeploymentById(
  namespace: string,
  clusterId: string,
  options?: DeleteClusterDeploymentOptions,
) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      buildDeleteClusterDeploymentPath(resolvedNamespace, clusterId, options),
      {
        method: "DELETE",
        signal: createTimeoutSignal(CLUSTER_DELETE_TIMEOUT_MS),
      },
    );

    await warnAboutKeptDisks(response);

    if (response.ok) {
      return {
        ok: true,
        data: null,
        status: response.status,
        message: null,
      } satisfies ClientClusterDeploymentResult<null>;
    }

    return createClientResult<null>(
      response,
      "Could not remove the cluster deployment.",
    );
  } catch (error) {
    console.error("Failed to delete cluster deployment:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: isTimeoutOrAbortError(error)
        ? "Delete request timed out while waiting for the backend cleanup."
        : "Network error: Could not send delete request.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}

export type { ClientClusterDeploymentResult };

export async function deleteClusterDeployment(
  clusterId: string,
  namespace: string = "default",
  options?: DeleteClusterDeploymentOptions,
) {
  try {
    const resolvedNamespace = await resolveClusterNamespace(namespace);
    const response = await fetch(
      buildDeleteClusterDeploymentPath(resolvedNamespace, clusterId, options),
      {
        method: "DELETE",
        signal: createTimeoutSignal(CLUSTER_DELETE_TIMEOUT_MS),
      },
    );

    await warnAboutKeptDisks(response);

    return createClientResult<KubernetesDeploymentResult>(
      response,
      "Could not remove the database cluster.",
    );
  } catch (error) {
    console.error("Failed to delete cluster deployment:", error);
    return {
      ok: false,
      data: null,
      status: 0,
      message: isTimeoutOrAbortError(error)
        ? "Delete request timed out while waiting for the backend cleanup."
        : "Network error: Could not send delete request.",
    } satisfies ClientClusterDeploymentResult<null>;
  }
}
