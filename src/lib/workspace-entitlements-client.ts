export type PlanTier = "FREE" | "EDUCATION" | "PLUS" | "PRO" | "PREMIUM";

export type PlatformFeature =
  | "MONOLITHIC_DEPLOYMENT"
  | "SINGLE_DATABASE_BASIC"
  | "AUTOMATED_BACKUP"
  | "DATABASE_CLUSTER"
  | "MICROSERVICE_ROUTING"
  | "ADVANCED_ANALYTICS"
  | "MULTI_DOMAIN_ROUTING"
  | "AUTOMATED_ALERTING"
  | "CUSTOM_STORAGE"
  | "PRIORITY_SUPPORT"
  | "DEDICATED_ACCOUNT_MANAGER";

export type WorkspaceEntitlements = {
  planTier: PlanTier;
  subscriptionStatus: string | null;
  currentPeriodEnd: string | null;
  features: Record<PlatformFeature, boolean>;
};

export async function fetchWorkspaceEntitlements() {
  const response = await fetch("/api/workspaces/entitlements", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? String(payload.message)
        : "Could not load workspace plan access.";
    throw new Error(message);
  }

  return payload as WorkspaceEntitlements;
}

export function canUseFeature(
  entitlements: WorkspaceEntitlements | null | undefined,
  feature: PlatformFeature,
) {
  return Boolean(entitlements?.features?.[feature]);
}

export function featureRequiredPlanLabel(feature: PlatformFeature) {
  switch (feature) {
    case "AUTOMATED_BACKUP":
      return "Education or higher";
    case "DATABASE_CLUSTER":
      return "Plus or higher";
    case "MICROSERVICE_ROUTING":
    case "ADVANCED_ANALYTICS":
      return "Pro or higher";
    case "MULTI_DOMAIN_ROUTING":
    case "AUTOMATED_ALERTING":
    case "CUSTOM_STORAGE":
    case "PRIORITY_SUPPORT":
    case "DEDICATED_ACCOUNT_MANAGER":
      return "Pro or higher";
    case "MONOLITHIC_DEPLOYMENT":
    case "SINGLE_DATABASE_BASIC":
      return "Free";
  }
}
