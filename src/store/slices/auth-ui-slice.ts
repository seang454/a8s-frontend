import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type AuthFlowStatus =
  | "idle"
  | "checking-session"
  | "signing-in"
  | "authenticated"
  | "signing-out"
  | "error";

type PostLoginSyncStatus =
  | "idle"
  | "running"
  | "ready"
  | "error";

type AuthUiState = {
  flowStatus: AuthFlowStatus;
  postLoginSyncStatus: PostLoginSyncStatus;
  errorBanner: string | null;
  redirectTo: string;
};

const initialState: AuthUiState = {
  flowStatus: "idle",
  postLoginSyncStatus: "idle",
  errorBanner: null,
  redirectTo: "/dashboard",
};

const authUiSlice = createSlice({
  name: "authUi",
  initialState,
  reducers: {
    setAuthUiFlowStatus(state, action: PayloadAction<AuthFlowStatus>) {
      state.flowStatus = action.payload;
    },
    setAuthUiPostLoginSyncStatus(
      state,
      action: PayloadAction<PostLoginSyncStatus>,
    ) {
      state.postLoginSyncStatus = action.payload;
    },
    setAuthUiErrorBanner(state, action: PayloadAction<string | null>) {
      state.errorBanner = action.payload;
    },
    setAuthUiRedirectTo(state, action: PayloadAction<string>) {
      state.redirectTo = action.payload;
    },
    resetAuthUiState() {
      return initialState;
    },
  },
});

export const {
  resetAuthUiState,
  setAuthUiErrorBanner,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
  setAuthUiRedirectTo,
} = authUiSlice.actions;

export const authUiReducer = authUiSlice.reducer;

export type {
  AuthFlowStatus,
  AuthUiState,
  PostLoginSyncStatus,
};
