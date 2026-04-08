import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ArchitectureId } from "@/data/projects/project-architecture";

type ProjectSetupDraftState = "idle" | "saved" | "prepared";

type ProjectSetupState = {
  architecture: ArchitectureId;
  projectName: string;
  repository: string;
  deployTarget: string;
  entrypoint: string;
  draftState: ProjectSetupDraftState;
};

const initialState: ProjectSetupState = {
  architecture: "microservice",
  projectName: "",
  repository: "",
  deployTarget: "Web application",
  entrypoint: "",
  draftState: "idle",
};

const projectSetupSlice = createSlice({
  name: "projectSetup",
  initialState,
  reducers: {
    setProjectSetupArchitecture(state, action: PayloadAction<ArchitectureId>) {
      state.architecture = action.payload;
    },
    setProjectSetupProjectName(state, action: PayloadAction<string>) {
      state.projectName = action.payload;
      state.draftState = "idle";
    },
    setProjectSetupRepository(state, action: PayloadAction<string>) {
      state.repository = action.payload;
      state.draftState = "idle";
    },
    setProjectSetupDeployTarget(state, action: PayloadAction<string>) {
      state.deployTarget = action.payload;
      state.draftState = "idle";
    },
    setProjectSetupEntrypoint(state, action: PayloadAction<string>) {
      state.entrypoint = action.payload;
      state.draftState = "idle";
    },
    setProjectSetupDraftState(state, action: PayloadAction<ProjectSetupDraftState>) {
      state.draftState = action.payload;
    },
    resetProjectSetupState() {
      return initialState;
    },
  },
});

export const {
  resetProjectSetupState,
  setProjectSetupArchitecture,
  setProjectSetupDeployTarget,
  setProjectSetupDraftState,
  setProjectSetupEntrypoint,
  setProjectSetupProjectName,
  setProjectSetupRepository,
} = projectSetupSlice.actions;

export const projectSetupReducer = projectSetupSlice.reducer;

export type { ProjectSetupDraftState, ProjectSetupState };
