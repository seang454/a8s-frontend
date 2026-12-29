import useSWR from "swr";

/** The same names as ProjectRuntimeService in the backend. */
export type AppRuntimeState = "RUNNING" | "STARTING" | "CRASHING" | "UPDATE_FAILING" | "NONE" | "UNKNOWN";

export type AppPod = {
  name: string;
  ready: boolean;
  status: string;
  reason: string;
  exitCode: number | null;
  restarts: number;
  createdAt: string;
};

export type AppRuntime = {
  state: AppRuntimeState;
  reason: string;
  exitCode: number | null;
  restarts: number;
  pods: AppPod[];
};

type Translate = (text: string, values?: Array<string | number>) => string;

// Time for Argo CD to install an app after its build
const INSTALLING_MS = 10 * 60 * 1000;

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.message || "Could not check the app right now.");
  }
  return payload as T;
}

export function useAppRuntime(projectId: string, enabled = true) {
  return useSWR<AppRuntime>(
    enabled ? `/api/projects/live/${encodeURIComponent(projectId)}/app-runtime` : null,
    fetchJson,
    { refreshInterval: 15000, keepPreviousData: true, shouldRetryOnError: false },
  );
}

/** A project is called "deployed" once its build worked. What the cluster says comes before that. */
export function resolveAppStatus(
  status: string,
  state: AppRuntimeState | null | undefined,
  updatedAt: string | null | undefined,
  now = Date.now(),
) {
  if (!["DEPLOYED", "RUNNING", "READY"].includes(status.trim().toUpperCase())) {
    return status;
  }
  switch (state) {
    case "CRASHING":
      return "CRASHING";
    case "STARTING":
      return "STARTING";
    case "NONE":
      return now - (Date.parse(updatedAt ?? "") || 0) < INSTALLING_MS ? "STARTING" : "NOT_RUNNING";
    default:
      return status;
  }
}

/** Why an app does not run, in words for its owner. */
export function explainAppProblem(runtime: Pick<AppRuntime, "reason" | "exitCode" | "restarts">, t: Translate) {
  switch (runtime.reason) {
    case "OOMKilled":
      return t("It needs more memory than it may use, so the cluster stops it.");
    case "ImagePullBackOff":
    case "ErrImagePull":
    case "InvalidImageName":
      return t("The cluster cannot download the image of the app.");
    case "CreateContainerConfigError":
    case "CreateContainerError":
      return t("A setting or secret that the app needs is missing in the cluster.");
    default:
      return runtime.exitCode === null || runtime.exitCode === undefined
        ? t("It stops shortly after it starts.")
        : t("It stops by itself with exit code {0}. Restarts so far: {1}.", [runtime.exitCode, runtime.restarts]);
  }
}
