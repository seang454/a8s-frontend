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

type RepoImportState = {
  provider: ProviderKey;
  providerStates: Record<ProviderKey, ProviderImportState>;
  hasResolvedInitialProvider: boolean;
  isRefreshingProvider: boolean;
  pendingAction: PendingRepositoryAction;
  searchValue: string;
  visibleLimit: number;
  selectedRepository: RepositoryListItem | null;
};

type RepoImportHydrationPayload = Pick<
  RepoImportState,
  "provider" | "providerStates" | "hasResolvedInitialProvider"
>;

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

const initialState: RepoImportState = {
  provider: "github",
  providerStates: createLoadingProviderStates(),
  hasResolvedInitialProvider: false,
  isRefreshingProvider: false,
  pendingAction: null,
  searchValue: "",
  visibleLimit: 5,
  selectedRepository: null,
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
    resetRepoImportState() {
      return initialState;
    },
  },
});

export const {
  hydrateRepoImportState,
  incrementRepoImportVisibleLimit,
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
} = repoImportSlice.actions;

export const repoImportReducer = repoImportSlice.reducer;

export {
  cloneProviderState,
  cloneProviderStates,
  createLoadingProviderState,
  createLoadingProviderStates,
};

export type {
  PendingRepositoryAction,
  ProviderImportState,
  ProviderKey,
  RepoImportHydrationPayload,
  RepoImportState,
  RepositoryListItem,
};
