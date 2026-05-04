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

type MonolithEnvVarDraft = {
  id: string;
  name: string;
  value: string;
};

type ProjectSetupState = {
  architecture: ArchitectureId;
  projectName: string;
  repository: string;
  deployTarget: string;
  entrypoint: string;
  draftState: ProjectSetupDraftState;
  monolithBranch: string;
  monolithDeployment: MonolithDeploymentState;
  monolithEnvFileContent: string;
  monolithEnvFileName: string | null;
  monolithEnvVars: MonolithEnvVarDraft[];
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
  monolithBranch: "",
  monolithDeployment: createInitialMonolithDeploymentState(),
  monolithEnvFileContent: "",
  monolithEnvFileName: null,
  monolithEnvVars: [],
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
    setProjectSetupMonolithEnvFile(
      state,
      action: PayloadAction<{ content: string; name: string | null }>,
    ) {
      state.monolithEnvFileContent = action.payload.content;
      state.monolithEnvFileName = action.payload.name;
      state.monolithDeployment = createInitialMonolithDeploymentState();
    },
    clearProjectSetupMonolithEnvFile(state) {
      state.monolithEnvFileContent = "";
      state.monolithEnvFileName = null;
      state.monolithDeployment = createInitialMonolithDeploymentState();
    },
    setProjectSetupMonolithEnvVars(
      state,
      action: PayloadAction<MonolithEnvVarDraft[]>,
    ) {
      state.monolithEnvVars = action.payload;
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
  clearProjectSetupMonolithEnvFile,
  resetProjectSetupState,
  resetProjectSetupMonolithDeployment,
  setProjectSetupArchitecture,
  setProjectSetupDeployTarget,
  setProjectSetupDraftState,
  setProjectSetupEntrypoint,
  setProjectSetupMonolithBranch,
  setProjectSetupMonolithEnvFile,
  setProjectSetupMonolithEnvVars,
  setProjectSetupProjectName,
  setProjectSetupRepository,
  updateProjectSetupMonolithDeployment,
} = projectSetupSlice.actions;

export const projectSetupReducer = projectSetupSlice.reducer;

export type {
  MonolithEnvVarDraft,
  MonolithDeploymentPhase,
  MonolithDeploymentState,
  ProjectSetupDraftState,
  ProjectSetupState,
};
export { defaultMonolithStreamStatus };
