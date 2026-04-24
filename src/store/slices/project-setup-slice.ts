import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ArchitectureId } from "@/data/projects/project-architecture";
import type { MonolithDeployResponse } from "@/types/monolith-deployment";

type ProjectSetupDraftState = "idle" | "saved" | "prepared";
type MonolithDeploymentPhase =
  | "idle"
  | "submitting"
  | "queued"
  | "streaming"
  | "success"
  | "error";

type MonolithDeploymentState = {
  currentBuildNumber: number | null;
  currentQueueItem: number | null;
  currentStreamJobName: string | null;
  isStreamingLogs: boolean;
  message: string | null;
  phase: MonolithDeploymentPhase;
  response: MonolithDeployResponse | null;
  streamError: string | null;
  streamOutput: string;
  streamStatus: string;
};

type ProjectSetupState = {
  architecture: ArchitectureId;
  projectName: string;
  repository: string;
  deployTarget: string;
  entrypoint: string;
  draftState: ProjectSetupDraftState;
  monolithAppPort: string;
  monolithBranch: string;
  monolithDeployment: MonolithDeploymentState;
};

const defaultMonolithStreamStatus = "Ready to start deployment.";

function createInitialMonolithDeploymentState(): MonolithDeploymentState {
  return {
    currentBuildNumber: null,
    currentQueueItem: null,
    currentStreamJobName: null,
    isStreamingLogs: false,
    message: null,
    phase: "idle",
    response: null,
    streamError: null,
    streamOutput: "",
    streamStatus: defaultMonolithStreamStatus,
  };
}

const initialState: ProjectSetupState = {
  architecture: "microservice",
  projectName: "",
  repository: "",
  deployTarget: "Web application",
  entrypoint: "",
  draftState: "idle",
  monolithAppPort: "3000",
  monolithBranch: "",
  monolithDeployment: createInitialMonolithDeploymentState(),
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
    setProjectSetupMonolithBranch(state, action: PayloadAction<string>) {
      state.monolithBranch = action.payload;
      state.monolithDeployment = createInitialMonolithDeploymentState();
    },
    setProjectSetupMonolithAppPort(state, action: PayloadAction<string>) {
      state.monolithAppPort = action.payload;
      state.monolithDeployment = createInitialMonolithDeploymentState();
    },
    resetProjectSetupMonolithDeployment(state) {
      state.monolithDeployment = createInitialMonolithDeploymentState();
    },
    updateProjectSetupMonolithDeployment(
      state,
      action: PayloadAction<Partial<MonolithDeploymentState>>,
    ) {
      Object.assign(state.monolithDeployment, action.payload);
    },
    appendProjectSetupMonolithStreamOutput(
      state,
      action: PayloadAction<string>,
    ) {
      state.monolithDeployment.streamOutput += action.payload;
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
  appendProjectSetupMonolithStreamOutput,
  resetProjectSetupState,
  resetProjectSetupMonolithDeployment,
  setProjectSetupArchitecture,
  setProjectSetupDeployTarget,
  setProjectSetupDraftState,
  setProjectSetupEntrypoint,
  setProjectSetupMonolithAppPort,
  setProjectSetupMonolithBranch,
  setProjectSetupProjectName,
  setProjectSetupRepository,
  updateProjectSetupMonolithDeployment,
} = projectSetupSlice.actions;

export const projectSetupReducer = projectSetupSlice.reducer;

export type {
  MonolithDeploymentPhase,
  MonolithDeploymentState,
  ProjectSetupDraftState,
  ProjectSetupState,
};
export { defaultMonolithStreamStatus };
