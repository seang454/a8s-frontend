export function formatRepoProviderLabel(value: string | null | undefined) {
  switch ((value || "").trim().toLowerCase()) {
    case "github":
      return "GitHub";
    case "gitlab":
      return "GitLab";
    default:
      return "Repository";
  }
}

export function normalizeStatusGroup(status: string) {
  const normalized = status.trim().toUpperCase();

  if (
    normalized === "FAILED" ||
    normalized === "ERROR" ||
    normalized === "UNHEALTHY"
  ) {
    return "failed" as const;
  }

  if (
    normalized === "DEPLOYED" ||
    normalized === "RUNNING" ||
    normalized === "READY" ||
    normalized === "HEALTHY" ||
    normalized === "ACTIVE"
  ) {
    return "ready" as const;
  }

  return "building" as const;
}