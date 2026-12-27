import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  createDatabaseDeployment,
  deleteDatabaseDeploymentById,
  fetchDatabaseDeploymentById,
  fetchDatabaseDeploymentCredentials,
  fetchDatabaseDeployments,
} from "@/lib/database-deployment-client";
import { toProjectSlug } from "@/lib/database-deployment-ui";
import type { AppDispatch } from "@/store";
import type {
  CreateDatabaseDeploymentInput,
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
} from "@/types/database-deployment";

type DatabaseDeploymentsState = {
  items: DatabaseDeploymentRecord[];
  loadingList: boolean;
  hasLoadedList: boolean;
  listError: string | null;
  creating: boolean;
  createError: string | null;
  activeDeploymentId: string | null;
  detailLoadingById: Record<string, boolean>;
  detailErrorById: Record<string, string | null | undefined>;
  credentialsById: Record<string, DatabaseDeploymentCredentialsRecord | undefined>;
  credentialsLoadingById: Record<string, boolean>;
  credentialsErrorById: Record<string, string | null | undefined>;
  deletingById: Record<string, boolean>;
  isPolling: boolean;
};

type DatabaseDeploymentsThunkResult<TData = undefined> =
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

type DatabaseDeploymentsThunkGetState = () => {
  databaseDeployments: DatabaseDeploymentsState;
};

function sortDeployments(
  deployments: DatabaseDeploymentRecord[],
): DatabaseDeploymentRecord[] {
  return [...deployments].sort((left, right) =>
    (right.createdAt ?? "").localeCompare(left.createdAt ?? ""),
  );
}

function upsertDeploymentRecord(
  deployments: DatabaseDeploymentRecord[],
  record: DatabaseDeploymentRecord,
) {
  const nextDeployments = deployments.filter(
    (deployment) => deployment.id !== record.id,
  );
  nextDeployments.push(record);
  return sortDeployments(nextDeployments);
}

function shouldRecoverTimedOutCreate(status: number, message: string | null) {
  const normalizedMessage = (message || "").toLowerCase();
  return (
    status === 502 ||
    status === 504 ||
    normalizedMessage.includes("timeout") ||
    normalizedMessage.includes("timed out") ||
    normalizedMessage.includes("socket") ||
    normalizedMessage.includes("gateway")
  );
}

function delay(milliseconds: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

async function findRecentlyCreatedDeployment(input: CreateDatabaseDeploymentInput) {
  const projectName = input.projectName || "";
  const normalizedProjectSlug = toProjectSlug(projectName);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (attempt > 0) {
      await delay(1000);
    }

    const listResult = await fetchDatabaseDeployments();
    const matched = listResult.data?.find((deployment) => {
      const sameProject =
        deployment.projectName === projectName ||
        toProjectSlug(deployment.projectName) === normalizedProjectSlug;
      const sameEngine = deployment.engine === input.engine;
      const sameDatabase =
        !input.databaseName ||
        deployment.databaseName === input.databaseName ||
        toProjectSlug(deployment.databaseName) === toProjectSlug(input.databaseName);

      return sameProject && sameEngine && sameDatabase;
    });

    if (matched) {
      return matched;
    }
  }

  return null;
}

const initialState: DatabaseDeploymentsState = {
  items: [],
  loadingList: false,
  hasLoadedList: false,
  listError: null,
  creating: false,
  createError: null,
  activeDeploymentId: null,
  detailLoadingById: {},
  detailErrorById: {},
  credentialsById: {},
  credentialsLoadingById: {},
  credentialsErrorById: {},
  deletingById: {},
  isPolling: false,
};

const databaseDeploymentsSlice = createSlice({
  name: "databaseDeployments",
  initialState,
  reducers: {
    databaseDeploymentsLoadStarted(state) {
      state.loadingList = true;
      state.listError = null;
    },
    databaseDeploymentsLoadSucceeded(
      state,
      action: PayloadAction<DatabaseDeploymentRecord[]>,
    ) {
      state.items = sortDeployments(action.payload);
      state.loadingList = false;
      state.hasLoadedList = true;
      state.listError = null;
    },
    databaseDeploymentsLoadFailed(state, action: PayloadAction<string | null>) {
      state.loadingList = false;
      state.hasLoadedList = true;
      state.listError = action.payload;
    },
    databaseDeploymentCreateStarted(state) {
      state.creating = true;
      state.createError = null;
    },
    databaseDeploymentCreateSucceeded(
      state,
      action: PayloadAction<DatabaseDeploymentRecord>,
    ) {
      state.creating = false;
      state.createError = null;
      state.activeDeploymentId = action.payload.id;
      state.items = upsertDeploymentRecord(state.items, action.payload);
    },
    databaseDeploymentCreateFailed(state, action: PayloadAction<string | null>) {
      state.creating = false;
      state.createError = action.payload;
    },
    clearDatabaseDeploymentCreateState(state) {
      state.creating = false;
      state.createError = null;
      state.activeDeploymentId = null;
    },
    databaseDeploymentDetailStarted(state, action: PayloadAction<string>) {
      state.detailLoadingById[action.payload] = true;
      state.detailErrorById[action.payload] = null;
    },
    databaseDeploymentDetailSucceeded(
      state,
      action: PayloadAction<DatabaseDeploymentRecord>,
    ) {
      state.detailLoadingById[action.payload.id] = false;
      state.detailErrorById[action.payload.id] = null;
      state.items = upsertDeploymentRecord(state.items, action.payload);
    },
    databaseDeploymentDetailFailed(
      state,
      action: PayloadAction<{
        deploymentId: string;
        message: string | null;
      }>,
    ) {
      state.detailLoadingById[action.payload.deploymentId] = false;
      state.detailErrorById[action.payload.deploymentId] = action.payload.message;
    },
    databaseDeploymentCredentialsStarted(state, action: PayloadAction<string>) {
      state.credentialsLoadingById[action.payload] = true;
      state.credentialsErrorById[action.payload] = null;
    },
    databaseDeploymentCredentialsSucceeded(
      state,
      action: PayloadAction<{
        deploymentId: string;
        credentials: DatabaseDeploymentCredentialsRecord;
      }>,
    ) {
      state.credentialsLoadingById[action.payload.deploymentId] = false;
      state.credentialsErrorById[action.payload.deploymentId] = null;
      state.credentialsById[action.payload.deploymentId] = action.payload.credentials;
    },
    databaseDeploymentCredentialsFailed(
      state,
      action: PayloadAction<{
        deploymentId: string;
        message: string | null;
      }>,
    ) {
      state.credentialsLoadingById[action.payload.deploymentId] = false;
      state.credentialsErrorById[action.payload.deploymentId] = action.payload.message;
    },
    databaseDeploymentDeleteStarted(state, action: PayloadAction<string>) {
      state.deletingById[action.payload] = true;
    },
    databaseDeploymentDeleteSucceeded(state, action: PayloadAction<string>) {
      state.deletingById[action.payload] = false;
      state.items = state.items.filter(
        (deployment) => deployment.id !== action.payload,
      );
      delete state.credentialsById[action.payload];
      delete state.credentialsErrorById[action.payload];
      delete state.credentialsLoadingById[action.payload];
      delete state.detailErrorById[action.payload];
      delete state.detailLoadingById[action.payload];
      if (state.activeDeploymentId === action.payload) {
        state.activeDeploymentId = null;
      }
    },
    databaseDeploymentDeleteFailed(
      state,
      action: PayloadAction<{
        deploymentId: string;
        message: string | null;
      }>,
    ) {
      state.deletingById[action.payload.deploymentId] = false;
      state.detailErrorById[action.payload.deploymentId] = action.payload.message;
    },
    setPolling(state, action: PayloadAction<boolean>) {
      state.isPolling = action.payload;
    },
  },
});

export const {
  clearDatabaseDeploymentCreateState,
  databaseDeploymentCreateFailed,
  databaseDeploymentCreateStarted,
  databaseDeploymentCreateSucceeded,
  databaseDeploymentCredentialsFailed,
  databaseDeploymentCredentialsStarted,
  databaseDeploymentCredentialsSucceeded,
  databaseDeploymentDeleteFailed,
  databaseDeploymentDeleteStarted,
  databaseDeploymentDeleteSucceeded,
  databaseDeploymentDetailFailed,
  databaseDeploymentDetailStarted,
  databaseDeploymentDetailSucceeded,
  databaseDeploymentsLoadFailed,
  databaseDeploymentsLoadStarted,
  databaseDeploymentsLoadSucceeded,
  setPolling,
} = databaseDeploymentsSlice.actions;

export const databaseDeploymentsReducer = databaseDeploymentsSlice.reducer;

export function loadDatabaseDeployments(force = false) {
  return async (
    dispatch: AppDispatch,
    getState: DatabaseDeploymentsThunkGetState,
  ): Promise<DatabaseDeploymentsThunkResult<DatabaseDeploymentRecord[]>> => {
    const currentState = getState().databaseDeployments;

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

    dispatch(databaseDeploymentsLoadStarted());

    const result = await fetchDatabaseDeployments();

    if (!result.ok || !result.data) {
      dispatch(databaseDeploymentsLoadFailed(result.message));
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(databaseDeploymentsLoadSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function createNewDatabaseDeployment(input: CreateDatabaseDeploymentInput) {
  return async (
    dispatch: AppDispatch,
  ): Promise<DatabaseDeploymentsThunkResult<DatabaseDeploymentRecord>> => {
    dispatch(databaseDeploymentCreateStarted());

    const result = await createDatabaseDeployment(input);

    if (!result.ok || !result.data) {
      // Timeout/gateway errors can happen after the backend accepted the request.
      // Recover by checking whether the deployment record was already created.
      if (shouldRecoverTimedOutCreate(result.status, result.message)) {
        const matched = await findRecentlyCreatedDeployment(input);
        if (matched) {
          dispatch(databaseDeploymentCreateSucceeded(matched));
          return {
            ok: true,
            data: matched,
            message: null,
          };
        }
      }

      const message = shouldRecoverTimedOutCreate(result.status, result.message)
        ? "The deployment request is taking longer than expected. Please check the deployment list for the latest status."
        : result.message;

      dispatch(databaseDeploymentCreateFailed(message));
      return {
        ok: false,
        message,
      };
    }


    dispatch(databaseDeploymentCreateSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function loadDatabaseDeployment(
  deploymentId: string,
  options?: { force?: boolean },
) {
  return async (
    dispatch: AppDispatch,
    getState: DatabaseDeploymentsThunkGetState,
  ): Promise<DatabaseDeploymentsThunkResult<DatabaseDeploymentRecord>> => {
    const currentState = getState().databaseDeployments;
    const existingDeployment = currentState.items.find(
      (deployment) => deployment.id === deploymentId,
    );

    if (
      !options?.force &&
      existingDeployment &&
      !currentState.detailErrorById[deploymentId]
    ) {
      return {
        ok: true,
        data: existingDeployment,
        message: null,
      };
    }

    if (!options?.force && currentState.detailLoadingById[deploymentId]) {
      return {
        ok: false,
        message: null,
      };
    }

    dispatch(databaseDeploymentDetailStarted(deploymentId));

    const result = await fetchDatabaseDeploymentById(deploymentId);

    if (!result.ok || !result.data) {
      dispatch(
        databaseDeploymentDetailFailed({
          deploymentId,
          message: result.message,
        }),
      );
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(databaseDeploymentDetailSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function loadDatabaseDeploymentCredentials(
  deploymentId: string,
  options?: { force?: boolean },
) {
  return async (
    dispatch: AppDispatch,
    getState: DatabaseDeploymentsThunkGetState,
  ): Promise<DatabaseDeploymentsThunkResult<DatabaseDeploymentCredentialsRecord>> => {
    const currentState = getState().databaseDeployments;
    const existingCredentials = currentState.credentialsById[deploymentId];

    if (
      !options?.force &&
      existingCredentials &&
      !currentState.credentialsErrorById[deploymentId]
    ) {
      return {
        ok: true,
        data: existingCredentials,
        message: null,
      };
    }

    if (currentState.credentialsLoadingById[deploymentId]) {
      return {
        ok: false,
        message: null,
      };
    }

    dispatch(databaseDeploymentCredentialsStarted(deploymentId));

    const result = await fetchDatabaseDeploymentCredentials(deploymentId);

    if (!result.ok || !result.data) {
      dispatch(
        databaseDeploymentCredentialsFailed({
          deploymentId,
          message: result.message,
        }),
      );
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(
      databaseDeploymentCredentialsSucceeded({
        deploymentId,
        credentials: result.data,
      }),
    );

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function deleteDatabaseDeployment(deploymentId: string) {
  return async (
    dispatch: AppDispatch,
  ): Promise<DatabaseDeploymentsThunkResult<null>> => {
    dispatch(databaseDeploymentDeleteStarted(deploymentId));

    const result = await deleteDatabaseDeploymentById(deploymentId);

    if (!result.ok) {
      dispatch(
        databaseDeploymentDeleteFailed({
          deploymentId,
          message: result.message,
        }),
      );
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(databaseDeploymentDeleteSucceeded(deploymentId));

    return {
      ok: true,
      data: null,
      message: null,
    };
  };
}

export function deleteDatabaseProjectDeployments(deploymentIds: string[]) {
  return async (
    dispatch: AppDispatch,
  ): Promise<DatabaseDeploymentsThunkResult<{ removedCount: number }>> => {
    if (deploymentIds.length === 0) {
      return {
        ok: true,
        data: {
          removedCount: 0,
        },
        message: null,
      };
    }

    let removedCount = 0;
    let lastErrorMessage: string | null = null;

    for (const deploymentId of deploymentIds) {
      const result = await dispatch(deleteDatabaseDeployment(deploymentId));

      if (result.ok) {
        removedCount += 1;
        continue;
      }

      lastErrorMessage = result.message || "Could not remove the project.";
    }

    if (removedCount !== deploymentIds.length) {
      return {
        ok: false,
        message:
          removedCount > 0
            ? `Removed ${removedCount} deployment${
                removedCount === 1 ? "" : "s"
              }, but the project could not be fully removed.`
            : lastErrorMessage || "Could not remove the project.",
      };
    }

    return {
      ok: true,
      data: {
        removedCount,
      },
      message: null,
    };
  };
}

export function collectDatabaseDeploymentProjectSlugs(
  deployments: DatabaseDeploymentRecord[],
) {
  return Array.from(
    new Set(
      deployments
        .map((deployment) => toProjectSlug(deployment.projectName))
        .filter((slug) => slug.length > 0),
    ),
  );
}

export function startGlobalDatabaseStatusPolling() {
  return async (dispatch: AppDispatch, getState: DatabaseDeploymentsThunkGetState) => {
    if (getState().databaseDeployments.isPolling) return;
    
    dispatch(setPolling(true));
    
    const poll = async () => {
      if (!getState().databaseDeployments.isPolling) return;
      
      await dispatch(loadDatabaseDeployments(true));
      
      // Poll every 15 seconds
      setTimeout(poll, 15000);
    };
    
    void poll();
  };
}

export function stopGlobalDatabaseStatusPolling() {
  return (dispatch: AppDispatch) => {
    dispatch(setPolling(false));
  };
}

export type { DatabaseDeploymentsState, DatabaseDeploymentsThunkResult };
