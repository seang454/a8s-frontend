export function normalizeDatabaseDeploymentQuotaErrorMessage(
  message: string | null | undefined,
) {
  const source = (message || "").trim();
  if (!source) {
    return null;
  }

  if (
    !/remaining namespace quota|workspace-quota|Requested (requests|limits)\.(cpu|memory)|requests\.storage/i.test(
      source,
    )
  ) {
    return null;
  }

  if (/limits\.cpu|requests\.cpu/i.test(source)) {
    return "This workspace doesn't have enough CPU left for that database size. Free resources, choose a smaller size, or increase the workspace quota.";
  }

  if (/limits\.memory|requests\.memory/i.test(source)) {
    return "This workspace doesn't have enough memory left for that database size. Free resources, choose a smaller size, or increase the workspace quota.";
  }

  if (/requests\.storage/i.test(source)) {
    return "This workspace doesn't have enough storage left for another database right now. Free storage or increase the workspace quota.";
  }

  return "You reached your workspace resource limit. You can't deploy another database right now.";
}
