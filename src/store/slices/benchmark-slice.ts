import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type { BenchmarkRunResponse } from "@/components/projects/LiveProjectDetail/MonolithBenchmarkView";

type BenchmarkState = {
  runs: BenchmarkRunResponse[];
  selectedRun: BenchmarkRunResponse | null;
  loadingRuns: boolean;
  running: boolean;
  activeRunId: string | null;
  error: string | null;
};

const initialState: BenchmarkState = {
  runs: [],
  selectedRun: null,
  loadingRuns: false,
  running: false,
  activeRunId: null,
  error: null,
};

export const fetchBenchmarkRuns = createAsyncThunk<BenchmarkRunResponse[], string>(
  "benchmark/fetchRuns",
  async (projectId, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/v1/projects/live/${projectId}/benchmark/runs`);
      if (!res.ok) throw new Error("Failed to fetch benchmark runs");
      return (await res.json()) as BenchmarkRunResponse[];
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to fetch runs";
      return rejectWithValue(message);
    }
  }
);

export const pollActiveBenchmarkRun = createAsyncThunk<BenchmarkRunResponse, { projectId: string; runId: string }>(
  "benchmark/pollActiveRun",
  async ({ projectId, runId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/v1/projects/live/${projectId}/benchmark/runs/${runId}`);
      if (!res.ok) throw new Error("Failed to poll benchmark run");
      return (await res.json()) as BenchmarkRunResponse;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to poll run";
      return rejectWithValue(message);
    }
  }
);

export const startBenchmarkRun = createAsyncThunk<
  BenchmarkRunResponse, 
  { projectId: string; concurrency: number; totalRequests: number; targetPath: string; headers: Record<string, string> }
>(
  "benchmark/startRun",
  async ({ projectId, concurrency, totalRequests, targetPath, headers }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/v1/projects/live/${projectId}/benchmark/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concurrency, totalRequests, targetPath, method: "GET", headers })
      });
      if (!res.ok) {
        const errObj = await res.json().catch(() => null);
        throw new Error(errObj?.message || "Failed to start benchmark test");
      }
      return (await res.json()) as BenchmarkRunResponse;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to start benchmark test";
      return rejectWithValue(message);
    }
  }
);

const benchmarkSlice = createSlice({
  name: "benchmark",
  initialState,
  reducers: {
    setSelectedRun(state, action: PayloadAction<BenchmarkRunResponse | null>) {
      state.selectedRun = action.payload;
    },
    clearBenchmarkError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchBenchmarkRuns
      .addCase(fetchBenchmarkRuns.pending, (state) => {
        state.loadingRuns = true;
        state.error = null;
      })
      .addCase(fetchBenchmarkRuns.fulfilled, (state, action) => {
        state.loadingRuns = false;
        state.runs = action.payload;
        if (action.payload.length > 0 && !state.selectedRun) {
          state.selectedRun = action.payload[0];
        }
      })
      .addCase(fetchBenchmarkRuns.rejected, (state, action) => {
        state.loadingRuns = false;
        state.error = (action.payload as string) || "Failed to fetch benchmark runs";
      })

      // pollActiveBenchmarkRun
      .addCase(pollActiveBenchmarkRun.fulfilled, (state, action) => {
        const data = action.payload;
        state.selectedRun = data;
        state.runs = state.runs.map((r) => (r.id === data.id ? data : r));
        if (data.status === "COMPLETED" || data.status === "FAILED") {
          state.activeRunId = null;
          state.running = false;
        }
      })

      // startBenchmarkRun
      .addCase(startBenchmarkRun.pending, (state) => {
        state.running = true;
        state.error = null;
      })
      .addCase(startBenchmarkRun.fulfilled, (state, action) => {
        const data = action.payload;
        state.selectedRun = data;
        state.activeRunId = data.id;
        state.runs = [data, ...state.runs];
      })
      .addCase(startBenchmarkRun.rejected, (state, action) => {
        state.running = false;
        state.error = (action.payload as string) || "Failed to start benchmark test";
      });
  }
});

export const { setSelectedRun, clearBenchmarkError } = benchmarkSlice.actions;
export const benchmarkReducer = benchmarkSlice.reducer;
