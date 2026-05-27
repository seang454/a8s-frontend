"use client";

import type {
  DatabaseConsoleConnectionTestRecord,
  DatabaseConsoleDataRecord,
  DatabaseConsoleNamespacesRecord,
  DatabaseConsoleObjectsRecord,
  DatabaseConsoleQueryRecord,
} from "@/types/database-console";

type ClientDatabaseConsoleResult<TData> = {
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
): Promise<ClientDatabaseConsoleResult<TData>> {
  const payload = await parseClientPayload(response);

  return {
    ok: response.ok,
    data: response.ok ? (payload as TData) : null,
    status: response.status,
    message: response.ok ? null : extractClientMessage(payload, fallbackMessage),
  };
}

export async function testDatabaseConsoleConnection(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/console/test`,
    {
      method: "POST",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleConnectionTestRecord>(
    response,
    "Could not test the database connection.",
  );
}

export async function fetchDatabaseConsoleNamespaces(deploymentId: string) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/console/namespaces`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleNamespacesRecord>(
    response,
    "Could not load explorer namespaces.",
  );
}

export async function fetchDatabaseConsoleObjects(
  deploymentId: string,
  namespace: string | null | undefined,
) {
  const searchParams = new URLSearchParams();
  if (namespace && namespace.trim().length > 0) {
    searchParams.set("namespace", namespace.trim());
  }

  const query = searchParams.toString();
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/console/objects${
      query ? `?${query}` : ""
    }`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleObjectsRecord>(
    response,
    "Could not load explorer objects.",
  );
}

export async function fetchDatabaseConsoleData(
  deploymentId: string,
  input: {
    namespace?: string | null;
    objectName: string;
    cursor?: string | null;
    pageSize?: number | null;
  },
) {
  const searchParams = new URLSearchParams();
  if (input.namespace && input.namespace.trim().length > 0) {
    searchParams.set("namespace", input.namespace.trim());
  }
  searchParams.set("objectName", input.objectName);
  if (input.cursor && input.cursor.trim().length > 0) {
    searchParams.set("cursor", input.cursor.trim());
  }
  if (typeof input.pageSize === "number" && Number.isFinite(input.pageSize)) {
    searchParams.set("pageSize", String(input.pageSize));
  }

  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/console/data?${searchParams.toString()}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleDataRecord>(
    response,
    "Could not load data preview.",
  );
}

export async function runDatabaseConsoleQuery(
  deploymentId: string,
  query: string,
) {
  const response = await fetch(
    `/api/database-deployments/${encodeURIComponent(deploymentId)}/console/query`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    },
  );

  return createClientResult<DatabaseConsoleQueryRecord>(
    response,
    "Could not run the database query.",
  );
}

export type { ClientDatabaseConsoleResult };
