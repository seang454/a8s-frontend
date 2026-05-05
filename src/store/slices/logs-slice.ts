import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface LogLine {
  id: string;
  timestamp: string;
  content: string;
  level?: "INFO" | "WARN" | "ERROR" | "DEBUG";
  source?: string;
}

interface LogsState {
  // Keyed by deploymentId or projectId
  projectLogs: Record<string, {
    lines: LogLine[];
    isStreaming: boolean;
    lastUpdated: number;
  }>;
}

const initialState: LogsState = {
  projectLogs: {},
};

const logsSlice = createSlice({
  name: "logs",
  initialState,
  reducers: {
    appendLogs: (state, action: PayloadAction<{ id: string; lines: LogLine[] }>) => {
      const { id, lines } = action.payload;
      if (!state.projectLogs[id]) {
        state.projectLogs[id] = { lines: [], isStreaming: false, lastUpdated: Date.now() };
      }
      
      // Keep only last 1000 lines to prevent memory issues
      const currentLines = state.projectLogs[id].lines;
      const combined = [...currentLines, ...lines];
      state.projectLogs[id].lines = combined.slice(-1000);
      state.projectLogs[id].lastUpdated = Date.now();
    },
    clearLogs: (state, action: PayloadAction<string>) => {
      delete state.projectLogs[action.payload];
    },
    setStreaming: (state, action: PayloadAction<{ id: string; isStreaming: boolean }>) => {
      const { id, isStreaming } = action.payload;
      if (state.projectLogs[id]) {
        state.projectLogs[id].isStreaming = isStreaming;
      }
    }
  },
});

export const { appendLogs, clearLogs, setStreaming } = logsSlice.actions;
export const logsReducer = logsSlice.reducer;
