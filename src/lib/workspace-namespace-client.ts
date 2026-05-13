import { callBackendWorkspaceBootstrap } from "@/lib/keycloak-onboarding-sync";

const WORKSPACE_NAMESPACE_STORAGE_KEY = "a8s.workspaceNamespace";

let pendingWorkspaceNamespaceRequest: Promise<string> | null = null;

function normalizeNamespace(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function readCachedWorkspaceNamespace() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return normalizeNamespace(
      window.sessionStorage.getItem(WORKSPACE_NAMESPACE_STORAGE_KEY),
    );
  } catch {
    return null;
  }
}

function persistWorkspaceNamespace(namespace: string | null) {
  if (typeof window === "undefined" || !namespace) {
    return;
  }

  try {
    window.sessionStorage.setItem(WORKSPACE_NAMESPACE_STORAGE_KEY, namespace);
  } catch {
    // Ignore storage failures and keep the in-memory result only.
  }
}

function extractWorkspaceNamespace(payload: unknown) {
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

async function fetchWorkspaceNamespace(method: "GET" | "POST") {
  const { response, payload } = await callBackendWorkspaceBootstrap(method);
  const namespace = extractWorkspaceNamespace(payload);

  if (response.ok && namespace) {
    persistWorkspaceNamespace(namespace);
    return namespace;
  }

  return null;
}

export async function resolveWorkspaceNamespace(fallback = "default") {
  const cachedNamespace = readCachedWorkspaceNamespace();
  if (cachedNamespace) {
    return cachedNamespace;
  }

  if (!pendingWorkspaceNamespaceRequest) {
    const requestPromise = (async () => {
      const existingNamespace = await fetchWorkspaceNamespace("GET");
      if (existingNamespace) {
        return existingNamespace;
      }

      const ensuredNamespace = await fetchWorkspaceNamespace("POST");
      return ensuredNamespace || fallback;
    })()
      .catch(() => {
        return fallback;
      })
      ;

    pendingWorkspaceNamespaceRequest = requestPromise.finally(() => {
      if (pendingWorkspaceNamespaceRequest === requestPromise) {
        pendingWorkspaceNamespaceRequest = null;
      }
    });
  }

  return pendingWorkspaceNamespaceRequest;
}
