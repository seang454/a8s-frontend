import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CanvasImportedService } from "@/types/project-canvas";

type ProjectCanvasState = {
  branch: string;
  projectName: string;
  repoFullName: string;
  repoUrl: string;
  scannedAt: number | null;
  services: CanvasImportedService[];
  userId: string;
};

function cloneService(service: CanvasImportedService) {
  return {
    ...service,
    env: service.env.map((entry) => ({ ...entry })),
    relationships: service.relationships.map((entry) => ({ ...entry })),
    dependsOn: [...service.dependsOn],
  };
}

function serviceKey(service: Pick<CanvasImportedService, "name" | "path" | "repoFullName">) {
  return `${service.repoFullName}::${service.path}::${service.name}`;
}

const initialState: ProjectCanvasState = {
  branch: "main",
  projectName: "",
  repoFullName: "",
  repoUrl: "",
  scannedAt: null,
  services: [],
  userId: "",
};

const projectCanvasSlice = createSlice({
  name: "projectCanvas",
  initialState,
  reducers: {
    resetProjectCanvasState() {
      return initialState;
    },
    setProjectCanvasDraft(
      state,
      action: PayloadAction<Partial<Omit<ProjectCanvasState, "scannedAt" | "services">>>,
    ) {
      if (typeof action.payload.projectName === "string") {
        state.projectName = action.payload.projectName;
      }

      if (typeof action.payload.userId === "string") {
        state.userId = action.payload.userId;
      }

      if (typeof action.payload.repoUrl === "string") {
        state.repoUrl = action.payload.repoUrl;
      }

      if (typeof action.payload.repoFullName === "string") {
        state.repoFullName = action.payload.repoFullName;
      }

      if (typeof action.payload.branch === "string") {
        state.branch = action.payload.branch;
      }
    },
    setProjectCanvasImportResult(
      state,
      action: PayloadAction<{
        branch: string;
        projectName: string;
        repoFullName: string;
        repoUrl: string;
        services: CanvasImportedService[];
        userId: string;
      }>,
    ) {
      state.branch = action.payload.branch;
      state.projectName = action.payload.projectName;
      state.repoFullName = action.payload.repoFullName;
      state.repoUrl = action.payload.repoUrl;
      state.services = action.payload.services.map(cloneService);
      state.userId = action.payload.userId;
      state.scannedAt = Date.now();
    },
    appendProjectCanvasServices(
      state,
      action: PayloadAction<{
        services: CanvasImportedService[];
      }>,
    ) {
      const existingKeys = new Set(state.services.map((service) => serviceKey(service)));

      for (const service of action.payload.services) {
        const key = serviceKey(service);
        if (existingKeys.has(key)) {
          continue;
        }

        state.services.push(cloneService(service));
        existingKeys.add(key);
      }

      state.scannedAt = Date.now();
    },
  },
});

export const {
  appendProjectCanvasServices,
  resetProjectCanvasState,
  setProjectCanvasDraft,
  setProjectCanvasImportResult,
} = projectCanvasSlice.actions;

export const projectCanvasReducer = projectCanvasSlice.reducer;

export type { ProjectCanvasState };
