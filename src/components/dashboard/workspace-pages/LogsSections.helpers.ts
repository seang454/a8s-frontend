import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type { LiveProjectListItemRecord } from "@/types/live-project";
import type { NamespacePodRecord, ProjectLogOption, NamespaceLogEntry } from "./LogsSections.types";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function slugifyLogToken(value: string | null | undefined): string {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/g, "")
    .replace(/-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function sanitizeLogText(value: string, sensitiveTokens: Array<string | null | undefined> = []) {
  let sanitized = value
    .replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

  for (const token of sensitiveTokens) {
    const normalized = token?.trim();
    if (normalized && normalized.length > 2) {
      sanitized = sanitized.replace(new RegExp(escapeRegExp(normalized), "gi"), "[redacted]");
    }
  }

  return sanitized
    .replace(/(\/namespaces\/)[^/\s?]+/gi, "$1[redacted]")
    .replace(/\b(namespace\s*[:=]\s*)([^\s,;]+)/gi, "$1[redacted]")
    .replace(/\b(namespace\s+)([^\s,;]+)/gi, "$1[redacted]")
    .replace(/\s-n\s+([^\s]+)/g, " -n [redacted]")
    .replace(/\b((?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret)\s*[:=]\s*)([^\s,;]+)/gi, "$1[redacted]")
    .replace(/\b(Authorization:\s*(?:Bearer|Basic)\s+)([^\s]+)/gi, "$1[redacted]")
    .replace(/:\/\/([^:\s/@]+):([^@\s]+)@/g, "://[redacted]:[redacted]@");
}

export function isRunningPod(pod: NamespacePodRecord): boolean {
  return pod.phase?.toLowerCase() === "running";
}

export function isProblemPod(pod: NamespacePodRecord): boolean {
  const phase = pod.phase?.toLowerCase();
  return phase !== "running" && phase !== "succeeded";
}

export function projectKindLabel(project: LiveProjectListItemRecord): string {
  switch (project.kind) {
    case "database":
      return project.engine ? `${project.engine} database` : "Database";
    case "dbcluster":
      return project.engine ? `${project.engine} cluster` : "Database cluster";
    case "microservices":
      return "Microservices";
    default:
      return "Application";
  }
}

export function formatProjectOptionLabel(option: ProjectLogOption): string {
  const runningPods = option.pods.filter(isRunningPod).length;
  const podSummary =
    option.pods.length > 0
      ? `${runningPods}/${option.pods.length} pods`
      : "no runtime pods";
  return `${option.project.name} · ${projectKindLabel(option.project)} · ${podSummary}`;
}

export function projectMatchesNamespace(
  project: LiveProjectListItemRecord,
  namespace: string | null,
): boolean {
  if (!namespace || !project.namespace) {
    return true;
  }
  return project.namespace === namespace;
}

export function matchProjectPods(
  project: LiveProjectListItemRecord,
  pods: NamespacePodRecord[],
  databaseDeployments: DatabaseDeploymentRecord[],
): NamespacePodRecord[] {
  if (project.kind === "database") {
    const deploymentIds = new Set(project.databaseDeploymentIds);
    const projectDeployments = databaseDeployments.filter(
      (deployment) =>
        deploymentIds.has(deployment.id) ||
        deployment.projectName === project.name ||
        deployment.projectName === project.projectName,
    );

    // Strictly match the releaseName to prevent matching clone/other project pods or generic database/postgres terms
    const databaseCandidates = new Set(
      projectDeployments
        .flatMap((deployment) => [
          deployment.releaseName,
        ])
        .map(slugifyLogToken)
        .filter(Boolean),
    );

    // Fallback if no deployments found in state
    if (databaseCandidates.size === 0) {
      if (project.clusterReleaseName) databaseCandidates.add(slugifyLogToken(project.clusterReleaseName));
      else databaseCandidates.add(slugifyLogToken(project.name));
    }

    return pods.filter((pod) => {
      const podName = pod.name.toLowerCase();
      return Array.from(databaseCandidates).some(
        (candidate) =>
          podName === candidate ||
          podName.startsWith(`${candidate}-`) ||
          podName.includes(`-${candidate}-`),
      );
    });
  }

  const nameSlug = slugifyLogToken(project.name);
  const releaseNameSlug = slugifyLogToken(project.clusterReleaseName);
  const repoNameSlug = slugifyLogToken(project.repoFullName?.split("/").pop());
  const candidates = new Set(
    [
      releaseNameSlug,
      nameSlug,
      repoNameSlug,
    ].filter(Boolean),
  );

  return pods.filter((pod) => {
    const podName = pod.name.toLowerCase();
    return Array.from(candidates).some(
      (candidate) =>
        podName === candidate ||
        podName.startsWith(`${candidate}-`) ||
        podName.includes(`-${candidate}-`),
    );
  });
}

export function inferLogLevel(line: string): NamespaceLogEntry["level"] {
  const normalized = line.toLowerCase();
  if (
    normalized.includes("error") ||
    normalized.includes("exception") ||
    normalized.includes("failed") ||
    normalized.includes("refused") ||
    normalized.includes("fatal")
  ) {
    return "error";
  }

  if (
    normalized.includes("warn") ||
    normalized.includes("retry") ||
    normalized.includes("waiting") ||
    normalized.includes("back-off")
  ) {
    return "warn";
  }

  if (
    normalized.includes("ready") ||
    normalized.includes("started") ||
    normalized.includes("listening") ||
    normalized.includes("success") ||
    normalized.includes("healthy")
  ) {
    return "success";
  }

  return "info";
}

export function levelTone(level: NamespaceLogEntry["level"]): string {
  switch (level) {
    case "error":
      return "#fca5a5";
    case "warn":
      return "#fcd34d";
    case "success":
      return "#6ee7b7";
    default:
      return "#e2e8f0";
  }
}
