import useSWR from "swr";
import { fetchJson } from "@/lib/app-runtime";

/** The same names as KnownProblems and ProjectDiagnosisService in the backend. */
export type ProblemOwner = "project" | "cluster" | "platform" | "unknown";

export type Diagnosis = {
  source: "build" | "app";
  buildNumber: number | null;
  stillOnline: boolean;
  problem: {
    id: string;
    title: string;
    values: string[];
    steps: string[];
    owner: ProblemOwner;
    action: "environment" | "new" | "redeploy" | null;
    evidence: string;
  };
};

/**
 * Null while it is looked up, when nothing is known to be wrong, and when the backend does not answer.
 * Without a deployment it is about the newest one.
 */
export function useDiagnosis(projectId: string, enabled: boolean, deployment?: string | null): Diagnosis | null {
  const { data } = useSWR<Partial<Diagnosis>>(
    enabled
      ? `/api/projects/live/${encodeURIComponent(projectId)}/diagnosis${deployment ? `?deployment=${encodeURIComponent(deployment)}` : ""}`
      : null,
    fetchJson,
    // What happened to an earlier build does not change any more
    { refreshInterval: deployment ? 0 : 30000, shouldRetryOnError: false },
  );
  return enabled && data?.problem ? (data as Diagnosis) : null;
}
