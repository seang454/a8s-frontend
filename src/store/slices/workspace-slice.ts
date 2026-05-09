import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type ProvisioningStatus = "PROVISIONING" | "READY" | "FAILED";

interface WorkspaceState {
  workspaceId: string | null;
  provisioningStatus: ProvisioningStatus | null;
  namespace: string | null;
  error: string | null;
}

const initialState: WorkspaceState = {
  workspaceId: null,
  provisioningStatus: null,
  namespace: null,
  error: null,
};

const workspaceSlice = createSlice({
  name: "workspace",
  initialState,
  reducers: {
    setWorkspaceState(
      state,
      action: PayloadAction<{
        workspaceId: string | null;
        provisioningStatus: ProvisioningStatus | null;
        namespace?: string | null;
        error?: string | null;
      }>
    ) {
      state.workspaceId = action.payload.workspaceId;
      state.provisioningStatus = action.payload.provisioningStatus;
      if (action.payload.namespace !== undefined) {
        state.namespace = action.payload.namespace;
      }
      if (action.payload.error !== undefined) {
        state.error = action.payload.error;
      }
    },
    resetWorkspaceState(state) {
      Object.assign(state, initialState);
    },
  },
});

export const { setWorkspaceState, resetWorkspaceState } = workspaceSlice.actions;
export default workspaceSlice.reducer;
