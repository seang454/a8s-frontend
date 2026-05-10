import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { collectDatabaseDeploymentProjectSlugs } from "@/store/slices/database-deployments-slice";

export const selectDatabaseDeploymentsState = (state: RootState) =>
  state.databaseDeployments;

export const selectDatabaseDeployments = (state: RootState) =>
  state.databaseDeployments.items;

export const selectDatabaseDeploymentsLoading = (state: RootState) =>
  state.databaseDeployments.loadingList;

export const selectDatabaseDeploymentsLoaded = (state: RootState) =>
  state.databaseDeployments.hasLoadedList;

export const selectDatabaseDeploymentsError = (state: RootState) =>
  state.databaseDeployments.listError;

export const selectDatabaseDeploymentCreating = (state: RootState) =>
  state.databaseDeployments.creating;

export const selectDatabaseDeploymentCreateError = (state: RootState) =>
  state.databaseDeployments.createError;

export const selectDatabaseDeploymentActiveId = (state: RootState) =>
  state.databaseDeployments.activeDeploymentId;

export const selectDatabaseDeploymentProjectSlugs = createSelector(
  [selectDatabaseDeployments],
  collectDatabaseDeploymentProjectSlugs,
);

export const selectDatabaseDeploymentById = (
  state: RootState,
  deploymentId: string,
) =>
  state.databaseDeployments.items.find(
    (deployment) => deployment.id === deploymentId,
  ) ?? null;

export const selectDatabaseDeploymentDetailLoading = (
  state: RootState,
  deploymentId: string,
) => Boolean(state.databaseDeployments.detailLoadingById[deploymentId]);

export const selectDatabaseDeploymentDetailError = (
  state: RootState,
  deploymentId: string,
) => state.databaseDeployments.detailErrorById[deploymentId] ?? null;

export const selectDatabaseDeploymentDeleting = (
  state: RootState,
  deploymentId: string,
) => Boolean(state.databaseDeployments.deletingById[deploymentId]);

export const selectDatabaseDeploymentCredentials = (
  state: RootState,
  deploymentId: string,
) => state.databaseDeployments.credentialsById[deploymentId] ?? null;

export const selectDatabaseDeploymentCredentialsLoading = (
  state: RootState,
  deploymentId: string,
) => Boolean(state.databaseDeployments.credentialsLoadingById[deploymentId]);

export const selectDatabaseDeploymentCredentialsError = (
  state: RootState,
  deploymentId: string,
) => state.databaseDeployments.credentialsErrorById[deploymentId] ?? null;
