export const PROJECT_NAME_MAX_LENGTH = 32;
export const PROJECT_NAME_REGEX = /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/;

export const scanKeycloakRetryStorageKey = "a8s-project-canvas-import-keycloak-retry";
export const keycloakRedirectDelayMs = 1400;

export type ScanErrorCode = "AUTH_SESSION_REQUIRED" | "KEYCLOAK_TOKEN_REQUIRED";

export type ScanStatus = "idle" | "loading" | "ready" | "error";

export interface ScanProgress {
  current: number;
  repository: string;
  total: number;
}