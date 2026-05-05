import type { RootState } from "@/store";

export const selectProjectSetupState = (state: RootState) => state.projectSetup;
export const selectProjectSetupArchitecture = (state: RootState) =>
  state.projectSetup.architecture;
export const selectProjectSetupProjectName = (state: RootState) =>
  state.projectSetup.projectName;
export const selectProjectSetupRepository = (state: RootState) =>
  state.projectSetup.repository;
export const selectProjectSetupDeployTarget = (state: RootState) =>
  state.projectSetup.deployTarget;
export const selectProjectSetupEntrypoint = (state: RootState) =>
  state.projectSetup.entrypoint;
export const selectProjectSetupDraftState = (state: RootState) =>
  state.projectSetup.draftState;
export const selectProjectSetupMonolithBranch = (state: RootState) =>
  state.projectSetup.monolithBranch;
export const selectProjectSetupMonolithEnvFileContent = (state: RootState) =>
  state.projectSetup.monolithEnvFileContent;
export const selectProjectSetupMonolithEnvFileName = (state: RootState) =>
  state.projectSetup.monolithEnvFileName;
export const selectProjectSetupMonolithEnvVars = (state: RootState) =>
  state.projectSetup.monolithEnvVars;
export const selectProjectSetupMonolithDeployment = (state: RootState) =>
  state.projectSetup.monolithDeployment;
export const selectProjectSetupMonolithDeploymentPhase = (state: RootState) =>
  state.projectSetup.monolithDeployment.phase;
export const selectProjectSetupMonolithDeploymentMessage = (state: RootState) =>
  state.projectSetup.monolithDeployment.message;
export const selectProjectSetupMonolithDeploymentResponse = (state: RootState) =>
  state.projectSetup.monolithDeployment.response;

export const selectProjectSetupDatabaseSetup = (state: RootState) =>
  state.projectSetup.databaseSetup;

