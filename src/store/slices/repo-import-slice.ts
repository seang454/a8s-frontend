import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RepoProvider } from "@/data/deployments/deployment-types";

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
  updatedAt?: string | null;
  createdAt?: string | null;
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
  requestQuery: string;
  requestLimit: number | null;
  resolvedAt: number | null;
  accessLevel: "public" | "private";
  privateAccessAvailable: boolean;
};

type PendingRepositoryAction = "initial" | "search" | "more" | "provider" | null;

type RepoImportRequestCacheEntry = {
  provider: ProviderKey;
  limit: number | null;
  query: string;
  cachedAt: number;
  state: ProviderImportState;
};

type RepoImportState = {
  provider: ProviderKey;
  providerStates: Record<ProviderKey, ProviderImportState>;
  requestCache: Record<string, RepoImportRequestCacheEntry>;
  hasResolvedInitialProvider: boolean;
  isRefreshingProvider: boolean;
  pendingAction: PendingRepositoryAction;
  searchValue: string;
  visibleLimit: number;
  selectedRepository: RepositoryListItem | null;
  whitelistedPrivateRepoIds: Record<ProviderKey, string[]>;
};

type RepoImportHydrationPayload = Pick<
  RepoImportState,
  "provider" | "providerStates" | "hasResolvedInitialProvider"
>;

function normalizeRepoImportQuery(query: string) {
  return query.trim().toLowerCase();
}

function buildRepoImportRequestCacheKey(
  provider: ProviderKey,
  limit: number | null,
  query: string,
) {
  return `${provider}:${limit === null ? "all" : limit}:${normalizeRepoImportQuery(query)}`;
}

export function createLoadingProviderState(): ProviderImportState {
  return {
    status: "loading",
    repositories: [],
    message: null,
    redirectUrl: null,
    totalCount: 0,
    hasMore: false,
    requestQuery: "",
    requestLimit: null,
    resolvedAt: null,
    accessLevel: "public",
    privateAccessAvailable: false,
  };
}

export function createLoadingProviderStates(): Record<ProviderKey, ProviderImportState> {
  return {
    github: createLoadingProviderState(),
    gitlab: createLoadingProviderState(),
  };
}

export function cloneProviderState(state: ProviderImportState): ProviderImportState {
  return {
    ...state,
    repositories: state.repositories.map((repository) => ({ ...repository })),
    redirectUrl: state.redirectUrl ?? null,
    requestQuery: state.requestQuery,
    requestLimit: state.requestLimit ?? null,
    resolvedAt: state.resolvedAt ?? null,
  };
}

export function cloneProviderStates(states: Record<ProviderKey, ProviderImportState>) {
  return {
    github: cloneProviderState(states.github),
    gitlab: cloneProviderState(states.gitlab),
  } satisfies Record<ProviderKey, ProviderImportState>;
}

const initialState: RepoImportState = {
  provider: "github",
  providerStates: createLoadingProviderStates(),
  requestCache: {},
  hasResolvedInitialProvider: false,
  isRefreshingProvider: false,
  pendingAction: null,
  searchValue: "",
  visibleLimit: 5,
  selectedRepository: null,
  whitelistedPrivateRepoIds: {
    github: [],
    gitlab: [],
  },
};

const repoImportSlice = createSlice({
  name: "repoImport",
  initialState,
  reducers: {
    hydrateRepoImportState(state, action: PayloadAction<RepoImportHydrationPayload>) {
      state.provider = action.payload.provider;
      state.providerStates = cloneProviderStates(action.payload.providerStates);
      state.hasResolvedInitialProvider = action.payload.hasResolvedInitialProvider;
    },
    setRepoImportProvider(state, action: PayloadAction<ProviderKey>) {
      state.provider = action.payload;
    },
    setRepoImportProviderStates(
      state,
      action: PayloadAction<Record<ProviderKey, ProviderImportState>>,
    ) {
      state.providerStates = cloneProviderStates(action.payload);
    },
    cacheRepoImportProviderState(
      state,
      action: PayloadAction<{
        provider: ProviderKey;
        limit: number | null;
        query: string;
        nextState: ProviderImportState;
        cachedAt?: number;
      }>,
    ) {
      const normalizedQuery = normalizeRepoImportQuery(action.payload.query);
      const cacheKey = buildRepoImportRequestCacheKey(
        action.payload.provider,
        action.payload.limit,
        normalizedQuery,
      );

      state.requestCache[cacheKey] = {
        provider: action.payload.provider,
        limit: action.payload.limit,
        query: normalizedQuery,
        cachedAt: action.payload.cachedAt ?? Date.now(),
        state: cloneProviderState(action.payload.nextState),
      };
    },
    clearRepoImportProviderCache(
      state,
      action: PayloadAction<ProviderKey | undefined>,
    ) {
      if (!action.payload) {
        state.requestCache = {};
        return;
      }

      state.requestCache = Object.fromEntries(
        Object.entries(state.requestCache).filter(([, entry]) => entry.provider !== action.payload),
      );
    },
    pruneRepoImportRequestCache(
      state,
      action: PayloadAction<{
        maxAgeMs: number;
        now?: number;
      }>,
    ) {
      const now = action.payload.now ?? Date.now();

      state.requestCache = Object.fromEntries(
        Object.entries(state.requestCache).filter(
          ([, entry]) => now - entry.cachedAt <= action.payload.maxAgeMs,
        ),
      );
    },
    updateRepoImportProviderState(
      state,
      action: PayloadAction<{
        provider: ProviderKey;
        nextState: ProviderImportState;
      }>,
    ) {
      state.providerStates[action.payload.provider] = cloneProviderState(
        action.payload.nextState,
      );
    },
    setRepoImportHasResolvedInitialProvider(state, action: PayloadAction<boolean>) {
      state.hasResolvedInitialProvider = action.payload;
    },
    setRepoImportIsRefreshingProvider(state, action: PayloadAction<boolean>) {
      state.isRefreshingProvider = action.payload;
    },
    setRepoImportPendingAction(
      state,
      action: PayloadAction<PendingRepositoryAction>,
    ) {
      state.pendingAction = action.payload;
    },
    setRepoImportSearchValue(state, action: PayloadAction<string>) {
      state.searchValue = action.payload;
    },
    setRepoImportVisibleLimit(state, action: PayloadAction<number>) {
      state.visibleLimit = action.payload;
    },
    incrementRepoImportVisibleLimit(state, action: PayloadAction<number>) {
      state.visibleLimit += action.payload;
    },
    setRepoImportSelectedRepository(
      state,
      action: PayloadAction<RepositoryListItem | null>,
    ) {
      state.selectedRepository = action.payload
        ? { ...action.payload }
        : null;
    },
    whitelistPrivateRepositories(
      state,
      action: PayloadAction<{ provider: ProviderKey; repoIds: string[] }>,
    ) {
      const { provider, repoIds } = action.payload;
      const currentWhitelisted = state.whitelistedPrivateRepoIds[provider] || [];
      const nextWhitelisted = Array.from(new Set([...currentWhitelisted, ...repoIds]));
      state.whitelistedPrivateRepoIds[provider] = nextWhitelisted;
    },
    removeWhitelistedPrivateRepository(
      state,
      action: PayloadAction<{ provider: ProviderKey; repoId: string }>,
    ) {
      const { provider, repoId } = action.payload;
      const currentWhitelisted = state.whitelistedPrivateRepoIds[provider] || [];
      state.whitelistedPrivateRepoIds[provider] = currentWhitelisted.filter(
        (id) => id !== repoId,
      );
    },
    clearWhitelistedPrivateRepositories(
      state,
      action: PayloadAction<ProviderKey | undefined>,
    ) {
      if (!action.payload) {
        state.whitelistedPrivateRepoIds = {
          github: [],
          gitlab: [],
        };
        return;
      }
      state.whitelistedPrivateRepoIds[action.payload] = [];
    },
    resetRepoImportState() {
      return initialState;
    },
  },
});

export const {
  cacheRepoImportProviderState,
  clearRepoImportProviderCache,
  hydrateRepoImportState,
  incrementRepoImportVisibleLimit,
  pruneRepoImportRequestCache,
  resetRepoImportState,
  setRepoImportHasResolvedInitialProvider,
  setRepoImportIsRefreshingProvider,
  setRepoImportPendingAction,
  setRepoImportProvider,
  setRepoImportProviderStates,
  setRepoImportSearchValue,
  setRepoImportSelectedRepository,
  setRepoImportVisibleLimit,
  updateRepoImportProviderState,
  whitelistPrivateRepositories,
  removeWhitelistedPrivateRepository,
  clearWhitelistedPrivateRepositories,
} = repoImportSlice.actions;

export const repoImportReducer = repoImportSlice.reducer;

export {
  buildRepoImportRequestCacheKey,
  normalizeRepoImportQuery,
};

export type {
  PendingRepositoryAction,
  ProviderImportState,
  ProviderKey,
  RepoImportRequestCacheEntry,
  RepoImportHydrationPayload,
  RepoImportState,
  RepositoryListItem,
};
