"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  GitBranch,
  Link2,
  LoaderCircle,
  ShieldAlert,
} from "lucide-react";
import type { DeploymentProject, RepoProvider } from "@/data/deployments/deployment-types";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { fontWeights, typography } from "@/styles/typography";
import { isGitProviderNotConfiguredMessage } from "@/lib/git-provider-sync";

type ProviderKey = RepoProvider;

type RepositoryListItem = {
  provider: ProviderKey;
  id: string | null;
  name: string;
  fullName: string | null;
  htmlUrl: string | null;
  cloneUrl: string | null;
  defaultBranch: string | null;
  privateRepo: boolean;
};

type ProviderPanelState = {
  status: "loading" | "ready" | "connect-required" | "auto-connect" | "connecting" | "error";
  repositories: RepositoryListItem[];
  message: string | null;
  redirectUrl?: string | null;
};

type RepositoryListRouteResponse = {
  status: "ready" | "connect-required" | "auto-connect" | "error";
  repositories: RepositoryListItem[];
  message?: string;
  redirectUrl?: string;
};

const providers: ProviderKey[] = ["github", "gitlab"];
const providerPreferenceStorageKey = "a8s-preferred-repo-provider";
const providerStateCacheStorageKey = "a8s-repository-panel-cache";
const providerStateCacheTtlMs = 1000 * 60 * 2;

type ProviderStateSnapshot = {
  cachedAt: number;
  providerStates: Record<ProviderKey, ProviderPanelState>;
};

let inMemoryProviderStateSnapshot: ProviderStateSnapshot | null = null;
let inFlightProviderStatePromise: Promise<Record<ProviderKey, ProviderPanelState>> | null = null;

function createLoadingProviderStates(): Record<ProviderKey, ProviderPanelState> {
  return {
    github: {
      status: "loading",
      repositories: [],
      message: null,
      redirectUrl: null,
    },
    gitlab: {
      status: "loading",
      repositories: [],
      message: null,
      redirectUrl: null,
    },
  };
}

function cloneProviderState(
  state: ProviderPanelState,
): ProviderPanelState {
  return {
    ...state,
    repositories: state.repositories.map((repository) => ({
      ...repository,
    })),
    redirectUrl: state.redirectUrl ?? null,
  };
}

function cloneProviderStates(
  states: Record<ProviderKey, ProviderPanelState>,
) {
  return {
    github: cloneProviderState(states.github),
    gitlab: cloneProviderState(states.gitlab),
  } satisfies Record<ProviderKey, ProviderPanelState>;
}

function isSnapshotFresh(snapshot: ProviderStateSnapshot) {
  return Date.now() - snapshot.cachedAt < providerStateCacheTtlMs;
}

function readPersistedProviderStateSnapshot() {
  if (typeof window === "undefined") {
    return null;
  }

  const rawValue = window.sessionStorage.getItem(providerStateCacheStorageKey);
  if (!rawValue) {
    return null;
  }

  try {
    const parsedValue = JSON.parse(rawValue) as ProviderStateSnapshot;

    if (
      typeof parsedValue !== "object"
      || parsedValue === null
      || typeof parsedValue.cachedAt !== "number"
      || typeof parsedValue.providerStates !== "object"
      || parsedValue.providerStates === null
      || !("github" in parsedValue.providerStates)
      || !("gitlab" in parsedValue.providerStates)
    ) {
      return null;
    }

    return {
      cachedAt: parsedValue.cachedAt,
      providerStates: cloneProviderStates(
        parsedValue.providerStates as Record<ProviderKey, ProviderPanelState>,
      ),
    } satisfies ProviderStateSnapshot;
  } catch {
    return null;
  }
}

function persistProviderStateSnapshot(
  providerStates: Record<ProviderKey, ProviderPanelState>,
) {
  const snapshot = {
    cachedAt: Date.now(),
    providerStates: cloneProviderStates(providerStates),
  } satisfies ProviderStateSnapshot;

  inMemoryProviderStateSnapshot = snapshot;

  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(
      providerStateCacheStorageKey,
      JSON.stringify(snapshot),
    );
  }

  return cloneProviderStates(snapshot.providerStates);
}

function clearProviderStateSnapshotCache() {
  inMemoryProviderStateSnapshot = null;

  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(providerStateCacheStorageKey);
  }
}

function clearProviderConnectRedirectCache(provider: ProviderKey) {
  clearProviderStateSnapshotCache();

  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(
    `${providerPreferenceStorageKey}:auto-connect:${provider}`,
  );
  window.sessionStorage.removeItem(
    `${providerPreferenceStorageKey}:monolith-auto-connect:${provider}`,
  );
}

function resolveCachedProviderStates() {
  if (inMemoryProviderStateSnapshot) {
    return {
      providerStates: cloneProviderStates(inMemoryProviderStateSnapshot.providerStates),
      isFresh: isSnapshotFresh(inMemoryProviderStateSnapshot),
    };
  }

  const persistedSnapshot = readPersistedProviderStateSnapshot();
  if (!persistedSnapshot) {
    return null;
  }

  inMemoryProviderStateSnapshot = persistedSnapshot;

  return {
    providerStates: cloneProviderStates(persistedSnapshot.providerStates),
    isFresh: isSnapshotFresh(persistedSnapshot),
  };
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  return fallback;
}

async function loadProviderState(
  provider: ProviderKey,
): Promise<ProviderPanelState> {
  try {
    const response = await fetch(`/api/git-integrations/${provider}`, {
      method: "GET",
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);

    if (
      response.ok
      && payload
      && typeof payload === "object"
      && "status" in payload
      && "repositories" in payload
      && Array.isArray(payload.repositories)
    ) {
      const normalizedPayload = payload as RepositoryListRouteResponse;

      return {
        status: normalizedPayload.status,
        repositories: normalizedPayload.repositories,
        message: normalizedPayload.message || null,
        redirectUrl: normalizedPayload.redirectUrl || null,
      };
    }

    if (response.ok && Array.isArray(payload)) {
      return {
        status: "ready",
        repositories: payload as RepositoryListItem[],
        message: null,
      };
    }

    const message = extractErrorMessage(
      payload,
      `Failed to load ${getRepositoryProviderLabel(provider)} repositories.`,
    );

    return {
      status: "error",
      repositories: [],
      message,
      redirectUrl: null,
    };
  } catch {
    return {
      status: "error",
      repositories: [],
      message: `Could not reach ${getRepositoryProviderLabel(provider)} right now.`,
      redirectUrl: null,
    };
  }
}

function createProviderOrder(preferredProvider: ProviderKey | null) {
  if (!preferredProvider || !providers.includes(preferredProvider)) {
    return providers;
  }

  return [preferredProvider, ...providers.filter((provider) => provider !== preferredProvider)];
}

function readPreferredProvider() {
  if (typeof window === "undefined") {
    return null;
  }

  const storedProvider = window.localStorage.getItem(providerPreferenceStorageKey);
  return storedProvider === "github" || storedProvider === "gitlab" ? storedProvider : null;
}

function persistPreferredProvider(provider: ProviderKey) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(providerPreferenceStorageKey, provider);
}

async function resolveProviderStates(preferredProvider: ProviderKey | null) {
  const nextStates = createLoadingProviderStates();
  let activeProviderResolved = false;

  for (const provider of createProviderOrder(preferredProvider)) {
    if (activeProviderResolved) {
      nextStates[provider] = {
        status: "connect-required",
        repositories: [],
        message: null,
      };
      continue;
    }

    const state = await loadProviderState(provider);
    nextStates[provider] = state;

    if (state.status === "ready") {
      persistPreferredProvider(provider);
      activeProviderResolved = true;
    }
  }

  return nextStates;
}

async function loadCachedOrFreshProviderStates(
  preferredProvider: ProviderKey | null,
  {
    forceRefresh = false,
  }: {
    forceRefresh?: boolean;
  } = {},
) {
  const cachedState = resolveCachedProviderStates();

  if (!forceRefresh && cachedState?.isFresh) {
    return cloneProviderStates(cachedState.providerStates);
  }

  if (!forceRefresh && inFlightProviderStatePromise) {
    return cloneProviderStates(await inFlightProviderStatePromise);
  }

  const nextStatePromise = resolveProviderStates(preferredProvider)
    .then((nextStates) => persistProviderStateSnapshot(nextStates))
    .finally(() => {
      inFlightProviderStatePromise = null;
    });

  inFlightProviderStatePromise = nextStatePromise;

  return cloneProviderStates(await nextStatePromise);
}

export function RepositoryListPanel({
  projects,
}: {
  projects: DeploymentProject[];
}) {
  const [providerStates, setProviderStates] = useState<Record<ProviderKey, ProviderPanelState>>(
    () => {
      const cachedState = inMemoryProviderStateSnapshot;

      return cachedState
        ? cloneProviderStates(cachedState.providerStates)
        : createLoadingProviderStates();
    },
  );
  const [isRefreshingProviders, setIsRefreshingProviders] = useState(false);
  const [hasLoadedProviderStates, setHasLoadedProviderStates] = useState(
    Boolean(inMemoryProviderStateSnapshot),
  );

  const workspaceProjectCount = projects.length;
  const repositories = providers
    .flatMap((provider) => providerStates[provider].repositories)
    .sort((left, right) => {
      const leftName = left.fullName || left.name;
      const rightName = right.fullName || right.name;

      return leftName.localeCompare(rightName);
    });
  const connectedProviderCount = providers.filter(
    (provider) => providerStates[provider].status === "ready",
  ).length;
  const connectableProviders = providers.filter(
    (provider) => {
      const status = providerStates[provider].status;
      return status === "connect-required" || status === "connecting" || status === "auto-connect";
    },
  );
  const providerErrors = providers.filter(
    (provider) => providerStates[provider].status === "error",
  );
  const visibleConnectableProviders = connectedProviderCount === 0 ? connectableProviders : [];
  const visibleProviderErrors = connectedProviderCount === 0 ? providerErrors : [];
  const hasLoadingProvider = providers.some(
    (provider) => providerStates[provider].status === "loading",
  );
  const shouldShowInitialLoadingState = !hasLoadedProviderStates && hasLoadingProvider;
  const autoConnectProvider = providers.find(
    (provider) => providerStates[provider].status === "auto-connect",
  );
  const isConnectingProvider = providers.some(
    (provider) => providerStates[provider].status === "connecting"
      || providerStates[provider].status === "auto-connect",
  );

  useEffect(() => {
    let cancelled = false;

    async function syncProviders() {
      const cachedState = resolveCachedProviderStates();

      if (cachedState && !cancelled) {
        setProviderStates(cachedState.providerStates);
        setHasLoadedProviderStates(true);
      }

      if (!cachedState?.isFresh && !cancelled) {
        setIsRefreshingProviders(true);
      }

      const nextStates = await loadCachedOrFreshProviderStates(
        readPreferredProvider(),
        {
          forceRefresh: !cachedState?.isFresh,
        },
      );

      if (!cancelled) {
        setProviderStates(nextStates);
        setHasLoadedProviderStates(true);
        setIsRefreshingProviders(false);
      }
    }

    void syncProviders();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!autoConnectProvider) {
      return;
    }

    const redirectUrl = providerStates[autoConnectProvider].redirectUrl;
    const attemptStorageKey = `${providerPreferenceStorageKey}:auto-connect:${autoConnectProvider}`;
    if (typeof window !== "undefined" && window.sessionStorage.getItem(attemptStorageKey) === "done") {
      return;
    }

    if (!redirectUrl) {
      return;
    }

    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(attemptStorageKey, "done");
      window.location.assign(redirectUrl);
    }
  }, [autoConnectProvider, providerStates]);

  async function handleConnectProvider(provider: ProviderKey) {
    persistPreferredProvider(provider);
    clearProviderConnectRedirectCache(provider);
    setProviderStates((current) => ({
      ...current,
        [provider]: {
          ...current[provider],
          status: "connecting",
          message: null,
          redirectUrl: null,
        },
      }));

    try {
      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "POST",
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractErrorMessage(
          payload,
          `Failed to connect ${getRepositoryProviderLabel(provider)}.`,
        );

        setProviderStates((current) => ({
          ...current,
          [provider]: {
          ...current[provider],
          status: "error",
          message,
          redirectUrl: null,
        },
      }));
        return;
      }

      const redirectUrl =
        payload
        && typeof payload === "object"
        && "url" in payload
        && typeof payload.url === "string"
          ? payload.url.trim()
          : "";

      if (!redirectUrl) {
        setProviderStates((current) => ({
          ...current,
          [provider]: {
          ...current[provider],
          status: "error",
          message: `A ${getRepositoryProviderLabel(provider)} redirect URL was not returned.`,
          redirectUrl: null,
        },
      }));
        return;
      }

      window.location.assign(redirectUrl);
    } catch {
      setProviderStates((current) => ({
        ...current,
        [provider]: {
          ...current[provider],
          status: "error",
          message: `Could not connect ${getRepositoryProviderLabel(provider)} right now.`,
          redirectUrl: null,
        },
      }));
    }
  }

  return (
    <aside
      style={{
        display: "grid",
        gap: 14,
        alignSelf: "start",
        position: "sticky",
        top: 0,
      }}
    >
      <section
        style={{
          display: "grid",
          gap: 14,
          padding: "16px",
          borderRadius: 18,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow: "0 14px 30px var(--dashboard-shadow)",
        }}
      >
        <div style={{ display: "grid", gap: 6 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <h2
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 15,
              }}
            >
              Repositories
            </h2>
            <span
              style={{
                minHeight: 24,
                minWidth: 24,
                padding: "0 8px",
                borderRadius: 999,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--dashboard-text)",
                ...typography.caption,
                fontWeight: fontWeights.bold,
                lineHeight: 1,
              }}
            >
              {repositories.length}
            </span>
          </div>

          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            {hasLoadingProvider && repositories.length === 0
              ? "Checking the most relevant Git connection for this workspace."
              : isRefreshingProviders && repositories.length > 0
                ? "Showing cached repositories while refreshing the latest provider state."
              : connectedProviderCount > 0
                ? "Showing repositories from the active connected provider."
                : "Connect GitHub or GitLab to load repositories for this workspace."}
          </p>
        </div>

        {shouldShowInitialLoadingState && repositories.length === 0 ? (
          <div
            style={{
              display: "grid",
              gap: 10,
              padding: "16px",
              borderRadius: 16,
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
            }}
          >
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 14,
                border: "1px solid var(--dashboard-border)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--dashboard-accent)",
                background: "var(--dashboard-panel)",
              }}
            >
              <LoaderCircle size={18} className="animate-spin" />
            </span>
            <div style={{ display: "grid", gap: 5 }}>
              <strong
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 15,
                }}
              >
                Loading repositories
              </strong>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                We’re checking your active Git provider before showing repository choices.
              </span>
            </div>
          </div>
        ) : null}

        {repositories.length > 0 ? (
          <div style={{ display: "grid", gap: 10 }}>
            {repositories.map((repository) => {
              const repositoryLabel = repository.fullName || repository.name;
              const repositoryUrl =
                repository.htmlUrl
                || buildRepositoryUrl(repository.provider, repositoryLabel);

              return (
                <a
                  key={`${repository.provider}:${repository.id ?? repositoryLabel}`}
                  href={repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "12px",
                  borderRadius: 14,
                  border: "1px solid var(--dashboard-border)",
                  background: "color-mix(in srgb, var(--dashboard-panel) 82%, transparent)",
                  color: "inherit",
                  textDecoration: "none",
                  userSelect: "text",
                  WebkitUserSelect: "text",
                }}
              >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <RepoProviderMark provider={repository.provider} />
                    <ArrowUpRight size={14} color="var(--dashboard-muted)" />
                  </div>

                  <div style={{ display: "grid", gap: 4 }}>
                    <strong
                      style={{
                        ...typography.bodyStrong,
                        color: "var(--dashboard-text)",
                        fontSize: 13.5,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {repositoryLabel}
                    </strong>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {getRepositoryProviderLabel(repository.provider)}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 7,
                        minHeight: 26,
                        padding: "0 10px",
                        borderRadius: 999,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        ...typography.caption,
                        lineHeight: 1,
                      }}
                    >
                      <GitBranch size={12} />
                      {repository.defaultBranch || "No default branch"}
                    </span>

                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {repository.privateRepo ? "Private repository" : "Public repository"}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        ) : null}

        {connectedProviderCount > 0 && repositories.length === 0 && !hasLoadingProvider ? (
          <div
            style={{
              display: "grid",
              gap: 8,
              padding: "14px",
              borderRadius: 14,
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel) 82%, transparent)",
            }}
          >
            <strong
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 14,
              }}
            >
              No repositories available yet
            </strong>
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
              }}
            >
              Your connected provider is live, but there are no accessible repositories to show right now.
            </span>
          </div>
        ) : null}

        {visibleConnectableProviders.length > 0 ? (
          <div style={{ display: "grid", gap: 12 }}>
            {visibleConnectableProviders.map((provider) => {
              const isSubmitting = providerStates[provider].status === "connecting";

              return (
                <div
                  key={provider}
                  style={{
                    display: "grid",
                    gap: 12,
                    padding: "16px",
                    borderRadius: 16,
                    border: "1px solid var(--dashboard-border)",
                    background: "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                  }}
                >
                  <div style={{ display: "grid", gap: 8 }}>
                    <span
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 14,
                        background:
                          "linear-gradient(135deg, color-mix(in srgb, var(--primary) 20%, transparent), color-mix(in srgb, var(--secondary) 18%, transparent))",
                        border: "1px solid var(--dashboard-border)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--dashboard-accent)",
                      }}
                    >
                      <Link2 size={18} />
                    </span>

                    <div style={{ display: "grid", gap: 5 }}>
                      <strong
                        style={{
                          ...typography.bodyStrong,
                          color: "var(--dashboard-text)",
                          fontSize: 15,
                        }}
                      >
                        Connect {getRepositoryProviderLabel(provider)}
                      </strong>
                      <span
                        style={{
                          ...typography.bodySm,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        Connect {getRepositoryProviderLabel(provider)} once and we’ll sync repositories
                        automatically for this workspace.
                      </span>
                    </div>
                  </div>

                  {providerStates[provider].message ? (
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {providerStates[provider].message}
                    </span>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      void handleConnectProvider(provider);
                    }}
                    disabled={isConnectingProvider}
                    style={{
                      minHeight: 40,
                      padding: "0 14px",
                      border: "none",
                      borderRadius: 13,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      color: "#ffffff",
                      backgroundImage:
                        "linear-gradient(135deg, var(--primary), var(--secondary))",
                      boxShadow: "0 10px 22px rgb(255 106 24 / 0.16)",
                      ...typography.bodySm,
                      fontWeight: fontWeights.semibold,
                      cursor: isConnectingProvider ? "wait" : "pointer",
                      opacity: isConnectingProvider ? 0.8 : 1,
                    }}
                  >
                    {isSubmitting ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : null}
                    Connect {getRepositoryProviderLabel(provider)}
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {visibleProviderErrors.length > 0 ? (
          <div style={{ display: "grid", gap: 10 }}>
            {visibleProviderErrors.map((provider) => (
              (() => {
                const providerMessage = providerStates[provider].message;
                const isProviderNotConfigured = isGitProviderNotConfiguredMessage(providerMessage);

                return (
              <div
                key={provider}
                style={{
                  display: "grid",
                  gap: 8,
                  padding: "14px",
                  borderRadius: 14,
                  border: "1px solid color-mix(in srgb, #ff6b6b 28%, var(--dashboard-border) 72%)",
                  background: "color-mix(in srgb, #ff6b6b 10%, transparent)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    color: "#ff6b6b",
                  }}
                >
                  <ShieldAlert size={16} />
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      fontSize: 14,
                    }}
                  >
                    {isProviderNotConfigured
                      ? `Enable ${getRepositoryProviderLabel(provider)} first`
                      : `${getRepositoryProviderLabel(provider)} needs attention`}
                  </strong>
                </div>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {providerMessage
                    || `We couldn’t load ${getRepositoryProviderLabel(provider)} repositories.`}
                </span>
              </div>
                );
              })()
            ))}
          </div>
        ) : null}

        {!hasLoadingProvider
        && repositories.length === 0
        && visibleConnectableProviders.length === 0
        && visibleProviderErrors.length === 0 ? (
          <div
            style={{
              display: "grid",
              gap: 8,
              padding: "14px",
              borderRadius: 14,
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel) 82%, transparent)",
            }}
          >
            <strong
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 14,
              }}
            >
              Repository list is empty
            </strong>
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
              }}
            >
              {workspaceProjectCount > 0
                ? `This workspace already has ${workspaceProjectCount} project${workspaceProjectCount > 1 ? "s" : ""}, but no repository source is available yet.`
                : "Connect a Git provider first, then your repositories will show up here."}
            </span>
          </div>
        ) : null}
      </section>
    </aside>
  );
}
