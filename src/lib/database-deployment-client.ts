"use client";

import type {
  CreateDatabaseDeploymentInput,
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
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

export async function deleteDatabaseDeploymentById(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}`,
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
    "Could not remove the database deployment.",
  );
}

export type { ClientDatabaseDeploymentResult };
