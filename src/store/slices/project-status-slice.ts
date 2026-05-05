import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { fetchLiveProjects } from "@/lib/live-project-client";
import type { AppDispatch } from "@/store";

type ProjectStatus = {
  id: string;
  status: string;
  lastUpdated: string;
};

type ProjectStatusState = {
  statuses: Record<string, ProjectStatus>;
  isPolling: boolean;
};

const initialState: ProjectStatusState = {
  statuses: {},
  isPolling: false,
};

const projectStatusSlice = createSlice({
  name: "projectStatus",
  initialState,
  reducers: {
    updateStatuses(state, action: PayloadAction<ProjectStatus[]>) {
      action.payload.forEach((s) => {
        state.statuses[s.id] = s;
      });
    },
    setPolling(state, action: PayloadAction<boolean>) {
      state.isPolling = action.payload;
    },
  },
});

export const { updateStatuses, setPolling } = projectStatusSlice.actions;
export const projectStatusReducer = projectStatusSlice.reducer;

// Thunk for background polling
export function startGlobalStatusPolling() {
  return async (dispatch: AppDispatch, getState: () => { projectStatus: ProjectStatusState }) => {
    if (getState().projectStatus.isPolling) return;
    
    dispatch(setPolling(true));
    
    const poll = async () => {
      if (!getState().projectStatus.isPolling) return;
      
      const result = await fetchLiveProjects();
      if (result.ok && result.data) {
        const statuses = result.data.map(p => ({
          id: p.id,
          status: p.status,
          lastUpdated: new Date().toISOString()
        }));
        dispatch(updateStatuses(statuses));
      }
      
      // Poll every 10 seconds
      setTimeout(poll, 10000);
    };
    
    void poll();
  };
}

export function stopGlobalStatusPolling() {
  return (dispatch: AppDispatch) => {
    dispatch(setPolling(false));
  };
}
