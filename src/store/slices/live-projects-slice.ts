import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { fetchLiveProjects, deleteLiveApplicationProject } from "@/lib/live-project-client";
import { deleteClusterDeployment } from "@/lib/cluster-deployment-client";
import { deleteDatabaseProjectDeployments } from "@/store/slices/database-deployments-slice";
import type { AppDispatch } from "@/store";
import type { LiveProjectListItemRecord } from "@/types/live-project";

type LiveProjectsState = {
  projects: LiveProjectListItemRecord[];
  loading: boolean;
  error: string | null;
  lastFetched: string | null;
};

const initialState: LiveProjectsState = {
  projects: [],
  loading: false,
  error: null,
  lastFetched: null,
};

const liveProjectsSlice = createSlice({
  name: "liveProjects",
  initialState,
  reducers: {
    fetchProjectsStarted(state) {
      state.loading = true;
      state.error = null;
    },
    fetchProjectsSucceeded(state, action: PayloadAction<LiveProjectListItemRecord[]>) {
      state.projects = action.payload;
      state.loading = false;
      state.error = null;
      state.lastFetched = new Date().toISOString();
    },
    fetchProjectsFailed(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },
    projectRemoved(state, action: PayloadAction<string>) {
      state.projects = state.projects.filter(p => p.id !== action.payload);
    },
  },
});

export const {
  fetchProjectsStarted,
  fetchProjectsSucceeded,
  fetchProjectsFailed,
  projectRemoved,
} = liveProjectsSlice.actions;

export const liveProjectsReducer = liveProjectsSlice.reducer;

// Thunks
export function loadLiveProjects(force = false) {
  return async (dispatch: AppDispatch, getState: () => { liveProjects: LiveProjectsState }) => {
    const { loading, lastFetched, projects } = getState().liveProjects;

    // Skip if already loading
    if (loading) return;

    // Skip if recently fetched (within 30 seconds) unless forced
    if (!force && lastFetched && projects.length > 0) {
      const last = new Date(lastFetched).getTime();
      const now = new Date().getTime();
      if (now - last < 30000) return;
    }

    dispatch(fetchProjectsStarted());

    const result = await fetchLiveProjects();

    if (!result.ok || !result.data) {
      dispatch(fetchProjectsFailed(result.message || "Could not load live projects."));
      return;
    }

    dispatch(fetchProjectsSucceeded(result.data));
  };
}

export function deleteProject(project: LiveProjectListItemRecord) {
  return async (dispatch: AppDispatch) => {
    let ok = false;
    let message = "Could not remove the project.";

    if (project.kind === "dbcluster") {
      const result = await deleteClusterDeployment(project.id, project.namespace || "default");
      ok = result.ok;
      message = result.message || "Could not remove the cluster.";
    } else if (project.kind === "monolith" || project.kind === "microservices") {
      const result = await deleteLiveApplicationProject(project.id);
      ok = result.ok;
      message = result.message || "Could not remove the project.";
    } else if (project.kind === "database") {
      // For single DB, we use the existing thunk logic
      // Note: we might need to adapt this if deleteDatabaseProjectDeployments doesn't return ClientResult
      const result = await dispatch(deleteDatabaseProjectDeployments(project.databaseDeploymentIds));
      ok = result.ok;
      message = result.message || "Could not remove the project.";
    }

    if (ok) {
      dispatch(projectRemoved(project.id));
      return { ok: true };
    }

    return { ok: false, message };
  };
}
