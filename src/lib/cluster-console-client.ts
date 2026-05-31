"use client";

import type {
  DatabaseConsoleConnectionTestRecord,
  DatabaseConsoleDataRecord,
  DatabaseConsoleNamespacesRecord,
  DatabaseConsoleObjectsRecord,
  DatabaseConsoleQueryRecord,
} from "@/types/database-console";
import type {
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
} from "@/types/database-deployment";

type ClientClusterConsoleResult<TData> = {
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
): Promise<ClientClusterConsoleResult<TData>> {
  const payload = await parseClientPayload(response);

  return {
    ok: response.ok,
    data: response.ok ? (payload as TData) : null,
    status: response.status,
    message: response.ok ? null : extractClientMessage(payload, fallbackMessage),
  };
}

function clusterConsoleBasePath(namespace: string, clusterId: string) {
  return `/api/cluster-deployments/${encodeURIComponent(namespace)}/${encodeURIComponent(clusterId)}/console`;
}

export async function fetchClusterConsoleDeployment(namespace: string, clusterId: string) {
  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/deployment`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentRecord>(
    response,
    "Could not load cluster console deployment details.",
  );
}

export async function fetchClusterConsoleCredentials(namespace: string, clusterId: string) {
  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/credentials`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseDeploymentCredentialsRecord>(
    response,
    "Could not load cluster console credentials.",
  );
}

export async function testClusterConsoleConnection(namespace: string, clusterId: string) {
  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/test`,
    {
      method: "POST",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleConnectionTestRecord>(
    response,
    "Could not test the cluster database connection.",
  );
}

export async function fetchClusterConsoleNamespaces(namespace: string, clusterId: string) {
  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/namespaces`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleNamespacesRecord>(
    response,
    "Could not load cluster explorer namespaces.",
  );
}

export async function fetchClusterConsoleObjects(
  namespace: string,
  clusterId: string,
  namespaceScope: string | null | undefined,
) {
  const searchParams = new URLSearchParams();
  if (namespaceScope && namespaceScope.trim().length > 0) {
    searchParams.set("namespaceScope", namespaceScope.trim());
  }

  const query = searchParams.toString();
  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/objects${query ? `?${query}` : ""}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleObjectsRecord>(
    response,
    "Could not load cluster explorer objects.",
  );
}

export async function fetchClusterConsoleData(
  namespace: string,
  clusterId: string,
  input: {
    namespace?: string | null;
    objectName: string;
    cursor?: string | null;
    pageSize?: number | null;
  },
) {
  const searchParams = new URLSearchParams();
  if (input.namespace && input.namespace.trim().length > 0) {
    searchParams.set("namespaceScope", input.namespace.trim());
  }
  searchParams.set("objectName", input.objectName);
  if (input.cursor && input.cursor.trim().length > 0) {
    searchParams.set("cursor", input.cursor.trim());
  }
  if (typeof input.pageSize === "number" && Number.isFinite(input.pageSize)) {
    searchParams.set("pageSize", String(input.pageSize));
  }

  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/data?${searchParams.toString()}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  return createClientResult<DatabaseConsoleDataRecord>(
    response,
    "Could not load cluster data preview.",
  );
}

export async function runClusterConsoleQuery(
  namespace: string,
  clusterId: string,
  query: string,
) {
  const response = await fetch(
    `${clusterConsoleBasePath(namespace, clusterId)}/query`,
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
    "Could not run the cluster database query.",
  );
}

export type { ClientClusterConsoleResult };
