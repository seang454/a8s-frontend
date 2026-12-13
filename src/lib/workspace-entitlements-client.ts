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

export type WorkspacePlanLimits = {
  allowedDeployments: string[];
  maxClusters: number;
  maxProjects: number;
  teamMembers: number;
  maxCustomDomains: number;
  backupRetentionDays: number;
  securityScansPerMonth: number;
  autoSecurityScan: boolean;
  cveReports: boolean;
  logRetentionDays: number;
  maxAlertRules: number;
  aiCopilotPromptsPerDay: number;
};

export type WorkspaceEntitlements = {
  planTier: PlanTier;
  subscriptionStatus: string | null;
  currentPeriodEnd: string | null;
  features: Record<PlatformFeature, boolean>;
  limits?: WorkspacePlanLimits;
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
    case "SINGLE_DATABASE_BASIC":
    case "AUTOMATED_BACKUP":
    case "MULTI_DOMAIN_ROUTING":
      return "Education or higher";
    case "MICROSERVICE_ROUTING":
    case "ADVANCED_ANALYTICS":
    case "PRIORITY_SUPPORT":
      return "Pro or higher";
    case "DATABASE_CLUSTER":
    case "CUSTOM_STORAGE":
    case "DEDICATED_ACCOUNT_MANAGER":
      return "Premium";
    case "MONOLITHIC_DEPLOYMENT":
    case "AUTOMATED_ALERTING":
      return "Free";
  }
}
