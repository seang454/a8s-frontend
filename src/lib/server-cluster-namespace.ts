import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export class WorkspaceNamespaceResolutionError extends Error {
  status: number;

  constructor(message: string, status = 503) {
    super(message);
    this.status = status;
  }
}

function normalizeNamespace(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractNamespace(payload: unknown) {
  if (
    payload
    && typeof payload === "object"
    && "namespace" in payload
    && typeof payload.namespace === "string"
  ) {
    return normalizeNamespace(payload.namespace);
  }

  return null;
}

function extractMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

export async function resolveEffectiveClusterNamespace(
  keycloakAccessToken: string,
  namespace: string,
) {
  const candidateNamespace = normalizeNamespace(namespace);
  if (candidateNamespace && candidateNamespace.toLowerCase() !== "default") {
    return candidateNamespace;
  }

  const bootstrapUrl = `${getBackendApiBaseUrl()}/api/v1/workspaces/bootstrap`;

  const readResponse = await fetch(bootstrapUrl, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });
  const readPayload = await parsePayload(readResponse);
  const readNamespace = extractNamespace(readPayload);
  if (readResponse.ok && readNamespace) {
    return readNamespace;
  }

  const bootstrapResponse = await fetch(bootstrapUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });
  const bootstrapPayload = await parsePayload(bootstrapResponse);
  const bootstrapNamespace = extractNamespace(bootstrapPayload);
  if (
    (bootstrapResponse.ok || bootstrapResponse.status === 202)
    && bootstrapNamespace
  ) {
    return bootstrapNamespace;
  }

  if (bootstrapResponse.status === 202 || readResponse.status === 202) {
    throw new WorkspaceNamespaceResolutionError(
      extractMessage(
        bootstrapPayload,
        "Workspace onboarding is still in progress. Please wait a moment and try again.",
      ),
      409,
    );
  }

  if (!bootstrapResponse.ok) {
    throw new WorkspaceNamespaceResolutionError(
      extractMessage(
        bootstrapPayload,
        "Could not resolve the workspace namespace for this account.",
      ),
      bootstrapResponse.status || 503,
    );
  }

  if (!readResponse.ok) {
    throw new WorkspaceNamespaceResolutionError(
      extractMessage(
        readPayload,
        "Could not resolve the workspace namespace for this account.",
      ),
      readResponse.status || 503,
    );
  }

  throw new WorkspaceNamespaceResolutionError(
    "Workspace namespace is not ready for this account yet.",
    409,
  );
}
