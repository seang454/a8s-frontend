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
export const selectProjectSetupTargetClusterId = (state: RootState) =>
  state.projectSetup.targetClusterId;
export const selectProjectSetupTargetClusterName = (state: RootState) =>
  state.projectSetup.targetClusterName;
export const selectProjectSetupTargetClusterDomain = (state: RootState) =>
  state.projectSetup.targetClusterDomain;
export const selectProjectSetupTargetClusterMode = (state: RootState) =>
  state.projectSetup.targetClusterMode;
export const selectProjectSetupEntrypoint = (state: RootState) =>
  state.projectSetup.entrypoint;
export const selectProjectSetupDraftState = (state: RootState) =>
  state.projectSetup.draftState;
export const selectProjectSetupMonolithBranch = (state: RootState) =>
  state.projectSetup.monolithBranch;
export const selectProjectSetupMonolithRootDirectory = (state: RootState) =>
  state.projectSetup.monolithRootDirectory;
export const selectProjectSetupMonolithEnableCodeQuality = (state: RootState) =>
  state.projectSetup.monolithEnableCodeQuality;
export const selectProjectSetupMonolithEnableVulnerabilityScan = (state: RootState) =>
  state.projectSetup.monolithEnableVulnerabilityScan;
export const selectProjectSetupMonolithEnableSecurityReport = (state: RootState) =>
  state.projectSetup.monolithEnableSecurityReport;
export const selectProjectSetupMonolithSourceType = (state: RootState) =>
  state.projectSetup.monolithSourceType;
export const selectProjectSetupMonolithZipUrl = (state: RootState) =>
  state.projectSetup.monolithZipUrl;
export const selectProjectSetupMonolithZipFileId = (state: RootState) =>
  state.projectSetup.monolithZipFileId;
export const selectProjectSetupMonolithZipFileName = (state: RootState) =>
  state.projectSetup.monolithZipFileName;
export const selectProjectSetupMonolithZipSourceName = (state: RootState) =>
  state.projectSetup.monolithZipSourceName;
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
