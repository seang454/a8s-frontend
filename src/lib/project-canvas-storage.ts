"use client";

import type {
  CanvasFlowEdge,
  CanvasFlowNode,
  CanvasImportedService,
  CanvasImportMode,
  CanvasSelectedRepository,
} from "@/types/project-canvas";

const canvasDraftStorageKey = "a8s-project-canvas-draft";
const canvasLayoutStorageKey = "a8s-project-canvas-layout";

type StoredProjectCanvasDraft = {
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

type StoredProjectCanvasLayout = {
  edges: CanvasFlowEdge[];
  nodes: CanvasFlowNode[];
};

const emptyDraft: StoredProjectCanvasDraft = {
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

const emptyLayout: StoredProjectCanvasLayout = {
  edges: [],
  nodes: [],
};

function safeParse<T>(value: string | null, fallback: T) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizeProjectCanvasDraft(
  value: Partial<StoredProjectCanvasDraft> | null | undefined,
): StoredProjectCanvasDraft {
  return {
    importMode:
      value?.importMode === "multi-repo" ? "multi-repo" : "mono-repo",
    repositories: Array.isArray(value?.repositories) ? value.repositories : [],
    branch:
      typeof value?.branch === "string" && value.branch.trim().length > 0
        ? value.branch
        : emptyDraft.branch,
    projectName:
      typeof value?.projectName === "string"
        ? value.projectName
        : emptyDraft.projectName,
    repoFullName:
      typeof value?.repoFullName === "string"
        ? value.repoFullName
        : emptyDraft.repoFullName,
    repoUrl:
      typeof value?.repoUrl === "string" ? value.repoUrl : emptyDraft.repoUrl,
    scannedAt:
      typeof value?.scannedAt === "number" ? value.scannedAt : emptyDraft.scannedAt,
    services: Array.isArray(value?.services) ? value.services : [],
    userId:
      typeof value?.userId === "string" ? value.userId : emptyDraft.userId,
  };
}

export function loadProjectCanvasDraftStorage() {
  if (typeof window === "undefined") {
    return emptyDraft;
  }

  return normalizeProjectCanvasDraft(
    safeParse<Partial<StoredProjectCanvasDraft>>(
      window.localStorage.getItem(canvasDraftStorageKey),
      emptyDraft,
    ),
  );
}

export function saveProjectCanvasDraftStorage(value: StoredProjectCanvasDraft) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(canvasDraftStorageKey, JSON.stringify(value));
}

export function loadProjectCanvasLayoutStorage() {
  if (typeof window === "undefined") {
    return emptyLayout;
  }

  return safeParse<StoredProjectCanvasLayout>(
    window.localStorage.getItem(canvasLayoutStorageKey),
    emptyLayout,
  );
}

export function saveProjectCanvasLayoutStorage(value: StoredProjectCanvasLayout) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(canvasLayoutStorageKey, JSON.stringify(value));
}

export function clearProjectCanvasStorage() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(canvasDraftStorageKey);
  window.localStorage.removeItem(canvasLayoutStorageKey);
}

export {
  emptyDraft as emptyProjectCanvasDraftStorage,
  emptyLayout as emptyProjectCanvasLayoutStorage,
};
