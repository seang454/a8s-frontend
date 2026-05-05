import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store";

const selectClusterDeploymentsState = (state: RootState) =>
  state.clusterDeployments;

export const selectClusterDeployments = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.items,
);

export const selectClusterDeploymentsLoading = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.loadingList,
);

export const selectClusterDeploymentsError = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.listError,
);

export const selectClusterDeploymentsLoaded = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.hasLoadedList,
);

export const selectClusterDeploymentCreating = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.creating,
);

export const selectClusterDeploymentCreateError = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.createError,
);

export const selectClusterDeploymentActiveId = createSelector(
  [selectClusterDeploymentsState],
  (state) => state.activeDeploymentId,
);

export const selectClusterDeploymentDetailLoadingById = (
  state: RootState,
  clusterId: string,
) => selectClusterDeploymentsState(state).detailLoadingById[clusterId] ?? false;

export const selectClusterDeploymentDetailErrorById = (
  state: RootState,
  clusterId: string,
) => selectClusterDeploymentsState(state).detailErrorById[clusterId] ?? null;

export const selectClusterDeploymentDeletingById = (
  state: RootState,
  clusterId: string,
) => selectClusterDeploymentsState(state).deletingById[clusterId] ?? false;

export const selectClusterDeploymentProjectSlugs = createSelector(
  [selectClusterDeployments],
  (deployments) =>
    Array.from(
      new Set(
        deployments
          .map((deployment) =>
            deployment.name.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, ""),
          )
          .filter((slug) => slug.length > 0),
      ),
    ),
);

export const selectClusterDeploymentById = (state: RootState, id: string) =>
  selectClusterDeploymentsState(state).items.find((item) => item.clusterId === id) || null;
