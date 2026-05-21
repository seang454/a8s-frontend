import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  CanvasImportedService,
  CanvasImportMode,
  CanvasSelectedRepository,
} from "@/types/project-canvas";

type ProjectCanvasState = {
  importMode: CanvasImportMode;
  repositories: CanvasSelectedRepository[];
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
    env: service.env.map((entry, index) => ({
      ...entry,
      id:
        typeof entry.id === "string" && entry.id.trim().length > 0
          ? entry.id
          : `env-${service.name || "service"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    })),
    runtimeConfigFile: service.runtimeConfigFile
      ? { ...service.runtimeConfigFile }
      : null,
    relationships: service.relationships.map((entry, index) => ({
      ...entry,
      id:
        typeof entry.id === "string" && entry.id.trim().length > 0
          ? entry.id
          : `rel-${service.name || "service"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    })),
    dependsOn: [...service.dependsOn],
  };
}

function cloneRepository(repository: CanvasSelectedRepository) {
  return {
    ...repository,
  };
}

function serviceKey(service: Pick<CanvasImportedService, "name" | "path" | "repoFullName">) {
  return `${service.repoFullName}::${service.path}::${service.name}`;
}

function repositoryKey(repository: Pick<CanvasSelectedRepository, "provider" | "id" | "fullName">) {
  return `${repository.provider}:${repository.id ?? repository.fullName}`;
}

const initialState: ProjectCanvasState = {
  importMode: "mono-repo",
  repositories: [],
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
      if (action.payload.importMode === "mono-repo" || action.payload.importMode === "multi-repo") {
        state.importMode = action.payload.importMode;
      }

      if (Array.isArray(action.payload.repositories)) {
        state.repositories = action.payload.repositories.map(cloneRepository);
      }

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
    setProjectCanvasRepositoryPlan(
      state,
      action: PayloadAction<{
        importMode: CanvasImportMode;
        repositories: CanvasSelectedRepository[];
      }>,
    ) {
      const repositories = action.payload.repositories.map(cloneRepository);
      const primaryRepository = repositories[0] ?? null;

      state.importMode = action.payload.importMode;
      state.repositories = repositories;
      state.repoFullName = primaryRepository?.fullName ?? "";
      state.repoUrl = primaryRepository?.htmlUrl ?? "";
      state.branch = primaryRepository?.defaultBranch ?? state.branch;
      state.services = [];
      state.scannedAt = null;
    },
    setProjectCanvasImportResult(
      state,
      action: PayloadAction<{
        importMode?: CanvasImportMode;
        repositories?: CanvasSelectedRepository[];
        branch: string;
        projectName: string;
        repoFullName: string;
        repoUrl: string;
        services: CanvasImportedService[];
        userId: string;
      }>,
    ) {
      if (action.payload.importMode === "mono-repo" || action.payload.importMode === "multi-repo") {
        state.importMode = action.payload.importMode;
      }

      if (Array.isArray(action.payload.repositories)) {
        state.repositories = action.payload.repositories.map(cloneRepository);
      }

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
        repository?: CanvasSelectedRepository;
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

      if (action.payload.repository) {
        const nextRepository = cloneRepository(action.payload.repository);
        const existingRepositoryKeys = new Set(
          state.repositories.map((repository) => repositoryKey(repository)),
        );

        if (!existingRepositoryKeys.has(repositoryKey(nextRepository))) {
          state.repositories.push(nextRepository);
        }

        if (state.repositories.length === 1) {
          state.repoFullName = nextRepository.fullName;
          state.repoUrl = nextRepository.htmlUrl;
          state.branch = nextRepository.defaultBranch || state.branch;
        }

        if (state.repositories.length > 1) {
          state.importMode = "multi-repo";
        }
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
  setProjectCanvasRepositoryPlan,
} = projectCanvasSlice.actions;

export const projectCanvasReducer = projectCanvasSlice.reducer;

export type { ProjectCanvasState };
