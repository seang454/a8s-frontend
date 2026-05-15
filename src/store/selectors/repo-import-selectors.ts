import type { RootState } from "@/store";

export const selectRepoImportState = (state: RootState) => state.repoImport;
export const selectRepoImportProvider = (state: RootState) =>
  state.repoImport.provider;
export const selectRepoImportProviderStates = (state: RootState) =>
  state.repoImport.providerStates;
export const selectRepoImportRequestCache = (state: RootState) =>
  state.repoImport.requestCache;
export const selectRepoImportHasResolvedInitialProvider = (state: RootState) =>
  state.repoImport.hasResolvedInitialProvider;
export const selectRepoImportIsRefreshingProvider = (state: RootState) =>
  state.repoImport.isRefreshingProvider;
export const selectRepoImportPendingAction = (state: RootState) =>
  state.repoImport.pendingAction;
export const selectRepoImportSearchValue = (state: RootState) =>
  state.repoImport.searchValue;
export const selectRepoImportVisibleLimit = (state: RootState) =>
  state.repoImport.visibleLimit;
export const selectRepoImportSelectedRepository = (state: RootState) =>
  state.repoImport.selectedRepository;
export const selectRepoImportWhitelistedPrivateRepoIds = (state: RootState) =>
  state.repoImport.whitelistedPrivateRepoIds;
