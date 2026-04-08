import { combineReducers } from "@reduxjs/toolkit";
import { authUiReducer } from "@/store/slices/auth-ui-slice";
import { projectSetupReducer } from "@/store/slices/project-setup-slice";
import { repoImportReducer } from "@/store/slices/repo-import-slice";
import { uiReducer } from "@/store/slices/ui-slice";

export const rootReducer = combineReducers({
  authUi: authUiReducer,
  projectSetup: projectSetupReducer,
  repoImport: repoImportReducer,
  ui: uiReducer,
});
