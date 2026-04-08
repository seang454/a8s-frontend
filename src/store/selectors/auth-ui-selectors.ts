import type { RootState } from "@/store";

export const selectAuthUiFlowStatus = (state: RootState) =>
  state.authUi.flowStatus;

export const selectAuthUiPostLoginSyncStatus = (state: RootState) =>
  state.authUi.postLoginSyncStatus;

export const selectAuthUiErrorBanner = (state: RootState) =>
  state.authUi.errorBanner;

export const selectAuthUiRedirectTo = (state: RootState) =>
  state.authUi.redirectTo;

export const selectAuthUiIsBusy = (state: RootState) =>
  state.authUi.flowStatus === "checking-session"
  || state.authUi.flowStatus === "signing-in"
  || state.authUi.flowStatus === "signing-out"
  || state.authUi.postLoginSyncStatus === "running";
