import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  createClusterDeployment,
  deleteClusterDeploymentById,
  fetchClusterDeploymentById,
  fetchClusterDeployments,
} from "@/lib/cluster-deployment-client";
import { toProjectSlug } from "@/lib/database-deployment-ui";
import type { AppDispatch } from "@/store";
import type {
  ClusterConfigRecord,
  CreateClusterDeploymentInput,
} from "@/types/cluster-deployment";

type ClusterDeploymentsState = {
  items: ClusterConfigRecord[];
  loadingList: boolean;
  hasLoadedList: boolean;
  listError: string | null;
  creating: boolean;
  createError: string | null;
  activeDeploymentId: string | null;
  detailLoadingById: Record<string, boolean>;
  detailErrorById: Record<string, string | null | undefined>;
  deletingById: Record<string, boolean>;
};

type ClusterDeploymentsThunkResult<TData = undefined> =
  | {
      ok: true;
      data: TData;
      message: null;
    }
  | {
      ok: false;
      data?: undefined;
      message: string | null;
    };

type ClusterDeploymentsThunkGetState = () => {
  clusterDeployments: ClusterDeploymentsState;
};

function upsertDeploymentRecord(
  deployments: ClusterConfigRecord[],
  record: ClusterConfigRecord,
) {
  const nextDeployments = deployments.filter(
    (deployment) => deployment.clusterId !== record.clusterId,
  );
  nextDeployments.push(record);
  return nextDeployments;
}

const initialState: ClusterDeploymentsState = {
  items: [],
  loadingList: false,
  hasLoadedList: false,
  listError: null,
  creating: false,
  createError: null,
  activeDeploymentId: null,
  detailLoadingById: {},
  detailErrorById: {},
  deletingById: {},
};

const clusterDeploymentsSlice = createSlice({
  name: "clusterDeployments",
  initialState,
  reducers: {
    clusterDeploymentsLoadStarted(state) {
      state.loadingList = true;
      state.listError = null;
    },
    clusterDeploymentsLoadSucceeded(
      state,
      action: PayloadAction<ClusterConfigRecord[]>,
    ) {
      state.items = action.payload;
      state.loadingList = false;
      state.hasLoadedList = true;
      state.listError = null;
    },
    clusterDeploymentsLoadFailed(state, action: PayloadAction<string | null>) {
      state.loadingList = false;
      state.hasLoadedList = true;
      state.listError = action.payload;
    },
    clusterDeploymentCreateStarted(state) {
      state.creating = true;
      state.createError = null;
    },
    clusterDeploymentCreateSucceeded(
      state,
      action: PayloadAction<ClusterConfigRecord>,
    ) {
      state.creating = false;
      state.createError = null;
      state.activeDeploymentId = action.payload.clusterId;
      state.items = upsertDeploymentRecord(state.items, action.payload);
    },
    clusterDeploymentCreateFailed(state, action: PayloadAction<string | null>) {
      state.creating = false;
      state.createError = action.payload;
    },
    clearClusterDeploymentCreateState(state) {
      state.creating = false;
      state.createError = null;
      state.activeDeploymentId = null;
    },
    clusterDeploymentDetailStarted(state, action: PayloadAction<string>) {
      state.detailLoadingById[action.payload] = true;
      state.detailErrorById[action.payload] = null;
    },
    clusterDeploymentDetailSucceeded(
      state,
      action: PayloadAction<ClusterConfigRecord>,
    ) {
      state.detailLoadingById[action.payload.clusterId] = false;
      state.detailErrorById[action.payload.clusterId] = null;
      state.items = upsertDeploymentRecord(state.items, action.payload);
    },
    clusterDeploymentDetailFailed(
      state,
      action: PayloadAction<{
        clusterId: string;
        message: string | null;
      }>,
    ) {
      state.detailLoadingById[action.payload.clusterId] = false;
      state.detailErrorById[action.payload.clusterId] = action.payload.message;
    },
    clusterDeploymentDeleteStarted(state, action: PayloadAction<string>) {
      state.deletingById[action.payload] = true;
    },
    clusterDeploymentDeleteSucceeded(state, action: PayloadAction<string>) {
      state.deletingById[action.payload] = false;
      state.items = state.items.filter(
        (deployment) => deployment.clusterId !== action.payload,
      );
      delete state.detailErrorById[action.payload];
      delete state.detailLoadingById[action.payload];
      if (state.activeDeploymentId === action.payload) {
        state.activeDeploymentId = null;
      }
    },
    clusterDeploymentDeleteFailed(
      state,
      action: PayloadAction<{
        clusterId: string;
        message: string | null;
      }>,
    ) {
      state.deletingById[action.payload.clusterId] = false;
      state.detailErrorById[action.payload.clusterId] = action.payload.message;
    },
  },
});

export const {
  clearClusterDeploymentCreateState,
  clusterDeploymentCreateFailed,
  clusterDeploymentCreateStarted,
  clusterDeploymentCreateSucceeded,
  clusterDeploymentDeleteFailed,
  clusterDeploymentDeleteStarted,
  clusterDeploymentDeleteSucceeded,
  clusterDeploymentDetailFailed,
  clusterDeploymentDetailStarted,
  clusterDeploymentDetailSucceeded,
  clusterDeploymentsLoadFailed,
  clusterDeploymentsLoadStarted,
  clusterDeploymentsLoadSucceeded,
} = clusterDeploymentsSlice.actions;

export const clusterDeploymentsReducer = clusterDeploymentsSlice.reducer;

export function loadClusterDeployments(force = false, namespace = "default") {
  return async (
    dispatch: AppDispatch,
    getState: ClusterDeploymentsThunkGetState,
  ): Promise<ClusterDeploymentsThunkResult<ClusterConfigRecord[]>> => {
    const currentState = getState().clusterDeployments;

    if (!force && currentState.loadingList) {
      return {
        ok: false,
        message: null,
      };
    }

    if (!force && currentState.hasLoadedList) {
      return {
        ok: true,
        data: currentState.items,
        message: null,
      };
    }

    dispatch(clusterDeploymentsLoadStarted());

    const result = await fetchClusterDeployments(namespace);

    if (!result.ok || !result.data) {
      dispatch(clusterDeploymentsLoadFailed(result.message));
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(clusterDeploymentsLoadSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function createNewClusterDeployment(
  input: CreateClusterDeploymentInput,
  namespace = "default",
) {
  return async (
    dispatch: AppDispatch,
  ): Promise<ClusterDeploymentsThunkResult<unknown>> => {
    dispatch(clusterDeploymentCreateStarted());

    const result = await createClusterDeployment(namespace, input);

    if (!result.ok || !result.data) {
      // 504 Gateway Timeout usually means the request is still processing in the background.
      // We try to recover by checking if the cluster appeared in the list.
      if (result.status === 504) {
        const listResult = await fetchClusterDeployments(namespace);
        const projectName = input.projectName || "";
        const matched = listResult.data?.find(
          (c) =>
            c.name === projectName ||
            toProjectSlug(c.name) === toProjectSlug(projectName),
        );

        if (matched) {
          dispatch(clusterDeploymentCreateSucceeded(matched));
          return {
            ok: true,
            data: matched,
            message: null,
          };
        }
      }

      dispatch(clusterDeploymentCreateFailed(result.message));
      return {
        ok: false,
        message: result.message,
      };
    }


    const createdClusterId =
      result.data && typeof result.data === "object" && "clusterId" in result.data
        ? String(result.data.clusterId || "").trim()
        : "";

    if (createdClusterId) {
      const detailResult = await fetchClusterDeploymentById(
        namespace,
        createdClusterId,
      );

      if (detailResult.ok && detailResult.data) {
        dispatch(clusterDeploymentCreateSucceeded(detailResult.data));
      } else {
        dispatch(clusterDeploymentCreateFailed(null));
      }
    } else {
      dispatch(clusterDeploymentCreateFailed(null));
    }

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function loadClusterDeployment(
  clusterId: string,
  options?: { force?: boolean },
  namespace = "default",
) {
  return async (
    dispatch: AppDispatch,
    getState: ClusterDeploymentsThunkGetState,
  ): Promise<ClusterDeploymentsThunkResult<ClusterConfigRecord>> => {
    const currentState = getState().clusterDeployments;
    const existingDeployment = currentState.items.find(
      (deployment) => deployment.clusterId === clusterId,
    );

    if (
      !options?.force &&
      existingDeployment &&
      !currentState.detailErrorById[clusterId]
    ) {
      return {
        ok: true,
        data: existingDeployment,
        message: null,
      };
    }

    if (!options?.force && currentState.detailLoadingById[clusterId]) {
      return {
        ok: false,
        message: null,
      };
    }

    dispatch(clusterDeploymentDetailStarted(clusterId));

    const result = await fetchClusterDeploymentById(namespace, clusterId);

    if (!result.ok || !result.data) {
      dispatch(
        clusterDeploymentDetailFailed({
          clusterId,
          message: result.message,
        }),
      );
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(clusterDeploymentDetailSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function deleteClusterDeployment(
  clusterId: string,
  namespace = "default",
  options?: { deleteData?: boolean },
) {
  return async (
    dispatch: AppDispatch,
  ): Promise<ClusterDeploymentsThunkResult<null>> => {
    dispatch(clusterDeploymentDeleteStarted(clusterId));

    const result = await deleteClusterDeploymentById(
      namespace,
      clusterId,
      options,
    );

    if (!result.ok) {
      dispatch(
        clusterDeploymentDeleteFailed({
          clusterId,
          message: result.message,
        }),
      );
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(clusterDeploymentDeleteSucceeded(clusterId));

    return {
      ok: true,
      data: null,
      message: null,
    };
  };
}

export function collectClusterDeploymentProjectSlugs(
  deployments: ClusterConfigRecord[],
) {
  return Array.from(
    new Set(
      deployments
        .map((deployment) => toProjectSlug(deployment.name))
        .filter((slug) => slug.length > 0),
    ),
  );
}

export type { ClusterDeploymentsState, ClusterDeploymentsThunkResult };
