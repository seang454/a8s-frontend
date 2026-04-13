"use client";

import type { CanvasFlowEdge, CanvasFlowNode, CanvasImportedService } from "@/types/project-canvas";

const canvasDraftStorageKey = "a8s-project-canvas-draft";
const canvasLayoutStorageKey = "a8s-project-canvas-layout";

type StoredProjectCanvasDraft = {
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

export function loadProjectCanvasDraftStorage() {
  if (typeof window === "undefined") {
    return emptyDraft;
  }

  return safeParse<StoredProjectCanvasDraft>(
    window.localStorage.getItem(canvasDraftStorageKey),
    emptyDraft,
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

export {
  emptyDraft as emptyProjectCanvasDraftStorage,
  emptyLayout as emptyProjectCanvasLayoutStorage,
};
