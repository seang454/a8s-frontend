import { callBackendWorkspaceBootstrap } from "@/lib/keycloak-onboarding-sync";

const WORKSPACE_NAMESPACE_STORAGE_KEY = "a8s.workspaceNamespace";
const NAMESPACE_PODS_CACHE_PREFIX = "a8s.namespacePods:";
const PROJECTS_CACHE_PREFIX = "a8s.cache.projects";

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

export function clearCachedWorkspaceNamespace() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(WORKSPACE_NAMESPACE_STORAGE_KEY);
  } catch {
    // Ignore storage failures and let the next backend read provide the value.
  }
}

function clearStorageByPrefix(storage: Storage | undefined, prefixes: string[]) {
  if (!storage) {
    return;
  }

  const keysToRemove: string[] = [];

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key && prefixes.some((prefix) => key === prefix || key.startsWith(prefix))) {
      keysToRemove.push(key);
    }
  }

  for (const key of keysToRemove) {
    storage.removeItem(key);
  }
}

export function clearWorkspaceRuntimeCaches() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    clearStorageByPrefix(window.sessionStorage, [
      WORKSPACE_NAMESPACE_STORAGE_KEY,
      NAMESPACE_PODS_CACHE_PREFIX,
    ]);
    clearStorageByPrefix(window.localStorage, [
      PROJECTS_CACHE_PREFIX,
    ]);
  } catch {
    // Runtime caches are optimization only; ignore storage failures.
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
  const result = await fetchWorkspaceNamespaceResult(method);
  return result.namespace;
}

async function fetchWorkspaceNamespaceResult(method: "GET" | "POST") {
  const { response, payload } = await callBackendWorkspaceBootstrap(method);
  const namespace = extractWorkspaceNamespace(payload);

  if (response.ok && namespace) {
    persistWorkspaceNamespace(namespace);
  }

  return {
    ok: response.ok,
    status: response.status,
    namespace: response.ok ? namespace : null,
  };
}

export async function resolveExistingWorkspaceNamespace(
  fallback: string | null = null,
  options: { useCache?: boolean } = {},
) {
  if (options.useCache !== false) {
    const cachedNamespace = readCachedWorkspaceNamespace();
    if (cachedNamespace) {
      return cachedNamespace;
    }
  }

  try {
    return (await fetchWorkspaceNamespace("GET")) || fallback;
  } catch {
    return fallback;
  }
}

export async function resolveWorkspaceNamespace(fallback = "default") {
  const cachedNamespace = readCachedWorkspaceNamespace();
  if (cachedNamespace) {
    return cachedNamespace;
  }

  if (!pendingWorkspaceNamespaceRequest) {
    const requestPromise = (async () => {
      const existingWorkspace = await fetchWorkspaceNamespaceResult("GET");
      if (existingWorkspace.namespace) {
        return existingWorkspace.namespace;
      }

      if (!existingWorkspace.ok) {
        return fallback;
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

export async function fetchWorkspaceProfile() {
  const { response, payload } = await callBackendWorkspaceBootstrap("GET");
  if (response.ok && payload && typeof payload === "object") {
    return payload as Record<string, unknown>;
  }
  return null;
}

export async function fetchQuotaPricing() {
  const res = await fetch("/api/workspaces/quota-pricing");
  if (!res.ok) return null;
  return await res.json() as { cpuPerCore: number; ramPerGi: number; storagePerGi: number };
}
