import { combineReducers } from "@reduxjs/toolkit";
import { authUiReducer } from "@/store/slices/auth-ui-slice";
import { databaseDeploymentsReducer } from "@/store/slices/database-deployments-slice";
import { clusterDeploymentsReducer } from "@/store/slices/cluster-deployments-slice";
import { profileReducer } from "@/store/slices/profile-slice";
import { projectCanvasReducer } from "@/store/slices/project-canvas-slice";
import { projectSetupReducer } from "@/store/slices/project-setup-slice";
import { repoImportReducer } from "@/store/slices/repo-import-slice";
import { uiReducer } from "@/store/slices/ui-slice";

export const rootReducer = combineReducers({
  authUi: authUiReducer,
  databaseDeployments: databaseDeploymentsReducer,
  clusterDeployments: clusterDeploymentsReducer,
  profile: profileReducer,
  projectCanvas: projectCanvasReducer,
  projectSetup: projectSetupReducer,
  repoImport: repoImportReducer,
  ui: uiReducer,
});
