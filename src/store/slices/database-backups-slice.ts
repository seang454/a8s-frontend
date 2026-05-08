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
    
    backupRunStatusUpdated(
      state,
      action: PayloadAction<{
        deploymentId: string;
        runId: string;
        status: string;
        message?: string | null;
        finishedAt?: string | null;
      }>,
    ) {
      const settings = state.settingsByDeploymentId[action.payload.deploymentId];
      if (settings) {
        let run = settings.recentBackups.find(r => r.id === action.payload.runId);
        
        if (!run) {
          // If the run is not found in the current list, it's likely a new scheduled run
          // started while the user was on the page. We should add it to the top.
          run = {
            id: action.payload.runId,
            status: action.payload.status,
            message: action.payload.message || null,
            startedAt: new Date().toISOString(),
            completedAt: action.payload.finishedAt || null,
            triggerType: "SCHEDULED", // Default for auto-discovered runs
            backupType: "FULL",
            filePath: null,
            fileSizeBytes: null,
            restoreStatus: null,
            restoreStartedAt: null,
            restoreCompletedAt: null,
            restoreMessage: null,
          };
          settings.recentBackups = [run, ...settings.recentBackups];
        } else {
          run.status = action.payload.status;
          if (action.payload.message !== undefined) run.message = action.payload.message;
          if (action.payload.finishedAt !== undefined) run.completedAt = action.payload.finishedAt;
        }
        
        // Update last backup summary if this is the most recent one (or just became the most recent)
        if (settings.recentBackups[0]?.id === action.payload.runId) {
          settings.lastBackupStatus = action.payload.status;
          if (action.payload.finishedAt) settings.lastBackupAt = action.payload.finishedAt;
          else if (!settings.lastBackupAt) settings.lastBackupAt = run.startedAt;
        }
      }
    },
    backupRunDeleted(
      state,
      action: PayloadAction<{
        deploymentId: string;
        runId: string;
      }>,
    ) {
      const settings = state.settingsByDeploymentId[action.payload.deploymentId];
      if (settings) {
        settings.recentBackups = settings.recentBackups.filter(r => r.id !== action.payload.runId);
        
        // Update summary if we deleted the latest one
        if (settings.recentBackups.length > 0) {
          const latest = settings.recentBackups[0];
          settings.lastBackupAt = latest.startedAt;
          settings.lastBackupStatus = latest.status;
        } else {
          settings.lastBackupAt = null;
          settings.lastBackupStatus = null;
        }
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
  backupRunStatusUpdated,
  backupRunDeleted,
} = databaseBackupsSlice.actions;

export const databaseBackupsReducer = databaseBackupsSlice.reducer;

export function loadDatabaseBackupSettings(
  deploymentId: string,
  options?: { force?: boolean; silent?: boolean; targetType?: "SINGLE" | "CLUSTER" },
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

    const result = await fetchDatabaseDeploymentBackupSettings(deploymentId, options?.targetType || "SINGLE");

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
