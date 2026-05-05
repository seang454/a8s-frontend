import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { fetchDatabaseDeploymentBackupSettings } from "@/lib/database-deployment-client";
import type { AppDispatch } from "@/store";
import type { 
  DatabaseDeploymentBackupSettingsRecord,
  DatabaseDeploymentBackupRunRecord
} from "@/types/database-deployment";

type DatabaseBackupsState = {
  settingsByDeploymentId: Record<string, DatabaseDeploymentBackupSettingsRecord | undefined>;
  loadingById: Record<string, boolean>;
  errorById: Record<string, string | null | undefined>;
};

const initialState: DatabaseBackupsState = {
  settingsByDeploymentId: {},
  loadingById: {},
  errorById: {},
};

const databaseBackupsSlice = createSlice({
  name: "databaseBackups",
  initialState,
  reducers: {
    backupSettingsLoadStarted(state, action: PayloadAction<string>) {
      state.loadingById[action.payload] = true;
      state.errorById[action.payload] = null;
    },
    backupSettingsLoadSucceeded(
      state,
      action: PayloadAction<{
        deploymentId: string;
        settings: DatabaseDeploymentBackupSettingsRecord;
      }>,
    ) {
      state.loadingById[action.payload.deploymentId] = false;
      state.errorById[action.payload.deploymentId] = null;
      state.settingsByDeploymentId[action.payload.deploymentId] = action.payload.settings;
    },
    backupSettingsLoadFailed(
      state,
      action: PayloadAction<{
        deploymentId: string;
        message: string | null;
      }>,
    ) {
      state.loadingById[action.payload.deploymentId] = false;
      state.errorById[action.payload.deploymentId] = action.payload.message;
    },
    clearBackupSettings(state, action: PayloadAction<string>) {
      delete state.settingsByDeploymentId[action.payload];
      delete state.loadingById[action.payload];
      delete state.errorById[action.payload];
    },
    backupStarted(
      state,
      action: PayloadAction<{
        deploymentId: string;
        run: DatabaseDeploymentBackupRunRecord;
      }>,
    ) {
      const settings = state.settingsByDeploymentId[action.payload.deploymentId];
      if (settings) {
        // Prepend the new run to the history list
        settings.recentBackups = [
          action.payload.run,
          ...settings.recentBackups.filter(r => r.id !== action.payload.run.id)
        ];
        settings.lastBackupAt = action.payload.run.startedAt;
        settings.lastBackupStatus = action.payload.run.status;
      }
    },
  },
});

export const {
  backupSettingsLoadFailed,
  backupSettingsLoadStarted,
  backupSettingsLoadSucceeded,
  clearBackupSettings,
  backupStarted,
} = databaseBackupsSlice.actions;

export const databaseBackupsReducer = databaseBackupsSlice.reducer;

export function loadDatabaseBackupSettings(
  deploymentId: string,
  options?: { force?: boolean; silent?: boolean },
) {
  return async (
    dispatch: AppDispatch,
    getState: () => { databaseBackups: DatabaseBackupsState },
  ) => {
    const currentState = getState().databaseBackups;
    const existingSettings = currentState.settingsByDeploymentId[deploymentId];

    if (
      !options?.force &&
      existingSettings &&
      !currentState.errorById[deploymentId] &&
      !currentState.loadingById[deploymentId]
    ) {
      return {
        ok: true,
        data: existingSettings,
        message: null,
      };
    }

    if (!options?.silent) {
      dispatch(backupSettingsLoadStarted(deploymentId));
    }

    const result = await fetchDatabaseDeploymentBackupSettings(deploymentId);

    if (!result.ok || !result.data) {
      if (!options?.silent) {
        dispatch(
          backupSettingsLoadFailed({
            deploymentId,
            message: result.message,
          }),
        );
      }
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(
      backupSettingsLoadSucceeded({
        deploymentId,
        settings: result.data,
      }),
    );

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}
