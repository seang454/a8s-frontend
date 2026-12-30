"use client";

import { warnAboutKeptDisks } from "@/lib/database-disks";
import type {
  CloneDatabaseDeploymentFromBackupInput,
  CreateDatabaseDeploymentInput,
  DatabaseDeploymentBackupRestoreRecord,
  DatabaseDeploymentBackupSettingsRecord,
  DatabaseDeploymentBackupTriggerRecord,
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentMetricsRecord,
  DatabaseDeploymentPasswordRotationRecord,
  DatabaseDeploymentPasswordVerificationRecord,
  DatabaseDeploymentRecord,
  RotateDatabaseDeploymentPasswordInput,
  UpdateDatabaseDeploymentInput,
  UpgradeDatabaseDeploymentVersionInput,
  VerifyDatabaseDeploymentPasswordInput,
} from "@/types/database-deployment";

type ClientDatabaseDeploymentResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
};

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
): Promise<ClientDatabaseDeploymentResult<TData>> {
  const payload = await parseClientPayload(response);

  return {
    ok: response.ok,
    data: response.ok ? (payload as TData) : null,
    status: response.status,
    message: response.ok ? null : extractClientMessage(payload, fallbackMessage),
  };
}

export async function fetchDatabaseDeployments() {
  const response = await fetch("/api/database-deployments", {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<DatabaseDeploymentRecord[]>(
    response,
    "Could not load database deployments.",
  );
}

export async function createDatabaseDeployment(
  input: CreateDatabaseDeploymentInput,
) {
  const response = await fetch("/api/database-deployments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "The database deployment could not be completed.",
  );
}

export async function cloneDatabaseDeploymentFromBackup(
  input: CloneDatabaseDeploymentFromBackupInput,
) {
  const response = await fetch("/api/database-deployments/clone-from-backup", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "The database clone could not be started.",
  );
}

export async function fetchDatabaseDeploymentById(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "Could not load the latest database deployment status.",
  );
}

export async function fetchDatabaseDeploymentCredentials(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/credentials`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentCredentialsRecord>(
    response,
    "Could not load deployment credentials.",
  );
}

export async function fetchDatabaseDeploymentMetrics(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/metrics`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentMetricsRecord>(
    response,
    "Could not load deployment metrics.",
  );
}

export async function fetchClusterDeploymentMetrics(
  namespace: string,
  clusterId: string,
) {
  const response = await fetch(
    `/api/cluster-deployments/${encodeURIComponent(namespace)}/${encodeURIComponent(clusterId)}/metrics`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentMetricsRecord>(
    response,
    "Could not load cluster metrics.",
  );
}

export async function updateDatabaseDeployment(
  deploymentId: string,
  input: UpdateDatabaseDeploymentInput,
) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "Could not update the database deployment.",
  );
}

export async function upgradeDatabaseDeploymentVersion(
  deploymentId: string,
  input: UpgradeDatabaseDeploymentVersionInput,
) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/upgrade-version`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "Could not start the version upgrade.",
  );
}

export async function restartDatabaseDeployment(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/restart`,
    {
      method: "POST",
    },
  );

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "Could not restart the database deployment.",
  );
}

export async function rotateDatabaseDeploymentPassword(
  deploymentId: string,
  input: RotateDatabaseDeploymentPasswordInput,
) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/rotate-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  return createClientResult<DatabaseDeploymentPasswordRotationRecord>(
    response,
    "Could not rotate the database password.",
  );
}

export async function verifyDatabaseDeploymentPassword(
  deploymentId: string,
  input: VerifyDatabaseDeploymentPasswordInput,
) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/verify-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  return createClientResult<DatabaseDeploymentPasswordVerificationRecord>(
    response,
    "Could not verify the database password.",
  );
}

export async function deleteDatabaseDeploymentById(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}`,
    {
      method: "DELETE",
    },
  );
  await warnAboutKeptDisks(response);

  if (response.ok) {
    return {
      ok: true,
      data: null,
      status: response.status,
      message: null,
    } satisfies ClientDatabaseDeploymentResult<null>;
  }

  return createClientResult<null>(
    response,
    "Could not remove the database deployment.",
  );
}

export async function fetchDatabaseDeploymentBackupSettings(
  id: string,
  targetType: "SINGLE" | "CLUSTER" = "SINGLE",
) {
  const response = await fetch(
    `/api/backups/settings/${targetType}/${encodeURIComponent(id)}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentBackupSettingsRecord>(
    response,
    "Could not load backup settings.",
  );
}

export async function updateDatabaseDeploymentBackupSettings(
  deploymentId: string,
  input: {
    enabled?: boolean;
    destinationPath?: string | null;
    credentialSecret?: string | null;
    retentionPolicy?: string | null;
    schedule?: string | null;
    scheduleStartAt?: string | null;
  },
  targetType: "SINGLE" | "CLUSTER" = "SINGLE",
) {
  const response = await fetch(
    `/api/backups/settings/${targetType}/${encodeURIComponent(deploymentId)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  return createClientResult<DatabaseDeploymentBackupSettingsRecord>(
    response,
    "Could not update backup settings.",
  );
}

export async function triggerDatabaseDeploymentBackup(id: string, targetType: "SINGLE" | "CLUSTER" = "SINGLE") {
  const response = await fetch(
    `/api/backups/trigger/${targetType}/${encodeURIComponent(id)}`,
    {
      method: "POST",
    },
  );

  return createClientResult<DatabaseDeploymentBackupTriggerRecord>(
    response,
    "Could not start the backup.",
  );
}

export async function restoreDatabaseDeploymentBackupRun(
  id: string,
  runId: string,
  targetType: "SINGLE" | "CLUSTER" = "SINGLE"
) {
  const response = await fetch(
    `/api/backups/restore/${targetType}/${encodeURIComponent(id)}/${encodeURIComponent(runId)}`,
    {
      method: "POST",
    },
  );

  return createClientResult<DatabaseDeploymentBackupRestoreRecord>(
    response,
    "Could not restore this backup.",
  );
}

export async function cancelDatabaseDeploymentBackupRestore(
  id: string,
  runId: string,
  targetType: "SINGLE" | "CLUSTER" = "SINGLE"
) {
  const response = await fetch(
    `/api/backups/restore/${targetType}/${encodeURIComponent(id)}/${encodeURIComponent(runId)}/cancel`,
    {
      method: "POST",
    },
  );

  return createClientResult<DatabaseDeploymentBackupRestoreRecord>(
    response,
    "Could not cancel this restore.",
  );
}

export async function deleteDatabaseDeploymentBackupRun(
  id: string,
  runId: string,
  targetType: "SINGLE" | "CLUSTER" = "SINGLE"
) {
  const response = await fetch(
    `/api/backups/${targetType}/${encodeURIComponent(id)}/${encodeURIComponent(runId)}`,
    {
      method: "DELETE",
    },
  );

  if (response.ok) {
    return {
      ok: true,
      data: null,
      status: response.status,
      message: null,
    } satisfies ClientDatabaseDeploymentResult<null>;
  }

  return createClientResult<null>(
    response,
    "Could not remove this backup.",
  );
}

export function buildDatabaseDeploymentBackupDownloadPath(
  id: string,
  runId: string,
  targetType: "SINGLE" | "CLUSTER" = "SINGLE"
) {
  return `/api/backups/blob/${targetType}/${encodeURIComponent(id)}/${encodeURIComponent(runId)}`;
}

export type { ClientDatabaseDeploymentResult };
