import type { RootState } from "@/store";

export const selectProjectCanvasState = (state: RootState) => state.projectCanvas;
export const selectProjectCanvasProjectName = (state: RootState) =>
  state.projectCanvas.projectName;
export const selectProjectCanvasUserId = (state: RootState) =>
  state.projectCanvas.userId;
export const selectProjectCanvasBranch = (state: RootState) =>
  state.projectCanvas.branch;
export const selectProjectCanvasRepoUrl = (state: RootState) =>
  state.projectCanvas.repoUrl;
export const selectProjectCanvasRepoFullName = (state: RootState) =>
  state.projectCanvas.repoFullName;
export const selectProjectCanvasServices = (state: RootState) =>
  state.projectCanvas.services;
export const selectProjectCanvasScannedAt = (state: RootState) =>
  state.projectCanvas.scannedAt;
