import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import { alertsClient, type AlertChannel, type ProjectAlertConfig, type UserAlertConfig } from "@/lib/alerts-client";

interface AlertsState {
  channels: AlertChannel[];
  projectConfigs: ProjectAlertConfig[];
  userConfig: UserAlertConfig | null;
  loading: boolean;
  error: string | null;
}

const initialState: AlertsState = {
  channels: [],
  projectConfigs: [],
  userConfig: null,
  loading: false,
  error: null,
};

export const fetchAlertSettings = createAsyncThunk(
  "alerts/fetchSettings",
  async (_, { rejectWithValue }) => {
    try {
      const [channels, configs, userConfig] = await Promise.all([
        alertsClient.getChannels(),
        alertsClient.getAllProjectConfigs(),
        alertsClient.getUserConfig(),
      ]);
      return { channels, configs, userConfig };
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch alert settings");
    }
  }
);

export const updateProjectAlertConfig = createAsyncThunk(
  "alerts/updateProjectConfig",
  async (
    { id, updates }: { id: string; updates: Partial<ProjectAlertConfig> },
    { rejectWithValue }
  ) => {
    try {
      const updated = await alertsClient.updateProjectConfig(id, updates);
      return updated;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to update project config");
    }
  }
);

export const updateUserAlertConfig = createAsyncThunk(
  "alerts/updateUserConfig",
  async (updates: Partial<UserAlertConfig>, { rejectWithValue }) => {
    try {
      const updated = await alertsClient.updateUserConfig(updates);
      return updated;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to update user alert config");
    }
  }
);

const alertsSlice = createSlice({
  name: "alerts",
  initialState,
  reducers: {
    setProjectConfigs: (state, action: PayloadAction<ProjectAlertConfig[]>) => {
      state.projectConfigs = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAlertSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAlertSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.channels = action.payload.channels;
        state.projectConfigs = action.payload.configs;
        state.userConfig = action.payload.userConfig;
      })
      .addCase(fetchAlertSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(updateProjectAlertConfig.fulfilled, (state, action) => {
        const updated = action.payload;
        const index = state.projectConfigs.findIndex(
          (p) => p.projectId === updated.projectId || p.projectName === updated.projectName
        );
        if (index !== -1) {
          state.projectConfigs[index] = updated;
        } else {
          state.projectConfigs.push(updated);
        }
      })
      .addCase(updateUserAlertConfig.fulfilled, (state, action) => {
        state.userConfig = action.payload;
      });
  },
});

export const { setProjectConfigs } = alertsSlice.actions;
export default alertsSlice.reducer;
