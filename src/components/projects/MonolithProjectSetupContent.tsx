"use client";

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  FolderGit2,
  GitBranch,
  Link2,
  LoaderCircle,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import type { RepoProvider } from "@/data/deployments/deployment-types";
import { fontWeights, typography } from "@/styles/typography";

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

type RepositoryImportRouteResponse = {
  status: "ready" | "connect-required" | "auto-connect" | "error";
  repositories: RepositoryListItem[];
  message?: string;
  redirectUrl?: string;
  totalCount?: number;
  hasMore?: boolean;
};

type ProviderImportState = {
  status:
    | "loading"
    | "ready"
    | "connect-required"
    | "auto-connect"
    | "connecting"
    | "error";
  repositories: RepositoryListItem[];
  message: string | null;
  redirectUrl?: string | null;
  totalCount: number;
  hasMore: boolean;
};

type PendingRepositoryAction = "initial" | "search" | "more" | "provider" | null;

type ImportCacheSnapshot = {
  cachedAt: number;
  provider: ProviderKey;
  providerStates: Record<ProviderKey, ProviderImportState>;
};

const providers: ProviderKey[] = ["github", "gitlab"];
const providerPreferenceStorageKey = "a8s-preferred-repo-provider";
const importCacheStorageKey = "a8s-monolith-import-cache";
const initialRepositoryLimit = 10;
const repositoryLimitStep = 10;

let inMemoryImportCacheSnapshot: ImportCacheSnapshot | null = null;

function createLoadingProviderState(): ProviderImportState {
  return {
    status: "loading",
    repositories: [],
    message: null,
    redirectUrl: null,
    totalCount: 0,
    hasMore: false,
  };
}

function createLoadingProviderStates(): Record<ProviderKey, ProviderImportState> {
  return {
    github: createLoadingProviderState(),
    gitlab: createLoadingProviderState(),
  };
}

function cloneProviderState(state: ProviderImportState): ProviderImportState {
  return {
    ...state,
    repositories: state.repositories.map((repository) => ({ ...repository })),
    redirectUrl: state.redirectUrl ?? null,
  };
}

function cloneProviderStates(states: Record<ProviderKey, ProviderImportState>) {
  return {
    github: cloneProviderState(states.github),
    gitlab: cloneProviderState(states.gitlab),
  } satisfies Record<ProviderKey, ProviderImportState>;
}

function persistImportCacheSnapshot(
  provider: ProviderKey,
  providerStates: Record<ProviderKey, ProviderImportState>,
) {
  const snapshot = {
    cachedAt: Date.now(),
    provider,
    providerStates: cloneProviderStates(providerStates),
  } satisfies ImportCacheSnapshot;

  inMemoryImportCacheSnapshot = snapshot;

  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(
      importCacheStorageKey,
      JSON.stringify(snapshot),
    );
  }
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
  {
    limit,
    query,
  }: {
    limit: number | null;
    query: string;
  },
): Promise<ProviderImportState> {
  try {
    const params = new URLSearchParams();
    if (limit !== null) {
      params.set("limit", String(limit));
    }

    if (query.trim().length > 0) {
      params.set("query", query.trim());
    }

    const response = await fetch(
      `/api/git-integrations/${provider}?${params.toString()}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
    const payload = await response.json().catch(() => null);

    if (
      response.ok
      && payload
      && typeof payload === "object"
      && "status" in payload
      && "repositories" in payload
      && Array.isArray(payload.repositories)
    ) {
      const normalizedPayload = payload as RepositoryImportRouteResponse;

      return {
        status: normalizedPayload.status,
        repositories: normalizedPayload.repositories,
        message: normalizedPayload.message || null,
        redirectUrl: normalizedPayload.redirectUrl || null,
        totalCount:
          typeof normalizedPayload.totalCount === "number"
            ? normalizedPayload.totalCount
            : normalizedPayload.repositories.length,
        hasMore: Boolean(normalizedPayload.hasMore),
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
      totalCount: 0,
      hasMore: false,
    };
  } catch {
    return {
      status: "error",
      repositories: [],
      message: `Could not reach ${getRepositoryProviderLabel(provider)} right now.`,
      redirectUrl: null,
      totalCount: 0,
      hasMore: false,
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
  return storedProvider === "github" || storedProvider === "gitlab"
    ? storedProvider
    : null;
}

function persistPreferredProvider(provider: ProviderKey) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(providerPreferenceStorageKey, provider);
}

function resolveVisibleProvider(
  states: Record<ProviderKey, ProviderImportState>,
  fallbackProvider: ProviderKey,
) {
  const readyProvider = providers.find(
    (provider) => states[provider].status === "ready" || states[provider].status === "auto-connect",
  );
  if (readyProvider) {
    return readyProvider;
  }

  const connectRequiredProvider = providers.find(
    (provider) => states[provider].status === "connect-required",
  );
  if (connectRequiredProvider) {
    return connectRequiredProvider;
  }

  return fallbackProvider;
}

function buildSelectionLabel(repository: RepositoryListItem) {
  return repository.fullName || repository.name;
}

export function MonolithProjectSetupContent() {
  const [provider, setProvider] = useState<ProviderKey>(
    () => inMemoryImportCacheSnapshot?.provider ?? "github",
  );
  const [providerStates, setProviderStates] = useState<Record<ProviderKey, ProviderImportState>>(
    () =>
      inMemoryImportCacheSnapshot
        ? cloneProviderStates(inMemoryImportCacheSnapshot.providerStates)
        : createLoadingProviderStates(),
  );
  const [hasResolvedInitialProvider, setHasResolvedInitialProvider] = useState(
    Boolean(inMemoryImportCacheSnapshot),
  );
  const [isRefreshingProvider, setIsRefreshingProvider] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingRepositoryAction>(null);
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue.trim());
  const [visibleLimit, setVisibleLimit] = useState(initialRepositoryLimit);
  const [selectedRepository, setSelectedRepository] = useState<RepositoryListItem | null>(null);
  const skipNextSelectedRefreshRef = useRef(false);

  const activeState = providerStates[provider];
  const activeRepositories = activeState.repositories;
  const autoConnectProvider = providers.find(
    (candidateProvider) => providerStates[candidateProvider].status === "auto-connect",
  );
  const isInitialLoading =
    activeState.status === "loading"
    && activeRepositories.length === 0
    && !hasResolvedInitialProvider;
  const isProviderConnecting =
    activeState.status === "connecting" || activeState.status === "auto-connect";
  const isSearchingAllRepositories = pendingAction === "search" && isRefreshingProvider;
  const isLoadingMoreRepositories = pendingAction === "more" && isRefreshingProvider;
  const repositoryCountLabel = useMemo(() => {
    if (activeState.status !== "ready") {
      return null;
    }

    if (activeState.totalCount === 0) {
      return "0 repositories";
    }

    if (activeState.hasMore) {
      return `Showing ${activeRepositories.length} of ${activeState.totalCount}`;
    }

    return `${activeState.totalCount} repositories`;
  }, [activeRepositories.length, activeState]);
  const compactVisibleCount =
    activeState.status === "ready" ? activeRepositories.length : 0;
  const hasVisibleRepositories =
    activeState.status === "ready" && compactVisibleCount > 0;
  const loadMoreSummary = hasVisibleRepositories
    ? deferredSearchValue.length > 0
      ? `${activeState.totalCount} matching repositories across all ${getRepositoryProviderLabel(provider)} repos`
      : activeState.hasMore
      ? `Showing ${compactVisibleCount} of ${activeState.totalCount} repositories`
      : `Showing all ${activeState.totalCount} repositories`
    : null;
  const compactFieldStyle = {
    minHeight: 40,
    width: "100%",
    borderRadius: 12,
    border: "1px solid var(--dashboard-border)",
    background: "var(--dashboard-panel)",
    color: "var(--dashboard-text)",
    outline: "none",
    boxSizing: "border-box" as const,
    ...typography.bodySm,
  };

  useEffect(() => {
    if (hasResolvedInitialProvider) {
      return;
    }

    let cancelled = false;

    async function resolveInitialProvider() {
      setPendingAction("initial");
      setIsRefreshingProvider(true);

      const preferredProvider = readPreferredProvider() ?? provider;
      let nextStates = cloneProviderStates(createLoadingProviderStates());

      for (const candidateProvider of createProviderOrder(preferredProvider)) {
        const nextState = await loadProviderState(candidateProvider, {
          limit: initialRepositoryLimit,
          query: "",
        });

        if (cancelled) {
          return;
        }

        nextStates = {
          ...nextStates,
          [candidateProvider]: nextState,
        };
        setProviderStates((current) => ({
          ...current,
          [candidateProvider]: nextState,
        }));

        if (nextState.status === "ready" || nextState.status === "auto-connect") {
          break;
        }
      }

      if (cancelled) {
        return;
      }

      const nextProvider = resolveVisibleProvider(nextStates, preferredProvider);

      if (nextStates[nextProvider].status === "ready") {
        persistPreferredProvider(nextProvider);
      }

      setProvider(nextProvider);
      setProviderStates(nextStates);
      persistImportCacheSnapshot(nextProvider, nextStates);
      skipNextSelectedRefreshRef.current = true;
      setHasResolvedInitialProvider(true);
      setIsRefreshingProvider(false);
      setPendingAction(null);
    }

    void resolveInitialProvider();

    return () => {
      cancelled = true;
    };
  }, [hasResolvedInitialProvider, provider]);

  useEffect(() => {
    if (!hasResolvedInitialProvider) {
      return;
    }

    if (
      skipNextSelectedRefreshRef.current
      && visibleLimit === initialRepositoryLimit
      && deferredSearchValue.length === 0
    ) {
      skipNextSelectedRefreshRef.current = false;
      return;
    }

    let cancelled = false;

    async function refreshSelectedProvider() {
      setIsRefreshingProvider(true);

      const nextState = await loadProviderState(provider, {
        limit: deferredSearchValue.length > 0 ? null : visibleLimit,
        query: deferredSearchValue,
      });

      if (cancelled) {
        return;
      }

      if (nextState.status === "ready") {
        persistPreferredProvider(provider);
      }

      setProviderStates((current) => {
        const nextStates = {
          ...current,
          [provider]: nextState,
        };

        if (
          visibleLimit === initialRepositoryLimit
          && deferredSearchValue.length === 0
        ) {
          persistImportCacheSnapshot(provider, nextStates);
        }

        return nextStates;
      });
      setIsRefreshingProvider(false);
      setPendingAction(null);
    }

    void refreshSelectedProvider();

    return () => {
      cancelled = true;
    };
  }, [deferredSearchValue, hasResolvedInitialProvider, provider, visibleLimit]);

  useEffect(() => {
    if (!autoConnectProvider) {
      return;
    }

    const redirectUrl = providerStates[autoConnectProvider].redirectUrl;
    const attemptStorageKey = `${providerPreferenceStorageKey}:monolith-auto-connect:${autoConnectProvider}`;

    if (
      typeof window !== "undefined"
      && window.sessionStorage.getItem(attemptStorageKey) === "done"
    ) {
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

  async function handleConnectProvider() {
    persistPreferredProvider(provider);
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

  function handleProviderChange(nextProvider: ProviderKey) {
    if (nextProvider === provider) {
      return;
    }

    persistPreferredProvider(nextProvider);
    setPendingAction("provider");
    setProvider(nextProvider);
    setVisibleLimit(initialRepositoryLimit);
    setSearchValue("");
    setSelectedRepository(null);
  }

  function handleSelectRepository(repository: RepositoryListItem) {
    setSelectedRepository(repository);
  }

  return (
    <section
      style={{
        display: "grid",
        gap: 10,
        width: "100%",
      }}
    >
      <article
        style={{
          display: "grid",
          gap: 16,
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            paddingBottom: 6,
          }}
        >
          <Link
            href="/project/new"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              textDecoration: "none",
              color: "var(--dashboard-muted-strong)",
              ...typography.bodySm,
            }}
          >
            <ArrowLeft size={16} />
            Back
          </Link>

          <span
            style={{
              minHeight: 34,
              padding: "0 12px",
              borderRadius: 999,
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              width: "fit-content",
              ...typography.caption,
              fontWeight: fontWeights.bold,
              lineHeight: 1,
            }}
          >
            <Sparkles size={14} />
            Monolithic setup
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gap: 6,
          }}
        >
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-accent)",
              textTransform: "uppercase",
              letterSpacing: "0.12em",
            }}
          >
            New project
          </span>
          <h1
            style={{
              ...typography.bodyStrong,
              margin: 0,
              color: "var(--dashboard-text)",
              fontSize: "clamp(22px, 3vw, 30px)",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            Import repository
          </h1>
          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
              maxWidth: 520,
            }}
          >
            Pick one repo to start this monolithic project.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gap: 12,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              gap: 14,
            }}
          >
            <label
              style={{
                position: "relative",
                display: "grid",
              }}
            >
              <select
                value={provider}
                onChange={(event) => handleProviderChange(event.target.value as ProviderKey)}
                style={{
                  ...compactFieldStyle,
                  padding: "0 34px 0 44px",
                  appearance: "none",
                }}
              >
                <option value="github">GitHub</option>
                <option value="gitlab">GitLab</option>
              </select>

              <span
                style={{
                  position: "absolute",
                  insetInlineStart: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                }}
              >
                <RepoProviderMark provider={provider} compact />
              </span>

              <span
                style={{
                  position: "absolute",
                  insetInlineEnd: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--dashboard-muted)",
                  pointerEvents: "none",
                }}
              >
                <ChevronDown size={16} />
              </span>
            </label>

            <label
              style={{
                position: "relative",
                display: "grid",
              }}
            >
              <input
                type="search"
                value={searchValue}
                onChange={(event) => {
                  setPendingAction("search");
                  setSearchValue(event.target.value);
                  startTransition(() => {
                    setVisibleLimit(initialRepositoryLimit);
                  });
                }}
                placeholder="Search repositories"
                style={{
                  ...compactFieldStyle,
                  padding: "0 12px 0 36px",
                }}
              />

              <span
                style={{
                  position: "absolute",
                  insetInlineStart: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--dashboard-muted)",
                  pointerEvents: "none",
                }}
              >
                <Search size={16} />
              </span>
            </label>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "grid", gap: 4 }}>
              <strong
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
              >
                {getRepositoryProviderLabel(provider)} repositories
              </strong>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                {isInitialLoading
                  ? "Checking your active Git connection."
                  : isLoadingMoreRepositories
                    ? `Loading 10 more ${getRepositoryProviderLabel(provider)} repositories...`
                    : isSearchingAllRepositories
                      ? `Searching across all ${getRepositoryProviderLabel(provider)} repositories...`
                  : isRefreshingProvider && activeRepositories.length > 0
                    ? "Showing cached results while refreshing the current provider."
                    : activeState.status === "ready"
                      ? repositoryCountLabel || "Repository list ready."
                      : activeState.status === "auto-connect"
                        ? `Connecting ${getRepositoryProviderLabel(provider)} automatically.`
                        : activeState.message || `Pick a ${getRepositoryProviderLabel(provider)} repository to continue.`}
              </span>
            </div>

            {selectedRepository ? (
              <span
                style={{
                  minHeight: 34,
                  padding: "0 12px",
                  borderRadius: 999,
                  border: "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  ...typography.caption,
                  fontWeight: fontWeights.bold,
                  lineHeight: 1,
                }}
              >
                <Check size={12} />
                {buildSelectionLabel(selectedRepository)} selected
              </span>
            ) : null}
          </div>

          <div
            style={{
              display: "grid",
              gap: 12,
            }}
          >
            {isInitialLoading ? (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "26px 18px",
                  justifyItems: "center",
                  textAlign: "center",
                }}
              >
                <span
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 16,
                    border: "1px solid var(--dashboard-border)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <LoaderCircle size={20} className="animate-spin" />
                </span>
                <div style={{ display: "grid", gap: 6 }}>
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
                    We’re checking which Git provider should feed this monolithic project.
                  </span>
                </div>
              </div>
            ) : null}

            {!isInitialLoading && activeState.status === "ready" && activeRepositories.length > 0 ? (
              <>
                <div
                  style={{
                    display: "grid",
                    gap: 8,
                  }}
                >
                  {activeRepositories.map((repository) => {
                    const repositoryLabel = buildSelectionLabel(repository);
                    const repositoryUrl =
                      repository.htmlUrl
                      || buildRepositoryUrl(repository.provider, repositoryLabel);
                    const isSelected =
                      selectedRepository?.provider === repository.provider
                      && selectedRepository?.id === repository.id
                      && selectedRepository?.name === repository.name;

                    return (
                      <div
                        key={`${repository.provider}:${repository.id ?? repositoryLabel}`}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          gap: 12,
                          alignItems: "center",
                          padding: "10px 0",
                          borderRadius: 0,
                          border: "none",
                          borderBottom: `1px solid ${
                            isSelected
                              ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                              : "var(--dashboard-border)"
                          }`,
                          background: isSelected
                            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 62%, transparent) 0%, transparent 100%)"
                            : "transparent",
                        }}
                      >
                        <div
                          style={{
                            display: "grid",
                            gap: 6,
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              minWidth: 0,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: 999,
                                background:
                                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                                flexShrink: 0,
                              }}
                            />

                            <strong
                              style={{
                                ...typography.bodyStrong,
                                color: "var(--dashboard-text)",
                                fontSize: 15,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                minWidth: 0,
                              }}
                              title={repositoryLabel}
                            >
                              {repositoryLabel}
                            </strong>

                            <a
                              href={repositoryUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                textDecoration: "none",
                                color: "var(--dashboard-muted)",
                                ...typography.caption,
                              }}
                            >
                              Open
                              <ArrowUpRight size={12} />
                            </a>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 7,
                                minHeight: 24,
                                padding: "0 8px",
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
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectRepository(repository)}
                          style={{
                            minHeight: 30,
                            padding: "0 12px",
                            border: "none",
                            borderRadius: 12,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 8,
                            color: "#fff7ed",
                            backgroundImage: isSelected
                              ? "linear-gradient(135deg, color-mix(in srgb, var(--secondary) 90%, white 10%), var(--secondary))"
                              : "linear-gradient(135deg, var(--primary), var(--secondary))",
                            boxShadow: "0 10px 20px rgb(255 106 24 / 0.16)",
                            cursor: "pointer",
                            ...typography.button,
                            fontSize: 12,
                          }}
                        >
                          {isSelected ? "Imported" : "Import"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    padding: "10px 0 2px",
                    borderTop: "1px solid var(--dashboard-border)",
                  }}
                >
                  <div style={{ display: "grid", gap: 4 }}>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-text)",
                        fontWeight: fontWeights.semibold,
                      }}
                    >
                      {loadMoreSummary}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {isLoadingMoreRepositories
                        ? "Pulling the next batch now. The list will expand as soon as it finishes."
                        : deferredSearchValue.length > 0
                          ? "These results are searched across the full provider repository list."
                          : activeState.hasMore
                            ? "Load the next batch only when you need it, so this screen stays fast."
                            : "You’ve reached the end of the repository list for this provider."}
                    </span>
                  </div>

                  {activeState.hasMore ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPendingAction("more");
                        startTransition(() => {
                          setVisibleLimit((current) => current + repositoryLimitStep);
                        });
                      }}
                      disabled={isLoadingMoreRepositories}
                      style={{
                        minHeight: 40,
                        padding: "0 16px",
                        borderRadius: 14,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        cursor: isLoadingMoreRepositories ? "wait" : "pointer",
                        opacity: isLoadingMoreRepositories ? 0.84 : 1,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        ...typography.button,
                      }}
                    >
                      {isLoadingMoreRepositories ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : null}
                      {isLoadingMoreRepositories ? "Loading more..." : "Load 10 more"}
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}

            {!isInitialLoading && activeState.status === "ready" && activeRepositories.length === 0 ? (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "24px 18px",
                  justifyItems: "center",
                  textAlign: "center",
                }}
              >
                <span
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    border: "1px solid var(--dashboard-border)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--dashboard-accent)",
                    background: "var(--dashboard-panel)",
                  }}
                >
                  <FolderGit2 size={20} />
                </span>
                <div style={{ display: "grid", gap: 6 }}>
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      fontSize: 15,
                    }}
                  >
                    No repositories found
                  </strong>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {deferredSearchValue.length > 0
                      ? "Try a different search term or clear the filter to see more repositories."
                      : "This provider is connected, but there are no repositories available right now."}
                  </span>
                </div>
              </div>
            ) : null}

            {!isInitialLoading
            && (
              activeState.status === "connect-required"
              || activeState.status === "connecting"
              || activeState.status === "auto-connect"
            ) ? (
              <div
                style={{
                  display: "grid",
                  gap: 14,
                  padding: "20px 18px",
                  borderRadius: 18,
                  border: "1px solid var(--dashboard-border)",
                  background: "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                }}
              >
                <div style={{ display: "grid", gap: 8 }}>
                  <span
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 14,
                      border: "1px solid var(--dashboard-border)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--dashboard-accent)",
                      background: "var(--dashboard-panel)",
                    }}
                  >
                    <Link2 size={18} />
                  </span>
                  <div style={{ display: "grid", gap: 5 }}>
                    <strong
                      style={{
                        ...typography.bodyStrong,
                        color: "var(--dashboard-text)",
                        fontSize: 16,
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
                      {activeState.status === "auto-connect"
                        ? `Connecting ${getRepositoryProviderLabel(provider)} automatically for this login.`
                        : activeState.message
                          || `Connect ${getRepositoryProviderLabel(provider)} first, then we’ll load repositories here automatically.`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handleConnectProvider();
                  }}
                  disabled={isProviderConnecting}
                  style={{
                    minHeight: 42,
                    padding: "0 16px",
                    border: "none",
                    borderRadius: 14,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    color: "#ffffff",
                    backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
                    boxShadow: "0 10px 22px rgb(255 106 24 / 0.16)",
                    cursor: isProviderConnecting ? "wait" : "pointer",
                    ...typography.button,
                  }}
                >
                  {isProviderConnecting ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : null}
                  {activeState.status === "auto-connect"
                    ? "Connecting..."
                    : activeState.status === "connecting"
                      ? "Redirecting..."
                      : `Connect ${getRepositoryProviderLabel(provider)}`}
                </button>
              </div>
            ) : null}

            {!isInitialLoading && activeState.status === "error" ? (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "20px 18px",
                  borderRadius: 18,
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
                  <ShieldAlert size={18} />
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      fontSize: 15,
                    }}
                  >
                    {getRepositoryProviderLabel(provider)} needs attention
                  </strong>
                </div>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {activeState.message
                    || `We couldn’t load ${getRepositoryProviderLabel(provider)} repositories right now.`}
                </span>
              </div>
            ) : null}
          </div>

        </div>
      </article>
    </section>
  );
}
