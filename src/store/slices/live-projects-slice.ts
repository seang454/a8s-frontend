import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { LiveProjectListItemRecord } from "@/types/live-project";

/**
 * @deprecated All projects data is now managed via the useProjects() SWR hook.
 * This slice is kept temporarily for backward compatibility with components 
 * that might still read from Redux, but it is no longer being updated.
 */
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
    // These are now obsolete but kept to prevent breakages if called
    fetchProjectsStarted(state) {
      state.loading = true;
    },
    fetchProjectsSucceeded(state, action: PayloadAction<LiveProjectListItemRecord[]>) {
      state.projects = action.payload;
      state.loading = false;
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

// Note: loadLiveProjects and deleteProject thunks have been removed. 
// Use the useProjects() hook and its mutate/fetcher instead.
