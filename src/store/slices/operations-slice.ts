import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type OperationStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
export type OperationType = "RESTART" | "BACKUP" | "DEPLOY" | "ROLLBACK" | "DELETE";

export interface GlobalOperation {
  id: string; // deploymentId or specific operation ID
  type: OperationType;
  projectName: string;
  status: OperationStatus;
  message?: string;
  startTime: number;
  progress?: number;
}

interface OperationsState {
  activeOperations: Record<string, GlobalOperation>;
}

const initialState: OperationsState = {
  activeOperations: {},
};

const operationsSlice = createSlice({
  name: "operations",
  initialState,
  reducers: {
    trackOperation: (state, action: PayloadAction<GlobalOperation>) => {
      state.activeOperations[action.payload.id] = action.payload;
    },
    updateOperation: (
      state,
      action: PayloadAction<{ id: string; status: OperationStatus; message?: string; progress?: number }>
    ) => {
      const op = state.activeOperations[action.payload.id];
      if (op) {
        op.status = action.payload.status;
        if (action.payload.message !== undefined) op.message = action.payload.message;
        if (action.payload.progress !== undefined) op.progress = action.payload.progress;
      }
    },
    removeOperation: (state, action: PayloadAction<string>) => {
      delete state.activeOperations[action.payload];
    },
    clearCompletedOperations: (state) => {
      Object.keys(state.activeOperations).forEach((id) => {
        if (state.activeOperations[id].status === "COMPLETED" || state.activeOperations[id].status === "FAILED") {
          delete state.activeOperations[id];
        }
      });
    },
  },
});

export const { trackOperation, updateOperation, removeOperation, clearCompletedOperations } = operationsSlice.actions;
export const operationsReducer = operationsSlice.reducer;
