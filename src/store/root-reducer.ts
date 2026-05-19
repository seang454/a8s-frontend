import { combineReducers } from "@reduxjs/toolkit";
import { authUiReducer } from "@/store/slices/auth-ui-slice";
import { databaseDeploymentsReducer } from "@/store/slices/database-deployments-slice";
import { clusterDeploymentsReducer } from "@/store/slices/cluster-deployments-slice";
import { profileReducer } from "@/store/slices/profile-slice";
import { projectCanvasReducer } from "@/store/slices/project-canvas-slice";
import { projectSetupReducer } from "@/store/slices/project-setup-slice";
import { repoImportReducer } from "@/store/slices/repo-import-slice";
import { uiReducer } from "@/store/slices/ui-slice";
import { liveProjectsReducer } from "@/store/slices/live-projects-slice";
import { notificationsReducer } from "@/store/slices/notifications-slice";
import { projectStatusReducer } from "@/store/slices/project-status-slice";
import { operationsReducer } from "@/store/slices/operations-slice";
import { logsReducer } from "@/store/slices/logs-slice";
import { settingsReducer } from "@/store/slices/settings-slice";
import { databaseBackupsReducer } from "@/store/slices/database-backups-slice";
import alertsReducer from "@/store/slices/alerts-slice";
import workspaceReducer from "@/store/slices/workspace-slice";
import { benchmarkReducer } from "@/store/slices/benchmark-slice";

export const rootReducer = combineReducers({
  authUi: authUiReducer,
  databaseDeployments: databaseDeploymentsReducer,
  clusterDeployments: clusterDeploymentsReducer,
  profile: profileReducer,
  projectCanvas: projectCanvasReducer,
  projectSetup: projectSetupReducer,
  repoImport: repoImportReducer,
  ui: uiReducer,
  liveProjects: liveProjectsReducer,
  notifications: notificationsReducer,
  projectStatus: projectStatusReducer,
  operations: operationsReducer,
  logs: logsReducer,
  settings: settingsReducer,
  databaseBackups: databaseBackupsReducer,
  alerts: alertsReducer,
  workspace: workspaceReducer,
  benchmark: benchmarkReducer,
});



