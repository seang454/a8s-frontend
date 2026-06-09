"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Blocks,
  Check,
  ChevronDown,
  HardDrive,
  Layers3,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";

import { useAppSelector } from "@/hooks/useAppSelector";
import {
  getDatabaseDeploymentPresetStorage,
  getDatabaseDeploymentSizeLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import {
  getClusterResourceProfile,
  getClusterResourceProfiles,
  getClusterResourceProfileSummary,
} from "@/lib/cluster-deployment-resources";
import { normalizeDatabaseDeploymentQuotaErrorMessage } from "@/lib/database-deployment-error-message";
import {
  DATABASE_ENGINE_OPTIONS,
  type DatabaseEngineCatalogEntry,
} from "@/lib/database-engine-catalog";
import {
  selectProjectSetupDatabaseSetup,
  selectProjectSetupProjectName,
} from "@/store/selectors/project-setup-selectors";
import {
  setProjectSetupDatabaseSetup,
  setProjectSetupProjectName,
  type DatabaseSetupState,
} from "@/store/slices/project-setup-slice";
import { selectDatabaseDeploymentProjectSlugs } from "@/store/selectors/database-deployments-selectors";
import { selectClusterDeploymentProjectSlugs } from "@/store/selectors/cluster-deployments-selectors";
import {
  canUseFeature,
  featureRequiredPlanLabel,
  type PlanTier,
} from "@/lib/workspace-entitlements-client";

import {
  collectDatabaseDeploymentProjectSlugs,
  createNewDatabaseDeployment,
  loadDatabaseDeployment,
  loadDatabaseDeployments,
} from "@/store/slices/database-deployments-slice";
import {
  collectClusterDeploymentProjectSlugs,
  createNewClusterDeployment,
  loadClusterDeployment,
  loadClusterDeployments,
} from "@/store/slices/cluster-deployments-slice";
import { borderRadius } from "@/styles/border";
import { getResponsiveTitleTypography, typography } from "@/styles/typography";
import { EnterpriseLogViewer, type EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";
import type {
  DatabaseDeployStatus,
  DatabaseDeploymentMode,
  DatabaseDeploymentRecord,
  DatabaseEngineId,
  DatabaseDeploymentSizeProfile,
  DatabaseDeploymentSizeSelection,
} from "@/types/database-deployment";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";

type DatabaseEngineOption = DatabaseEngineCatalogEntry;

type DatabaseDeploymentOption = {
  id: DatabaseDeploymentMode;
  label: string;
  description: string;
  helper: string;
  icon: typeof HardDrive;
  available?: boolean;
};

const deploymentSizeOptions: DatabaseDeploymentSizeProfile[] = [
  "small",
  "medium",
  "large",
];

type EngineFieldProfile = {
  databaseLabel: string;
  databasePlaceholder: string;
  databaseHelper: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  usernameHelper: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  passwordHelper: string;
};

type ConfigureFieldErrors = Partial<
  Record<
    | "projectName"
    | "databaseName"
    | "databaseUsername"
    | "databasePassword"
    | "version"
    | "sizeProfile",
    string
  >
>;

type RedisAclUserMode = DatabaseSetupState["redisAclUserMode"];

const configureErrorBorderColor =
  "color-mix(in srgb, #f87171 14%, var(--dashboard-border) 86%)";
const configureErrorTextColor =
  "color-mix(in srgb, #fca5a5 64%, var(--dashboard-muted-strong) 36%)";
const clusterDefaultTargetName = "k8s-cluster2";
const redisReservedAclUsers = new Set(["default", "readonly", "admin"]);
const redisDefaultAclPermissions = [
  "+@read",
  "+@write",
  "+@keyspace",
  "+@connection",
];
const redisReadonlyAclPermissions = ["+@read", "+@keyspace", "+@connection"];
const redisAdminAclPermissions = ["+@all"];
const redisAclUserTypeOptions: Array<{
  id: RedisAclUserMode;
  label: string;
}> = [
  { id: "default", label: "default - application user" },
  { id: "readonly", label: "readonly - view/debug only" },
  { id: "admin", label: "admin - full management" },
  { id: "custom", label: "Custom username" },
];
const redisAclPermissionOptions = [
  {
    value: "+@read",
    label: "Read",
    description: "GET, MGET, HGET, LRANGE, SCAN, and other read commands.",
  },
  {
    value: "+@write",
    label: "Write",
    description: "SET, DEL, HSET, LPUSH, and other data-changing commands.",
  },
  {
    value: "+@keyspace",
    label: "Keyspace",
    description: "Key lookup, expiry, and metadata commands.",
  },
  {
    value: "+@pubsub",
    label: "Pub/Sub",
    description: "Publish and subscribe commands.",
  },
  {
    value: "+@scripting",
    label: "Scripting",
    description: "Lua and function execution commands.",
  },
  {
    value: "+@transaction",
    label: "Transactions",
    description: "MULTI, EXEC, DISCARD, and WATCH commands.",
  },
  {
    value: "+@connection",
    label: "Connection",
    description: "AUTH, PING, SELECT, CLIENT, and connection commands.",
  },
  {
    value: "+@admin",
    label: "Admin",
    description: "Operational management commands.",
  },
  {
    value: "+@dangerous",
    label: "Dangerous",
    description: "High-risk commands such as FLUSH, CONFIG, and shutdown-style operations.",
  },
] as const;

function redisPermissionsForMode(mode: RedisAclUserMode) {
  switch (mode) {
    case "readonly":
      return redisReadonlyAclPermissions;
    case "admin":
      return redisAdminAclPermissions;
    case "default":
      return redisDefaultAclPermissions;
    case "custom":
      return redisDefaultAclPermissions;
  }
}

function redisUsernameForMode(mode: RedisAclUserMode, currentCustomUsername: string) {
  switch (mode) {
    case "default":
      return "default";
    case "readonly":
      return "readonly";
    case "admin":
      return "admin";
    case "custom":
      return redisReservedAclUsers.has(currentCustomUsername.trim().toLowerCase())
        ? ""
        : currentCustomUsername;
  }
}

function getClusterPortHint(engine: DatabaseEngineId) {
  switch (engine) {
    case "mysql":
      return "13306 external -> 3306 internal";
    case "mongodb":
      return "17017 external -> 27017 internal";
    case "redis":
      return "16379 external -> 6379 internal";
    case "cassandra":
      return "19042 external -> 9042 internal";
    case "postgresql":
    default:
      return "15432 external -> 5432 internal";
  }
}

function ValidationMessage({ message }: { message?: string | null }) {
  if (!message) return null;

  return (
    <span
      aria-live="polite"
      style={{
        ...typography.caption,
        fontSize: 12,
        lineHeight: 1.25,
        color: configureErrorTextColor,
        marginTop: 2,
      }}
    >
      {message}
    </span>
  );
}

function ConfigField({
  label,
  error,
  helper,
  children,
  className,
  style,
}: {
  label: string;
  error?: string;
  helper?: string;
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`grid gap-2.5 ${className || ""}`} style={style}>
      <span style={fieldLabelStyle}>{label}</span>
      <div className="grid gap-2">
        {children}
        <ValidationMessage message={error} />
        {helper && !error ? (
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {helper}
          </span>
        ) : null}
      </div>
    </div>
  );
}

const engineFieldProfiles: Record<DatabaseEngineId, EngineFieldProfile> = {
  mongodb: {
    databaseLabel: "Database name",
    databasePlaceholder: "appdb",
    databaseHelper: "Letters, numbers, and underscores. Starts with a letter.",
    usernameLabel: "Admin username",
    usernamePlaceholder: "databaseAdmin",
    usernameHelper: "MongoDB database admin user for this cluster.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper: "Used for the generated application user.",
  },
  postgresql: {
    databaseLabel: "Database name",
    databasePlaceholder: "appdb",
    databaseHelper: "Letters, numbers, and underscores. Starts with a letter.",
    usernameLabel: "Username",
    usernamePlaceholder: "app_user",
    usernameHelper: "PostgreSQL role for your application connection.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper: "Used for the PostgreSQL role.",
  },
  mysql: {
    databaseLabel: "Database name",
    databasePlaceholder: "appdb",
    databaseHelper: "Letters, numbers, and underscores. Starts with a letter.",
    usernameLabel: "Username",
    usernamePlaceholder: "app_user",
    usernameHelper: "MySQL user created for this database.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper: "Used for the MySQL application user.",
  },
  redis: {
    databaseLabel: "Database index",
    databasePlaceholder: "0",
    databaseHelper: "Redis logical database number from 0 to 15.",
    usernameLabel: "ACL username",
    usernamePlaceholder: "default",
    usernameHelper: "Use `default` or a custom ACL username.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper: "Used for Redis ACL authentication.",
  },
  cassandra: {
    databaseLabel: "Keyspace name",
    databasePlaceholder: "app_keyspace",
    databaseHelper: "Letters, numbers, and underscores. Starts with a letter.",
    usernameLabel: "Role name",
    usernamePlaceholder: "app_user",
    usernameHelper: "Cassandra role created for your app.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper: "Used for the Cassandra login role.",
  },
  oracle: {
    databaseLabel: "Database name",
    databasePlaceholder: "APPDB",
    databaseHelper:
      "Oracle names are stored uppercase and must start with a letter.",
    usernameLabel: "App user",
    usernamePlaceholder: "APPUSER",
    usernameHelper: "Oracle user/schema name. Stored uppercase automatically.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper: "Use a strong password for the Oracle app user.",
  },
  sqlserver: {
    databaseLabel: "Database name",
    databasePlaceholder: "AppDb",
    databaseHelper: "Letters, numbers, and underscores. Starts with a letter.",
    usernameLabel: "Login name",
    usernamePlaceholder: "app_user",
    usernameHelper: "SQL Server login and database user.",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    passwordHelper:
      "At least 8 characters and 3 of 4 groups: uppercase, lowercase, digits, symbols.",
  },
};

function isLetterIdentifier(value: string) {
  return /^[A-Za-z][A-Za-z0-9_]*$/.test(value);
}

function isRedisAclUsername(value: string) {
  return isLetterIdentifier(value);
}

function isSqlServerCompatiblePassword(value: string) {
  if (value.trim().length < 8) {
    return false;
  }

  let groups = 0;
  if (/[A-Z]/.test(value)) {
    groups += 1;
  }
  if (/[a-z]/.test(value)) {
    groups += 1;
  }
  if (/[0-9]/.test(value)) {
    groups += 1;
  }
  if (/[^A-Za-z0-9]/.test(value)) {
    groups += 1;
  }

  return groups >= 3;
}

function requiresClusterDatabaseIdentity(
  engine: DatabaseEngineId,
  deploymentMode: DatabaseDeploymentMode,
) {
  return (
    deploymentMode !== "cluster" ||
    ["postgresql", "mysql", "mongodb", "redis", "cassandra"].includes(engine)
  );
}

function getActiveEngineFieldProfile(
  engine: DatabaseEngineId,
  deploymentMode: DatabaseDeploymentMode,
) {
  const baseProfile = engineFieldProfiles[engine];
  if (deploymentMode === "cluster" && engine === "postgresql") {
    return {
      ...baseProfile,
      databaseLabel: "Bootstrap database",
      databasePlaceholder: "appdb",
      databaseHelper: "Created when the PostgreSQL cluster initializes.",
      usernameLabel: "Bootstrap owner",
      usernamePlaceholder: "app_postgres",
      usernameHelper: "Primary PostgreSQL owner created during bootstrap.",
      passwordHelper: "Used for the PostgreSQL cluster bootstrap secret.",
    } satisfies EngineFieldProfile;
  }

  return baseProfile;
}

function validateConfigureFields({
  engine,
  deploymentMode,
  projectName,
  databaseName,
  databaseUsername,
  redisAclUserMode,
  databasePassword,
  version,
  sizeProfile,
}: {
  engine: DatabaseEngineId;
  deploymentMode: DatabaseDeploymentMode;
  projectName: string;
  databaseName: string;
  databaseUsername: string;
  redisAclUserMode: RedisAclUserMode;
  databasePassword: string;
  version: string;
  sizeProfile: DatabaseDeploymentSizeSelection;
}): ConfigureFieldErrors {
  const errors: ConfigureFieldErrors = {};
  const trimmedProjectName = projectName.trim();
  const trimmedDatabaseName = databaseName.trim();
  const trimmedUsername = databaseUsername.trim();
  const requireIdentity = requiresClusterDatabaseIdentity(
    engine,
    deploymentMode,
  );

  if (trimmedProjectName.length === 0) {
    errors.projectName = "Project name required.";
  }

  if (requireIdentity && trimmedDatabaseName.length === 0) {
    errors.databaseName = "Required.";
  }

  if (requireIdentity && trimmedUsername.length === 0) {
    errors.databaseUsername = "Required.";
  }

  if (version.trim().length === 0) {
    errors.version = "Pick a version.";
  }

  if (databasePassword.trim().length === 0) {
    errors.databasePassword = "Password required.";
  }

  if (sizeProfile.trim().length === 0) {
    errors.sizeProfile = "Pick a size.";
  }

  if (
    errors.databaseName ||
    errors.databaseUsername ||
    errors.databasePassword
  ) {
    return errors;
  }

  if (!requireIdentity) {
    return errors;
  }

  switch (engine) {
    case "postgresql":
    case "mysql":
    case "mongodb": {
      if (!isLetterIdentifier(trimmedDatabaseName)) {
        errors.databaseName =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedDatabaseName.length > 63) {
        errors.databaseName = "Max 63 characters.";
      }

      if (!isLetterIdentifier(trimmedUsername)) {
        errors.databaseUsername =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedUsername.length > 32) {
        errors.databaseUsername = "Max 32 characters.";
      }
      break;
    }
    case "cassandra": {
      if (!isLetterIdentifier(trimmedDatabaseName)) {
        errors.databaseName =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedDatabaseName.length > 32) {
        errors.databaseName = "Max 32 characters.";
      }

      if (!isLetterIdentifier(trimmedUsername)) {
        errors.databaseUsername =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedUsername.length > 32) {
        errors.databaseUsername = "Max 32 characters.";
      }
      break;
    }
    case "oracle": {
      if (!isLetterIdentifier(trimmedDatabaseName)) {
        errors.databaseName =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedDatabaseName.length > 30) {
        errors.databaseName = "Max 30 characters.";
      }

      if (!isLetterIdentifier(trimmedUsername)) {
        errors.databaseUsername =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedUsername.length > 30) {
        errors.databaseUsername = "Max 30 characters.";
      }
      break;
    }
    case "sqlserver": {
      if (!isLetterIdentifier(trimmedDatabaseName)) {
        errors.databaseName =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedDatabaseName.length > 64) {
        errors.databaseName = "Max 64 characters.";
      }

      if (!isLetterIdentifier(trimmedUsername)) {
        errors.databaseUsername =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedUsername.length > 32) {
        errors.databaseUsername = "Max 32 characters.";
      }
      break;
    }
    case "redis": {
      if (!/^\d+$/.test(trimmedDatabaseName)) {
        errors.databaseName = "Use a number from 0 to 15.";
      } else {
        const databaseIndex = Number.parseInt(trimmedDatabaseName, 10);
        if (
          Number.isNaN(databaseIndex) ||
          databaseIndex < 0 ||
          databaseIndex > 15
        ) {
          errors.databaseName = "Use a number from 0 to 15.";
        }
      }

      if (!isRedisAclUsername(trimmedUsername)) {
        errors.databaseUsername = "Use letters, numbers, _.";
      } else if (
        redisAclUserMode === "custom" &&
        redisReservedAclUsers.has(trimmedUsername.toLowerCase())
      ) {
        errors.databaseUsername = "Custom user cannot be default, readonly, or admin.";
      } else if (trimmedUsername.length > 32) {
        errors.databaseUsername = "Max 32 characters.";
      }
      break;
    }
  }

  if (engine === "sqlserver") {
    if (!isSqlServerCompatiblePassword(databasePassword)) {
      errors.databasePassword =
        "Use 8+ chars with 3 of: upper, lower, number, symbol.";
    }
  }

  return errors;
}

function buildSuggestedUsername(projectName: string) {
  const normalized = projectName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");

  const candidate = normalized.length > 0 ? `app_${normalized}` : "app_user";
  return candidate.slice(0, 32);
}

function parseDeploymentLogLines(statusLog: string | null | undefined) {
  if (!statusLog) {
    return [];
  }

  return statusLog
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0);
}

function timestampDeploymentLogLine(message: string) {
  return `[${new Date().toLocaleTimeString()}] ${message}`;
}

function appendUniqueDeploymentLogLines(
  currentLog: string | null | undefined,
  nextLines: Array<string | null | undefined>,
) {
  const lines = parseDeploymentLogLines(currentLog);
  const normalizeLine = (line: string) =>
    line.replace(/^\[[^\]]+\]\s*/, "").trim();
  const seen = new Set(lines.map(normalizeLine));

  for (const line of nextLines) {
    const trimmedLine = line?.trim();
    const lineKey = trimmedLine ? normalizeLine(trimmedLine) : "";
    if (!trimmedLine || seen.has(lineKey)) {
      continue;
    }

    lines.push(trimmedLine);
    seen.add(lineKey);
  }

  return lines.join("\n");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildClusterDeploymentLogUpdate(previous: any | null | undefined, next: any) {
  const nextStatus = typeof next?.status === "string" ? next.status : null;
  const readyPods =
    typeof next?.readyPods === "number" ? next.readyPods : null;
  const totalPods =
    typeof next?.totalPods === "number" ? next.totalPods : null;
  const readinessLine =
    readyPods !== null && totalPods !== null
      ? `Kubernetes readiness: ${readyPods}/${totalPods} database pods are Running/Ready.`
      : null;

  return {
    ...(previous && typeof previous === "object" ? previous : {}),
    ...(next && typeof next === "object" ? next : {}),
    statusLog: appendUniqueDeploymentLogLines(
      previous?.statusLog,
      [
        next?.stdout ? timestampDeploymentLogLine(next.stdout) : null,
        next?.stderr ? timestampDeploymentLogLine(next.stderr) : null,
        nextStatus ? timestampDeploymentLogLine(`Cluster status: ${nextStatus}`) : null,
        next?.statusMessage ? timestampDeploymentLogLine(next.statusMessage) : null,
        readinessLine ? timestampDeploymentLogLine(readinessLine) : null,
      ],
    ),
  };
}

function extractSseDeploymentLogLine(
  eventName: string,
  eventData: string | null | undefined,
) {
  if (!eventData) {
    return null;
  }

  try {
    const payload = JSON.parse(eventData) as Record<string, unknown>;
    if (eventName === "deployment-event") {
      const reason = typeof payload.reason === "string" ? payload.reason : "Event";
      const message = typeof payload.message === "string" ? payload.message : "";
      return message ? `[${reason}] ${message}` : null;
    }

    if (eventName === "pod-log") {
      const pod = typeof payload.pod === "string" ? payload.pod : "pod";
      const content = typeof payload.content === "string" ? payload.content : "";
      return content ? `${pod}: ${content}` : null;
    }

    if (eventName === "console-log") {
      const content = typeof payload.content === "string" ? payload.content : "";
      return content || null;
    }
  } catch {
    return eventData.trim();
  }

  return null;
}

function isClusterDeploymentStreamSuccessLine(line: string | null | undefined) {
  const normalizedLine = line?.trim() ?? "";
  if (!normalizedLine) {
    return false;
  }

  if (normalizedLine.includes("Deployment stream completed.")) {
    return true;
  }

  const readinessMatch = normalizedLine.match(
    /Release pod readiness:\s*(\d+)\/(\d+)\s+ready,\s*(\d+)\/(\d+)\s+running/i,
  );
  if (!readinessMatch) {
    return false;
  }

  const [, readyPods, totalReadyPods, runningPods, totalRunningPods] =
    readinessMatch.map(Number);
  return (
    totalReadyPods > 0 &&
    readyPods === totalReadyPods &&
    runningPods === totalRunningPods &&
    totalReadyPods === totalRunningPods
  );
}

function classifyLogLine(line: string) {
  const lowered = line.toLowerCase();

  // FailedScheduling is usually transient while PVCs are being created/bound.
  if (lowered.includes("failedscheduling")) {
    return "warn";
  }

  if (
    lowered.includes(" error ") ||
    lowered.startsWith("error") ||
    lowered.includes(" failed") ||
    lowered.includes("exception")
  ) {
    return "error";
  }

  if (lowered.includes(" warn ") || lowered.startsWith("warn")) {
    return "warn";
  }

  if (
    lowered.includes(" success") ||
    lowered.includes(" completed") ||
    lowered.includes(" finished") ||
    lowered.includes("ready")
  ) {
    return "success";
  }

  if (lowered.includes("stage") || lowered.includes("[pipeline]")) {
    return "stage";
  }

  return "default";
}

function mapDeploymentLogKindToLevel(kind: ReturnType<typeof classifyLogLine>): EnterpriseLogEntry["level"] {
  switch (kind) {
    case "error":
      return "error";
    case "warn":
      return "warn";
    case "success":
      return "success";
    default:
      return "info";
  }
}

function toEnterpriseDeploymentLogEntries(lines: string[]): EnterpriseLogEntry[] {
  const fallbackTimestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return lines.map((line, index) => {
    const timestampMatch = line.match(/^(\[[^\]]+\])\s*(.*)$/);
    const timestamp = timestampMatch?.[1]?.replace(/^\[|\]$/g, "") || fallbackTimestamp;
    const message = sanitizeLogText(timestampMatch?.[2] ?? line);

    return {
      id: `database-setup-deploy-${index}-${message}`,
      timestamp,
      level: mapDeploymentLogKindToLevel(classifyLogLine(message)),
      message,
    };
  });
}

const databaseEngineOptions: DatabaseEngineOption[] = DATABASE_ENGINE_OPTIONS;
const clusterSupportedEngineIds = new Set<DatabaseEngineId>([
  "mongodb",
  "postgresql",
  "mysql",
  "redis",
  "cassandra",
]);
const plusClusterEngineIds = new Set<DatabaseEngineId>(["postgresql"]);

function canUseAllClusterEngines(planTier: PlanTier | null | undefined) {
  return planTier === "PRO" || planTier === "PREMIUM";
}

function canUseClusterEngine(
  engine: DatabaseEngineId,
  planTier: PlanTier | null | undefined,
) {
  if (!clusterSupportedEngineIds.has(engine)) {
    return false;
  }
  return canUseAllClusterEngines(planTier) || plusClusterEngineIds.has(engine);
}

const deploymentModeOptions: DatabaseDeploymentOption[] = [
  {
    id: "single-instance",
    label: "Single instance",
    description: "Dev & staging use. One pod, one PVC.",
    helper: "Simple, lower-cost footprint for smaller environments.",
    icon: HardDrive,
    available: true,
  },
  {
    id: "cluster",
    label: "Cluster",
    description: "HA with primary replicas and auto-failover.",
    helper: "Best for resilient production-grade database setups.",
    icon: Blocks,
    available: true,
  },
];

const stepItems = [
  { number: 1, label: "Type" },
  { number: 2, label: "Database" },
  { number: 3, label: "Configure" },
  { number: 4, label: "Review" },
] as const;

const controlSurfaceStyle: CSSProperties = {
  minHeight: 52,
  width: "100%",
  padding: "0 14px",
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
  color: "var(--dashboard-text)",
  outline: "none",
  boxSizing: "border-box",
  ...typography.body,
};

const fieldLabelStyle: CSSProperties = {
  ...typography.caption,
  color: "var(--dashboard-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
};

function StepRail({ currentStep }: { currentStep: number }) {
  return (
    <div
      className="flex w-full flex-wrap items-center justify-center gap-y-3"
      style={{
        columnGap: 0,
      }}
    >
      {stepItems.map((step, index) => {
        const isComplete = step.number < currentStep;
        const isCurrent = step.number === currentStep;
        const isUpcoming = step.number > currentStep;

        return (
          <div
            key={step.number}
            className="flex items-center"
            style={{
              minWidth: "fit-content",
            }}
          >
            <div
              className="grid gap-2 justify-items-center"
              style={{
                minWidth: 74,
              }}
            >
              <span
                className="inline-flex items-center justify-center transition-all duration-300"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: borderRadius.circle,
                  border: `1px solid ${
                    isComplete
                      ? "rgba(16, 185, 129, 0.4)"
                      : isCurrent
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-border)"
                  }`,
                  background:
                    isComplete
                      ? "rgba(16, 185, 129, 0.1)"
                      : isCurrent
                        ? "var(--dashboard-accent-soft)"
                        : "transparent",
                  color:
                    isComplete
                      ? "#10b981"
                      : isCurrent
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-muted)",
                  ...typography.caption,
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                {isComplete ? <Check size={16} strokeWidth={3} /> : step.number}
              </span>
              <span
                style={{
                  ...typography.caption,
                  fontSize: 11,
                  fontWeight: isCurrent ? 700 : 500,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color:
                    isComplete
                      ? "#10b981"
                      : isCurrent
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-muted)",
                  opacity: isUpcoming ? 0.6 : 1,
                }}
              >
                {step.label}
              </span>
            </div>

            {index < stepItems.length - 1 ? (
              <span
                aria-hidden="true"
                style={{
                  width: 60,
                  height: 1,
                  margin: "0 -8px 24px",
                  background: isComplete ? "#10b981" : "var(--dashboard-border)",
                  opacity: isComplete ? 0.4 : 0.2,
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function EngineBadge({
  engine,
  size = "regular",
}: {
  engine: DatabaseEngineOption;
  size?: "regular" | "large";
}) {
  const dimension = size === "large" ? 44 : 38;
  const logoSrc = resolveDatabaseEngineLogoSrc(engine.id);

  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center"
      style={{
        width: dimension,
        height: dimension,
        borderRadius: borderRadius.lg,
        background: `color-mix(in srgb, ${engine.accent} 18%, var(--dashboard-panel) 82%)`,
        border: `1px solid color-mix(in srgb, ${engine.accent} 42%, var(--dashboard-border) 58%)`,
        color: engine.accent,
        ...typography.caption,
        fontWeight: 800,
        letterSpacing: "0.06em",
        overflow: "hidden",
      }}
    >
      {logoSrc ? (
        <Image
          src={logoSrc}
          alt=""
          width={size === "large" ? 24 : 20}
          height={size === "large" ? 24 : 20}
          style={{
            width: size === "large" ? 24 : 20,
            height: size === "large" ? 24 : 20,
            objectFit: "contain",
          }}
        />
      ) : (
        engine.shortLabel
      )}
    </span>
  );
}

function DatabaseSelectionCard({
  option,
  selected,
  disabled,
  onSelect,
}: {
  option: DatabaseDeploymentOption;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const Icon = option.icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className="grid gap-3 text-left"
      style={{
        width: "100%",
        padding: "15px 15px 14px",
        borderRadius: borderRadius.lg,
        border: `1px solid ${
          selected
            ? "color-mix(in srgb, var(--dashboard-accent) 38%, var(--dashboard-border) 62%)"
            : "var(--dashboard-border)"
        }`,
        background: selected
          ? "color-mix(in srgb, var(--dashboard-accent-soft) 55%, var(--dashboard-panel) 45%)"
          : "var(--dashboard-panel)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.58 : 1,
        transition: "border-color 160ms ease, background-color 160ms ease",
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 40,
            height: 40,
            borderRadius: borderRadius.lg,
            border: `1px solid ${
              selected
                ? "color-mix(in srgb, var(--dashboard-accent) 28%, transparent)"
                : "var(--dashboard-border)"
            }`,
            background: selected
              ? "var(--dashboard-accent-soft)"
              : "var(--dashboard-panel)",
            color: selected
              ? "var(--dashboard-accent)"
              : "var(--dashboard-muted-strong)",
            flexShrink: 0,
          }}
        >
          <Icon size={18} />
        </span>

        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              {option.label}
            </span>

            {selected ? (
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: borderRadius.circle,
                  background: "var(--dashboard-accent)",
                  color: "#fff7ed",
                  flexShrink: 0,
                }}
              >
                <Check size={12} />
              </span>
            ) : disabled ? (
              <span
                className="inline-flex items-center justify-center"
                style={{
                  minHeight: 20,
                  padding: "0 8px",
                  borderRadius: borderRadius.pill,
                  background: "var(--dashboard-panel)",
                  border: "1px solid var(--dashboard-border)",
                  color: "var(--dashboard-muted)",
                  ...typography.caption,
                }}
              >
                Unavailable
              </span>
            ) : null}
          </div>

          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {option.description}
          </span>
        </div>
      </div>

      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
        }}
      >
        {option.helper}
      </span>
    </button>
  );
}

function DatabaseStagePanel({
  engine,
  onEngineChange,
  deploymentMode,
  onDeploymentModeChange,
  clusterUnlocked,
  planTier,
  onContinue,
}: {
  engine: DatabaseEngineId;
  onEngineChange: (value: DatabaseEngineId) => void;
  deploymentMode: DatabaseDeploymentMode;
  onDeploymentModeChange: (value: DatabaseDeploymentMode) => void;
  clusterUnlocked: boolean;
  planTier: PlanTier | null | undefined;
  onContinue: () => void;
}) {
  const engineOptions = databaseEngineOptions.map((option) =>
    deploymentMode === "cluster" && !canUseClusterEngine(option.id, planTier)
      ? { ...option, available: false }
      : option,
  );
  const selectedEngine =
    engineOptions.find((option) => option.id === engine) ?? engineOptions[0];
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [hoveredEngineOption, setHoveredEngineOption] =
    useState<DatabaseEngineId | null>(null);
  const engineMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!engineMenuOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!engineMenuRef.current?.contains(event.target as Node)) {
        setEngineMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [engineMenuOpen]);

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          Choose your database
        </h2>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          Select a database engine and deployment mode. Each deploy becomes a
          new version under the same project.
        </p>
      </div>

      <div className="grid gap-3.5">
        <span style={fieldLabelStyle}>Engine</span>

        <div className="grid gap-2.5">
          <div className="relative" ref={engineMenuRef}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={engineMenuOpen}
              onClick={() => setEngineMenuOpen((current) => !current)}
              className="relative flex w-full items-center gap-3 text-left"
              style={{
                ...controlSurfaceStyle,
                minHeight: 50,
                paddingLeft: 12,
                paddingRight: 42,
                borderRadius: borderRadius.lg,
                border: engineMenuOpen
                  ? `1px solid color-mix(in srgb, ${selectedEngine.accent} 34%, var(--dashboard-border) 66%)`
                  : `1px solid color-mix(in srgb, ${selectedEngine.accent} 18%, var(--dashboard-border) 82%)`,
                background: engineMenuOpen
                  ? `color-mix(in srgb, ${selectedEngine.accent} 8%, var(--dashboard-panel) 92%)`
                  : "var(--dashboard-panel)",
                boxShadow: engineMenuOpen
                  ? `0 0 0 3px color-mix(in srgb, ${selectedEngine.accent} 10%, transparent)`
                  : "none",
              }}
            >
              <EngineBadge engine={selectedEngine} size="regular" />
              <span
                aria-hidden="true"
                style={{
                  width: 1,
                  height: 24,
                  background: "var(--dashboard-border)",
                  flexShrink: 0,
                }}
              />
              <span className="grid min-w-0 gap-0.5">
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                    fontSize: 15,
                    lineHeight: 1.05,
                  }}
                >
                  {selectedEngine.label}
                </span>
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  {selectedEngine.versions.join(" / ")}
                </span>
              </span>

              <span
                className="pointer-events-none absolute right-2.5 top-1/2 inline-flex h-5.5 w-5.5 -translate-y-1/2 items-center justify-center rounded-full border"
                style={{
                  borderColor: "var(--dashboard-border)",
                  background: "var(--dashboard-panel-soft)",
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                <ChevronDown size={13} strokeWidth={2.25} />
              </span>
            </button>

            {engineMenuOpen ? (
              <div
                role="listbox"
                aria-label="Database engine"
                className="absolute top-[calc(100%+8px)] z-20 grid w-full gap-2 border p-2.5"
                style={{
                  borderRadius: borderRadius.lg,
                  borderColor: "var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  boxShadow: "0 14px 28px var(--dashboard-shadow)",
                  maxHeight: 262,
                  overflowY: "auto",
                  scrollbarGutter: "stable",
                }}
              >
                {engineOptions
                  .filter((option) => option.id !== engine)
                  .map((option) => {
                    const active = option.id === engine;
                    const hovered = hoveredEngineOption === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        disabled={option.available === false}
                        onMouseEnter={() => setHoveredEngineOption(option.id)}
                        onMouseLeave={() => setHoveredEngineOption(null)}
                        onClick={() => {
                          if (option.available === false) {
                            return;
                          }
                          onEngineChange(option.id);
                          setEngineMenuOpen(false);
                        }}
                        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border px-3 py-2.5 text-left"
                        style={{
                          borderRadius: borderRadius.lg,
                          opacity: option.available === false ? 0.52 : 1,
                          cursor:
                            option.available === false
                              ? "not-allowed"
                              : "pointer",
                          borderColor: active
                            ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                            : hovered
                              ? "color-mix(in srgb, var(--dashboard-border) 82%, white 18%)"
                              : "transparent",
                          background: active
                            ? "var(--dashboard-accent-soft)"
                            : hovered
                              ? "var(--dashboard-panel-soft)"
                              : "transparent",
                        }}
                      >
                        <EngineBadge engine={option} size="regular" />
                        <div className="grid min-w-0 gap-0.75">
                          <span
                            style={{
                              ...typography.bodyStrong,
                              color: "var(--dashboard-text)",
                              fontSize: 14,
                              lineHeight: 1.1,
                            }}
                          >
                            {option.label}
                          </span>
                          <span
                            style={{
                              ...typography.bodySm,
                              color: "var(--dashboard-muted)",
                              fontSize: 12,
                            }}
                          >
                            {option.description}
                          </span>
                        </div>
                        {active ? (
                          <span
                            className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full border"
                            style={{
                              borderColor:
                                "color-mix(in srgb, var(--dashboard-accent) 26%, transparent)",
                              background: "var(--dashboard-panel)",
                              color: "var(--dashboard-accent)",
                            }}
                          >
                            <Check size={13} strokeWidth={2.4} />
                          </span>
                        ) : option.available === false ? (
                          <span
                            className="inline-flex items-center justify-center rounded-full border px-2"
                            style={{
                              minHeight: 24,
                              borderColor: "var(--dashboard-border)",
                              color: "var(--dashboard-muted)",
                              ...typography.caption,
                            }}
                          >
                            Not supported
                          </span>
                        ) : (
                          <span />
                        )}
                      </button>
                    );
                  })}
              </div>
            ) : null}
          </div>

          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            {selectedEngine.description}
          </p>
        </div>
      </div>

      <div className="grid gap-3.5">
        <span style={fieldLabelStyle}>Deployment mode</span>

        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
          }}
        >
          {deploymentModeOptions.map((option) => {
            const locked = option.id === "cluster" && !clusterUnlocked;
            return (
              <DatabaseSelectionCard
                key={option.id}
                option={{
                  ...option,
                  helper: locked
                    ? `Available on ${featureRequiredPlanLabel("DATABASE_CLUSTER")}.`
                    : option.helper,
                }}
                selected={option.id === deploymentMode}
                disabled={locked}
                onSelect={() => {
                  if (!locked) {
                    onDeploymentModeChange(option.id);
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      <div
        className="flex flex-wrap items-start gap-3"
        style={{
          padding: "2px 2px 0",
        }}
      >
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 34,
            height: 34,
            borderRadius: borderRadius.circle,
            background:
              "color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent)",
            color: "var(--dashboard-accent)",
            flexShrink: 0,
          }}
        >
          <Layers3 size={16} />
        </span>

        <div className="grid gap-1">
          <span
            style={{
              ...typography.bodyStrong,
              color: "var(--dashboard-text)",
            }}
          >
            Project-based deployments
          </span>
          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            {selectedEngine.label} stays grouped under one project, while each
            deploy becomes a separate version with its own release and port.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="inline-flex min-h-13 items-center justify-center gap-2 border-0"
        style={{
          width: "100%",
          minHeight: 48,
          borderRadius: borderRadius.lg,
          color: "#fff7ed",
          backgroundImage:
            "linear-gradient(135deg, var(--primary), var(--secondary))",
          boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
          cursor: "pointer",
          ...typography.button,
          fontWeight: 700,
        }}
      >
        Continue
      </button>
    </div>
  );
}

function ConfigureStagePanel({
  engine,
  deploymentMode,
  projectName,
  duplicateProjectName,
  duplicateProjectHref,
  isCheckingProjectNames,
  onProjectNameChange,
  databaseName,
  onDatabaseNameChange,
  databaseUsername,
  onDatabaseUsernameChange,
  redisAclUserMode,
  onRedisAclUserModeChange,
  redisAclPermissions,
  onRedisAclPermissionsChange,
  redisFollowersEnabled,
  onRedisFollowersEnabledChange,
  databasePassword,
  onDatabasePasswordChange,
  version,
  onVersionChange,
  sizeProfile,
  onSizeProfileChange,
  onBack,
  onContinue,
}: {
  engine: DatabaseEngineId;
  deploymentMode: DatabaseDeploymentMode;
  projectName: string;
  duplicateProjectName: boolean;
  duplicateProjectHref: string | null;
  isCheckingProjectNames: boolean;
  onProjectNameChange: (value: string) => void;
  databaseName: string;
  onDatabaseNameChange: (value: string) => void;
  databaseUsername: string;
  onDatabaseUsernameChange: (value: string) => void;
  redisAclUserMode: RedisAclUserMode;
  onRedisAclUserModeChange: (value: RedisAclUserMode) => void;
  redisAclPermissions: string[];
  onRedisAclPermissionsChange: (value: string[]) => void;
  redisFollowersEnabled: boolean;
  onRedisFollowersEnabledChange: (value: boolean) => void;
  databasePassword: string;
  onDatabasePasswordChange: (value: string) => void;
  version: string;
  onVersionChange: (value: string) => void;
  sizeProfile: DatabaseDeploymentSizeSelection;
  onSizeProfileChange: (value: DatabaseDeploymentSizeProfile) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const selectedEngine =
    databaseEngineOptions.find((option) => option.id === engine) ??
    databaseEngineOptions[0];
  const fieldProfile = getActiveEngineFieldProfile(engine, deploymentMode);

  const selectedMode =
    deploymentModeOptions.find((option) => option.id === deploymentMode) ??
    deploymentModeOptions[1];

  const [versionMenuOpen, setVersionMenuOpen] = useState(false);

  const versionMenuRef = useRef<HTMLDivElement | null>(null);
  const [redisAclUserMenuOpen, setRedisAclUserMenuOpen] = useState(false);
  const redisAclUserMenuRef = useRef<HTMLDivElement | null>(null);
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const sizeMenuRef = useRef<HTMLDivElement | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const fieldErrors = validateConfigureFields({
    engine,
    deploymentMode,
    projectName,
    databaseName,
    databaseUsername,
    redisAclUserMode,
    databasePassword,
    version,
    sizeProfile,
  });
  const visibleFieldErrors = showValidation ? fieldErrors : {};
  const requireIdentity = requiresClusterDatabaseIdentity(
    engine,
    deploymentMode,
  );

  const canContinue =
    Object.keys(fieldErrors).length === 0 && !duplicateProjectName;

  const selectedSizeOption = sizeProfile === "" ? null : sizeProfile;
  const selectedRedisAclUserType =
    redisAclUserTypeOptions.find((option) => option.id === redisAclUserMode) ??
    redisAclUserTypeOptions[0];
  const clusterResourceOptions =
    deploymentMode === "cluster" ? getClusterResourceProfiles(engine) : [];
  const selectedResourceSummary = selectedSizeOption
    ? deploymentMode === "cluster"
      ? getClusterResourceProfileSummary(engine, selectedSizeOption)
      : getDatabaseDeploymentPresetStorage(engine, selectedSizeOption)
    : "";

  useEffect(() => {
    if (!versionMenuOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!versionMenuRef.current?.contains(event.target as Node)) {
        setVersionMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [versionMenuOpen]);

  useEffect(() => {
    if (!redisAclUserMenuOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!redisAclUserMenuRef.current?.contains(event.target as Node)) {
        setRedisAclUserMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [redisAclUserMenuOpen]);

  useEffect(() => {
    if (!sizeMenuOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!sizeMenuRef.current?.contains(event.target as Node)) {
        setSizeMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [sizeMenuOpen]);

  const handleContinueClick = () => {
    setShowValidation(true);
    if (canContinue) {
      onContinue();
    }
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          Configure your database
        </h2>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {deploymentMode === "cluster"
            ? requireIdentity
              ? `Use the real ${selectedEngine.label} cluster bootstrap fields. Port and wildcard DNS are handled automatically.`
              : `This ${selectedEngine.label} cluster only needs a password here. Port and wildcard DNS are handled automatically.`
            : `Fields adapt automatically to ${selectedEngine.label}.`}
        </p>
      </div>

      <div
        className="grid gap-6 rounded-xl border border-(--dashboard-border)"
        style={{
          padding: "22px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 54%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <EngineBadge engine={selectedEngine} size="regular" />
            <div className="grid gap-0.5">
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
              >
                {selectedEngine.label}
              </span>
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                }}
              >
                {selectedMode.label}
              </span>
            </div>
          </div>
          {deploymentMode === "cluster" ? (
            <span
              className="inline-flex min-h-8 items-center justify-center"
              style={{
                padding: "0 14px",
                borderRadius: borderRadius.pill,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)",
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
                ...typography.caption,
                fontWeight: 800,
              }}
            >
              {getClusterPortHint(engine)}
            </span>
          ) : null}
        </div>

        <div
          className="grid gap-x-10 gap-y-6"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          }}
        >
          <ConfigField
            label="Project name"
            error={visibleFieldErrors.projectName}
            helper={
              isCheckingProjectNames
                ? "Checking existing project names..."
                : duplicateProjectName
                  ? undefined
                  : deploymentMode === "cluster"
                    ? "Spring uses this name to generate a short release name."
                    : "This becomes your main project label."
            }
          >
            <input
              type="text"
              aria-label="Project name"
              value={projectName}
              onChange={(event) => onProjectNameChange(event.target.value)}
              placeholder="Project name"
              style={{
                ...controlSurfaceStyle,
                borderColor:
                  duplicateProjectName || visibleFieldErrors.projectName
                    ? configureErrorBorderColor
                    : "var(--dashboard-border)",
              }}
            />
            {duplicateProjectName ? (
              <div className="grid gap-1 mt-0.5">
                <span
                  aria-live="polite"
                  style={{
                    ...typography.caption,
                    fontSize: 12,
                    lineHeight: 1.25,
                    color: configureErrorTextColor,
                  }}
                >
                  This project name already exists.
                </span>
                {duplicateProjectHref ? (
                  <Link
                    href={duplicateProjectHref}
                    className="no-underline hover:underline"
                    style={{
                      ...typography.caption,
                      fontSize: 12,
                      lineHeight: 1.25,
                      color: "var(--dashboard-accent)",
                    }}
                  >
                    Open the existing project →
                  </Link>
                ) : null}
              </div>
            ) : null}
          </ConfigField>

          {deploymentMode === "cluster" ? (
            <div
              className="md:col-span-2 rounded-2xl border"
              style={{
                padding: "16px 18px",
                borderColor: "var(--dashboard-border)",
                background:
                  "color-mix(in srgb, var(--dashboard-card) 76%, transparent)",
              }}
            >
              <p
                className="m-0 uppercase tracking-[0.22em]"
                style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
              >
                Public hostname
              </p>
              <p
                className="m-0 mt-2"
                style={{ ...typography.body, color: "var(--dashboard-text)" }}
              >
                Generated automatically from the project name and wildcard DNS.
              </p>
              <p
                className="m-0 mt-1"
                style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
              >
                Spring will create the cluster request without manual hostnames. The
                backend fills the wildcard-covered hostnames before GitOps and
                Traefik routing.
              </p>
            </div>
          ) : null}

          {requireIdentity ? (
            <>
              <ConfigField
                label={fieldProfile.databaseLabel}
                error={visibleFieldErrors.databaseName}
                helper={fieldProfile.databaseHelper}
              >
                <input
                  type="text"
                  value={databaseName}
                  onChange={(e) => onDatabaseNameChange(e.target.value)}
                  placeholder={fieldProfile.databasePlaceholder}
                  style={{
                    ...controlSurfaceStyle,
                    borderColor: visibleFieldErrors.databaseName
                      ? configureErrorBorderColor
                      : "var(--dashboard-border)",
                  }}
                />
              </ConfigField>

              {engine === "redis" ? (
                <div className="grid gap-3 md:col-span-2">
                  <div className="grid gap-4 md:grid-cols-2">
                    {deploymentMode === "cluster" ? (
                      <ConfigField
                        label="ACL user type"
                        helper="Use `default` for the application user, or choose a managed/debug/admin/custom ACL user."
                      >
                        <div className="relative" ref={redisAclUserMenuRef}>
                        <button
                          type="button"
                          onClick={() =>
                            setRedisAclUserMenuOpen((current) => !current)
                          }
                          className="relative flex w-full items-center justify-between gap-3 text-left"
                          style={{
                            ...controlSurfaceStyle,
                            border: redisAclUserMenuOpen
                              ? "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)"
                              : "1px solid var(--dashboard-border)",
                          }}
                        >
                          <span
                            style={{
                              ...typography.bodyStrong,
                              color: "var(--dashboard-text)",
                              fontSize: 15,
                            }}
                          >
                            {selectedRedisAclUserType.label}
                          </span>
                          <ChevronDown size={14} />
                        </button>
                        {redisAclUserMenuOpen ? (
                          <div
                            className="absolute top-[calc(100%+8px)] z-30 grid w-full gap-1 border p-2 shadow-2xl"
                            style={{
                              borderRadius: borderRadius.lg,
                              background: "var(--dashboard-panel)",
                              borderColor: "var(--dashboard-border)",
                            }}
                          >
                            {redisAclUserTypeOptions.map((option) => {
                              const selected = option.id === redisAclUserMode;

                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  onClick={() => {
                                    onRedisAclUserModeChange(option.id);
                                    onDatabaseUsernameChange(
                                      redisUsernameForMode(
                                        option.id,
                                        databaseUsername,
                                      ),
                                    );
                                    onRedisAclPermissionsChange(
                                      redisPermissionsForMode(option.id),
                                    );
                                    setRedisAclUserMenuOpen(false);
                                  }}
                                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
                                  style={{
                                    borderRadius: borderRadius.md,
                                    background: selected
                                      ? "var(--dashboard-accent-soft)"
                                      : "transparent",
                                    color: "var(--dashboard-text)",
                                  }}
                                  onMouseEnter={(event) => {
                                    if (!selected) {
                                      event.currentTarget.style.background =
                                        "var(--dashboard-panel-soft)";
                                    }
                                  }}
                                  onMouseLeave={(event) => {
                                    if (!selected) {
                                      event.currentTarget.style.background =
                                        "transparent";
                                    }
                                  }}
                                >
                                  <span
                                    style={{
                                      ...typography.bodyStrong,
                                      color: "var(--dashboard-text)",
                                      fontSize: 14,
                                    }}
                                  >
                                    {option.label}
                                  </span>
                                  {selected ? (
                                    <Check
                                      size={14}
                                      color="var(--dashboard-accent)"
                                    />
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    </ConfigField>
                    ) : null}

                    <ConfigField
                      label={fieldProfile.usernameLabel}
                      error={visibleFieldErrors.databaseUsername}
                      helper={
                        redisAclUserMode === "custom"
                          ? "Custom users cannot be default, readonly, or admin."
                          : fieldProfile.usernameHelper
                      }
                    >
                      <input
                        type="text"
                        value={databaseUsername}
                        readOnly={redisAclUserMode !== "custom"}
                        onChange={(e) => onDatabaseUsernameChange(e.target.value)}
                        placeholder={
                          redisAclUserMode === "custom"
                            ? "app_cache"
                            : fieldProfile.usernamePlaceholder
                        }
                        style={{
                          ...controlSurfaceStyle,
                          borderColor: visibleFieldErrors.databaseUsername
                            ? configureErrorBorderColor
                            : "var(--dashboard-border)",
                          opacity: redisAclUserMode === "custom" ? 1 : 0.82,
                        }}
                      />
                    </ConfigField>
                  </div>

                  {deploymentMode === "cluster" ? (
                    <div
                      className="grid gap-3 rounded-2xl border"
                    style={{
                      padding: "14px",
                      borderColor: "var(--dashboard-border)",
                      background:
                        "color-mix(in srgb, var(--dashboard-card) 70%, transparent)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="grid gap-1">
                        <span
                          className="uppercase tracking-[0.22em]"
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          ACL permissions
                        </span>
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          Applied to the selected Redis ACL user during cluster bootstrap.
                        </span>
                      </div>
                      {redisAclUserMode === "admin" ? (
                        <span
                          className="rounded-full px-3 py-1"
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-accent)",
                            background: "var(--dashboard-accent-soft)",
                          }}
                        >
                          +@all
                        </span>
                      ) : null}
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      {redisAclPermissionOptions.map((permission) => {
                        const checked =
                          redisAclUserMode === "admin" ||
                          redisAclPermissions.includes(permission.value);
                        const disabled = redisAclUserMode === "admin";

                        return (
                          <label
                            key={permission.value}
                            className="flex items-start gap-3 rounded-xl border"
                            style={{
                              padding: "11px 12px",
                              borderColor: checked
                                ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                                : "var(--dashboard-border)",
                              background: checked
                                ? "var(--dashboard-accent-soft)"
                                : "var(--dashboard-panel-soft)",
                              cursor: disabled ? "not-allowed" : "pointer",
                              opacity: disabled ? 0.78 : 1,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabled}
                              onChange={(event) => {
                                const nextPermissions = event.target.checked
                                  ? [
                                      ...new Set([
                                        ...redisAclPermissions,
                                        permission.value,
                                      ]),
                                    ]
                                  : redisAclPermissions.filter(
                                      (value) => value !== permission.value,
                                    );
                                onRedisAclPermissionsChange(nextPermissions);
                              }}
                              className="mt-1"
                            />
                            <span className="grid gap-1">
                              <span
                                style={{
                                  ...typography.bodyStrong,
                                  color: "var(--dashboard-text)",
                                  fontSize: 14,
                                }}
                              >
                                {permission.label}
                              </span>
                              <span
                                style={{
                                  ...typography.caption,
                                  color: "var(--dashboard-muted)",
                                  lineHeight: 1.45,
                                }}
                              >
                                {permission.value} - {permission.description}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                      </div>
                    </div>
                  ) : null}

                  {deploymentMode === "cluster" ? (
                    <label
                      className="flex items-start gap-3 rounded-2xl border"
                      style={{
                        padding: "14px",
                        borderColor: redisFollowersEnabled
                          ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                          : "var(--dashboard-border)",
                        background: redisFollowersEnabled
                          ? "var(--dashboard-accent-soft)"
                          : "color-mix(in srgb, var(--dashboard-card) 70%, transparent)",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={redisFollowersEnabled}
                        onChange={(event) =>
                          onRedisFollowersEnabledChange(event.target.checked)
                        }
                        className="mt-1"
                      />
                      <span className="grid gap-1">
                        <span
                          style={{
                            ...typography.bodyStrong,
                            color: "var(--dashboard-text)",
                            fontSize: 14,
                          }}
                        >
                          Enable follower replicas
                        </span>
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                            lineHeight: 1.45,
                          }}
                        >
                          Create one Redis follower for each leader. With 3 leaders,
                          this deploys 3 followers for failover, so the namespace
                          needs enough memory quota for 6 Redis pods.
                        </span>
                      </span>
                    </label>
                  ) : null}
                </div>
              ) : (
                <ConfigField
                  label={fieldProfile.usernameLabel}
                  error={visibleFieldErrors.databaseUsername}
                  helper={fieldProfile.usernameHelper}
                >
                  <input
                    type="text"
                    value={databaseUsername}
                    onChange={(e) => onDatabaseUsernameChange(e.target.value)}
                    placeholder={fieldProfile.usernamePlaceholder}
                    style={{
                      ...controlSurfaceStyle,
                      borderColor: visibleFieldErrors.databaseUsername
                        ? configureErrorBorderColor
                        : "var(--dashboard-border)",
                    }}
                  />
                </ConfigField>
              )}
            </>
          ) : null}

          <ConfigField
            label={fieldProfile.passwordLabel}
            error={visibleFieldErrors.databasePassword}
            helper={fieldProfile.passwordHelper}
          >
            <input
              type="password"
              name="database_password"
              value={databasePassword}
              onChange={(event) => onDatabasePasswordChange(event.target.value)}
              placeholder={fieldProfile.passwordPlaceholder}
              autoComplete="new-password"
              style={{
                ...controlSurfaceStyle,
                borderColor: visibleFieldErrors.databasePassword
                  ? configureErrorBorderColor
                  : "var(--dashboard-border)",
              }}
            />
          </ConfigField>

          <div className="relative" ref={versionMenuRef}>
            <ConfigField label="Version" error={visibleFieldErrors.version}>
              <button
                type="button"
                onClick={() => setVersionMenuOpen((current) => !current)}
                className="relative flex w-full items-center justify-between gap-3 text-left"
                style={{
                  ...controlSurfaceStyle,
                  border: versionMenuOpen
                    ? "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)"
                    : `1px solid ${visibleFieldErrors.version ? configureErrorBorderColor : "var(--dashboard-border)"}`,
                }}
              >
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: version
                      ? "var(--dashboard-text)"
                      : "var(--dashboard-muted)",
                    fontSize: 15,
                  }}
                >
                  {version || "Version"}
                </span>
                <ChevronDown size={14} />
              </button>
              {versionMenuOpen && (
                <div
                  className="absolute top-[calc(100%+8px)] z-20 grid w-full gap-1 border p-2 shadow-2xl"
                  style={{
                    borderRadius: borderRadius.lg,
                    background: "var(--dashboard-panel)",
                    borderColor: "var(--dashboard-border)",
                  }}
                >
                  {selectedEngine.versions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        onVersionChange(option);
                        setVersionMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-(--dashboard-panel-soft)"
                      style={{
                        borderRadius: borderRadius.md,
                        background:
                          option === version
                            ? "var(--dashboard-accent-soft)"
                            : "transparent",
                      }}
                    >
                      <span
                        style={{
                          ...typography.bodyStrong,
                          color: "var(--dashboard-text)",
                          fontSize: 14,
                        }}
                      >
                        {option}
                      </span>
                      {option === version && (
                        <Check size={14} color="var(--dashboard-accent)" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </ConfigField>
          </div>

          <div
            className={`relative ${deploymentMode === "cluster" ? "md:col-span-2" : ""}`}
            ref={sizeMenuRef}
          >
            <ConfigField
              label="Resources"
              error={visibleFieldErrors.sizeProfile}
            >
              <button
                type="button"
                onClick={() => setSizeMenuOpen((current) => !current)}
                className="relative flex w-full items-center justify-between gap-3 text-left"
                style={{
                  ...controlSurfaceStyle,
                  border: sizeMenuOpen
                    ? "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)"
                    : `1px solid ${visibleFieldErrors.sizeProfile ? configureErrorBorderColor : "var(--dashboard-border)"}`,
                }}
              >
                <div className="grid gap-0.5">
                  <span
                    style={{
                      ...typography.bodyStrong,
                      color: selectedSizeOption
                        ? "var(--dashboard-text)"
                        : "var(--dashboard-muted)",
                      fontSize: 15,
                    }}
                  >
                    {selectedSizeOption
                      ? deploymentMode === "cluster"
                        ? getClusterResourceProfile(engine, selectedSizeOption)
                            .label
                        : getDatabaseDeploymentSizeLabel(selectedSizeOption)
                      : "Select resources"}
                  </span>
                  {selectedSizeOption && (
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {selectedResourceSummary}
                    </span>
                  )}
                </div>
                <ChevronDown size={14} />
              </button>
              {sizeMenuOpen && (
                <div
                  className="absolute top-[calc(100%+8px)] z-20 grid w-full gap-1 border p-2 shadow-2xl"
                  style={{
                    borderRadius: borderRadius.lg,
                    background: "var(--dashboard-panel)",
                    borderColor: "var(--dashboard-border)",
                  }}
                >
                  {(deploymentMode === "cluster"
                    ? clusterResourceOptions
                    : deploymentSizeOptions
                  ).map((option) => {
                    const optionId =
                      typeof option === "string" ? option : option.id;
                    const optionLabel =
                      typeof option === "string"
                        ? getDatabaseDeploymentSizeLabel(option)
                        : option.label;
                    const optionSummary =
                      typeof option === "string"
                        ? getDatabaseDeploymentPresetStorage(engine, option)
                        : `${option.storageSize}/node, ${option.cpuRequest}-${option.cpuLimit} CPU, ${option.memRequest}-${option.memLimit} RAM`;
                    const optionHelper =
                      typeof option === "string" ? null : option.helper;

                    return (
                      <button
                        key={optionId}
                        type="button"
                        onClick={() => {
                          onSizeProfileChange(optionId);
                          setSizeMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-(--dashboard-panel-soft)"
                        style={{
                          borderRadius: borderRadius.md,
                          background:
                            optionId === sizeProfile
                              ? "var(--dashboard-accent-soft)"
                              : "transparent",
                        }}
                      >
                        <div className="grid gap-0.5">
                          <span
                            style={{
                              ...typography.bodyStrong,
                              color: "var(--dashboard-text)",
                              fontSize: 14,
                            }}
                          >
                            {optionLabel}
                          </span>
                          <span
                            style={{
                              ...typography.caption,
                              color: "var(--dashboard-muted)",
                            }}
                          >
                            {optionSummary}
                          </span>
                          {optionHelper ? (
                            <span
                              style={{
                                ...typography.caption,
                                color: "var(--dashboard-muted-strong)",
                              }}
                            >
                              {optionHelper}
                            </span>
                          ) : null}
                        </div>
                        {optionId === sizeProfile && (
                          <Check size={14} color="var(--dashboard-accent)" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </ConfigField>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-12 items-center justify-center gap-2"
          style={{
            padding: "0 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            color: "var(--dashboard-text)",
            cursor: "pointer",
            ...typography.button,
          }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <button
          type="button"
          onClick={handleContinueClick}
          className="inline-flex min-h-12 items-center justify-center gap-2 border-0"
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage:
              "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: canContinue
              ? "0 12px 24px rgb(255 106 24 / 0.18)"
              : "none",
            cursor: canContinue ? "pointer" : "not-allowed",
            ...typography.button,
            fontWeight: 700,
          }}
        >
          Continue
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function ReviewStagePanel({
  engine,
  deploymentMode,
  projectName,
  databaseName,
  databaseUsername,
  databasePassword,
  version,
  sizeProfile,
  duplicateProjectName,
  duplicateProjectHref,
  quotaBlockedMessage,
  isDeploying,
  onBack,
  onDeploy,
}: {
  engine: DatabaseEngineId;
  deploymentMode: DatabaseDeploymentMode;
  projectName: string;
  databaseName: string;
  databaseUsername: string;
  databasePassword: string;
  version: string;
  sizeProfile: DatabaseDeploymentSizeSelection;
  duplicateProjectName: boolean;
  duplicateProjectHref: string | null;
  quotaBlockedMessage: string | null;
  isDeploying: boolean;
  onBack: () => void;
  onDeploy: () => void;
}) {
  const selectedEngine =
    databaseEngineOptions.find((option) => option.id === engine) ??
    databaseEngineOptions[0];
  const fieldProfile = getActiveEngineFieldProfile(engine, deploymentMode);
  const requireIdentity = requiresClusterDatabaseIdentity(
    engine,
    deploymentMode,
  );

  const selectedMode =
    deploymentModeOptions.find((option) => option.id === deploymentMode) ??
    deploymentModeOptions[1];

  const selectedSizeOption = sizeProfile === "" ? null : sizeProfile;
  const selectedSizeSummary = selectedSizeOption
    ? deploymentMode === "cluster"
      ? `${getClusterResourceProfile(engine, selectedSizeOption).label} · ${getClusterResourceProfileSummary(engine, selectedSizeOption)}`
      : `${getDatabaseDeploymentSizeLabel(selectedSizeOption)} · ${getDatabaseDeploymentPresetStorage(engine, selectedSizeOption)}`
    : "";

  const configurationItems = [
    ["Engine", selectedEngine.label],
    ["Mode", selectedMode.label],
    ["Project", projectName],
    ...(requireIdentity
      ? [
          [fieldProfile.databaseLabel, databaseName],
          [fieldProfile.usernameLabel, databaseUsername],
        ]
      : []),
    [
      fieldProfile.passwordLabel,
      "•".repeat(Math.max(12, databasePassword.length || 12)),
    ],
    ["Size", selectedSizeSummary],
    ["Version", version],
  ];
  const deployBlocked = duplicateProjectName || Boolean(quotaBlockedMessage);

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          Review your setup
        </h2>
      </div>

      <section
        className="grid gap-3 rounded-xl border border-(--dashboard-border)"
        style={{
          padding: "18px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 16%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <EngineBadge engine={selectedEngine} size="large" />
            <div className="grid gap-0.5">
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 24,
                  lineHeight: 1,
                }}
              >
                {projectName}
              </span>
              <span
                style={{
                  ...typography.body,
                  color: "var(--dashboard-muted-strong)",
                  fontSize: 15,
                }}
              >
                {requireIdentity
                  ? databaseName
                  : `${selectedEngine.label} cluster`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[selectedEngine.label, selectedMode.label].map((item) => (
              <span
                key={item}
                className="inline-flex min-h-8 items-center justify-center"
                style={{
                  padding: "0 11px",
                  borderRadius: borderRadius.pill,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel) 88%, transparent)",
                  color: "var(--dashboard-text)",
                  ...typography.caption,
                }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section
        className="grid gap-3 rounded-xl border border-(--dashboard-border)"
        style={{
          padding: "18px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {configurationItems.map(([label, value]) => (
            <div
              key={label}
              className="grid gap-1 rounded-lg border border-(--dashboard-border)"
              style={{
                padding: "13px 14px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 78%, transparent) 100%)",
              }}
            >
              <span style={fieldLabelStyle}>{label}</span>
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 15,
                  overflowWrap: "anywhere",
                }}
              >
                {value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {duplicateProjectName ? (
        <div
          className="grid gap-2 rounded-xl border"
          style={{
            padding: "16px 18px",
            borderColor:
              "color-mix(in srgb, #ef4444 28%, var(--dashboard-border) 72%)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <span
            style={{
              ...typography.bodyStrong,
              color: "#fca5a5",
            }}
          >
            This project name is already taken.
          </span>
          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            Use a different project name here, or open the existing project and
            add another deployment version from there.
          </p>
          {duplicateProjectHref ? (
            <Link
              href={duplicateProjectHref}
              className="no-underline"
              style={{
                ...typography.caption,
                color: "var(--dashboard-accent)",
              }}
            >
              Go to the existing project
            </Link>
          ) : null}
        </div>
      ) : null}

      {quotaBlockedMessage ? (
        <div
          className="grid gap-2 rounded-xl border"
          style={{
            padding: "16px 18px",
            borderColor:
              "color-mix(in srgb, #f59e0b 28%, var(--dashboard-border) 72%)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #f59e0b 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <span
            style={{
              ...typography.bodyStrong,
              color: "#fbbf24",
            }}
          >
            Resource limit reached
          </span>
          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            {quotaBlockedMessage}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-12 items-center justify-center gap-2"
          style={{
            padding: "0 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            color: "var(--dashboard-text)",
            cursor: "pointer",
            ...typography.button,
          }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <button
          type="button"
          onClick={onDeploy}
          disabled={isDeploying || deployBlocked}
          className="inline-flex min-h-12 items-center justify-center gap-2 border-0"
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage:
              isDeploying || deployBlocked
                ? "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 42%, var(--dashboard-border) 58%), color-mix(in srgb, var(--dashboard-muted) 36%, var(--dashboard-border) 64%))"
                : "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow:
              isDeploying || deployBlocked
                ? "none"
                : "0 12px 24px rgb(255 106 24 / 0.18)",
            cursor: isDeploying
              ? "wait"
              : deployBlocked
                ? "not-allowed"
                : "pointer",
            ...typography.button,
            fontWeight: 700,
          }}
        >
          {isDeploying ? (
            <>
              <LoaderCircle size={16} className="animate-spin" />
              Deploying...
            </>
          ) : duplicateProjectName ? (
            <>
              <AlertCircle size={16} />
              Choose another project name
            </>
          ) : quotaBlockedMessage ? (
            <>
              <AlertCircle size={16} />
              Resource limit reached
            </>
          ) : (
            <>
              <Layers3 size={16} />
              {deploymentMode === "cluster"
                ? "Deploy Database Cluster"
                : "Deploy Database"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function DeploymentStatusPanel({
  deployStatus,
  deployResponse,
  deployErrorMessage,
  deploymentMode,
  onReviewAgain,
}: {
  deployStatus: DatabaseDeployStatus;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  deployResponse: any | null;
  deployErrorMessage: string | null;
  deploymentMode: DatabaseDeploymentMode;
  onReviewAgain: () => void;
}) {
  const isLoading = deployStatus === "loading";
  const isSuccess = deployStatus === "success" && deployResponse;
  const deploymentLogLines = parseDeploymentLogLines(deployResponse?.statusLog);
  const deploymentLogEntries = toEnterpriseDeploymentLogEntries(deploymentLogLines);
  const quotaFailureMessage = normalizeDatabaseDeploymentQuotaErrorMessage(
    deployErrorMessage ||
      deployResponse?.statusMessage ||
      deployResponse?.statusLog ||
      null,
  );
  const userFacingFailureMessage =
    quotaFailureMessage ||
    deployErrorMessage ||
    (deploymentMode === "cluster"
      ? "The database cluster deployment did not complete successfully."
      : "The database deployment did not complete successfully.");
  const showFailureLogs =
    !isLoading &&
    !isSuccess &&
    deployResponse !== null &&
    deploymentLogLines.length > 0 &&
    !quotaFailureMessage;

  return (
    <div
      className="grid w-full justify-items-center gap-5"
      style={{
        minHeight: isLoading ? "calc(100vh - 260px)" : undefined,
        alignContent: isLoading ? "center" : undefined,
      }}
    >
      <div
        className="inline-flex items-center justify-center"
        style={{
          width: 60,
          height: 60,
          borderRadius: borderRadius.circle,
          background: isSuccess
            ? "var(--dashboard-accent-soft)"
            : isLoading
              ? "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)"
              : "color-mix(in srgb, #ef4444 16%, var(--dashboard-panel) 84%)",
          color: isSuccess
            ? "var(--dashboard-accent)"
            : isLoading
              ? "var(--dashboard-text)"
              : "#ef4444",
        }}
      >
        {isSuccess ? (
          <Check size={26} />
        ) : isLoading ? (
          <LoaderCircle size={26} className="animate-spin" />
        ) : (
          <AlertCircle size={26} />
        )}
      </div>

      <div
        className="grid gap-1.5 justify-items-center"
        style={{
          maxWidth: 720,
          textAlign: "center",
        }}
      >
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          {isSuccess
            ? "Opening success page"
            : isLoading
              ? deploymentMode === "cluster"
                ? "Deploying database cluster"
                : "Deploying database"
              : deploymentMode === "cluster"
                ? "Database cluster deployment failed"
                : "Database deployment failed"}
        </h2>
        <p
          style={{
            ...typography.body,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {isSuccess
            ? "The deployment finished successfully. Redirecting you to the dedicated success page now."
            : isLoading
              ? "The backend is rendering Helm values, applying the release, and streaming deployment progress in real time."
              : userFacingFailureMessage}
        </p>
      </div>

      {isLoading ? (
        <div
          className="w-full rounded-xl border border-(--dashboard-border)"
          style={{
            maxWidth: 780,
            padding: "16px 18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <div
            className="rounded-lg border border-(--dashboard-border)"
            style={{
              overflow: "hidden",
              background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
            }}
          >
            {deploymentLogEntries.length > 0 ? (
              <EnterpriseLogViewer
                entries={deploymentLogEntries}
                height={320}
                showSource={false}
                showTimestamps
                wrapText
              />
            ) : (
              <div
                className="grid h-80 place-items-center px-4 py-3 text-center"
                style={{
                  color: "var(--dashboard-muted)",
                  fontSize: 13,
                }}
              >
                {deployResponse?.statusMessage ||
                  "Submitting deployment request and waiting for the first backend progress update..."}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center pt-4 mt-4 border-t border-(--dashboard-border-soft)">
            <Link
              href="/project"
              className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 14px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                ...typography.bodySm,
              }}
            >
              <ArrowLeft size={16} />
              Back to dahboard
            </Link>
          </div>
        </div>
      ) : null}

      {showFailureLogs ? (
        <div
          className="w-full rounded-xl border border-(--dashboard-border)"
          style={{
            maxWidth: 780,
            padding: "16px 18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <div
            className="grid gap-1"
            style={{
              paddingBottom: 12,
              borderBottom: "1px solid var(--dashboard-border-soft)",
              marginBottom: 12,
            }}
          >
            <strong
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              Deployment logs
            </strong>
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              Review the latest backend output for the failure details.
            </span>
          </div>

          <EnterpriseLogViewer
            entries={deploymentLogEntries}
            height={220}
            showSource={false}
            showTimestamps
            wrapText
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {!isLoading && !isSuccess ? (
          <button
            type="button"
            onClick={onReviewAgain}
            className="inline-flex min-h-12 items-center justify-center gap-2"
            style={{
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              color: "var(--dashboard-text)",
              cursor: "pointer",
              ...typography.button,
            }}
          >
            Back to Review
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DatabaseProjectSetupContent() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { data: entitlements } = useWorkspaceEntitlements();
  const clusterUnlocked = canUseFeature(entitlements, "DATABASE_CLUSTER");
  const currentPlanTier = entitlements?.planTier ?? null;
  const quotaToastIdRef = useRef<string | number | null>(null);
  const existingSingleSlugs = useAppSelector(
    selectDatabaseDeploymentProjectSlugs,
  );
  const existingClusterSlugs = useAppSelector(
    selectClusterDeploymentProjectSlugs,
  );
  const existingProjectSlugs = [
    ...existingSingleSlugs,
    ...existingClusterSlugs,
  ];
  const {
    stage,
    engine,
    deploymentMode,
    databaseName,
    databaseUsername,
    redisAclUserMode,
    redisAclPermissions,
    redisFollowersEnabled,
    databasePassword,
    usernameTouched,
    version,
    sizeProfile,
    sharedGatewayEnabled,
    deployStatus,
    deployResponse,
    deployErrorMessage,
    quotaBlockedMessage,
    isCheckingProjectNames,
  } = useAppSelector(selectProjectSetupDatabaseSetup);

  const projectName = useAppSelector(selectProjectSetupProjectName);

  const updateDatabaseSetup = useCallback(
    (updates: Partial<DatabaseSetupState>) => {
      dispatch(setProjectSetupDatabaseSetup(updates));
    },
    [dispatch],
  );
  const deployResponseRef = useRef<unknown | null>(deployResponse);

  useEffect(() => {
    if (entitlements && deploymentMode === "cluster" && !clusterUnlocked) {
      updateDatabaseSetup({ deploymentMode: "single-instance" });
    }
  }, [clusterUnlocked, deploymentMode, entitlements, updateDatabaseSetup]);

  useEffect(() => {
    deployResponseRef.current = deployResponse;
  }, [deployResponse]);

  const setProjectName = (name: string) => {
    dispatch(setProjectSetupProjectName(name));
  };

  const normalizedProjectSlug = toProjectSlug(projectName.trim());
  const duplicateProjectName =
    normalizedProjectSlug.length > 0 &&
    existingProjectSlugs.includes(normalizedProjectSlug);
  const duplicateProjectHref = duplicateProjectName
    ? `/project/${normalizedProjectSlug}`
    : null;

  const handleEngineChange = (value: DatabaseEngineId) => {
    const nextEngine =
      databaseEngineOptions.find((option) => option.id === value) ??
      databaseEngineOptions[0];

    const updates: Partial<DatabaseSetupState> = { engine: value };

    if (!nextEngine.versions.includes(version)) {
      updates.version = "";
    }

    if (value === "redis") {
      if (databaseName.trim().length === 0) {
        updates.databaseName = "0";
      }
      if (!usernameTouched || databaseUsername.trim().length === 0) {
        updates.databaseUsername = "default";
        updates.redisAclUserMode = "default";
        updates.redisAclPermissions = redisDefaultAclPermissions;
      }
      updateDatabaseSetup(updates);
      return;
    }

    if (
      deploymentMode === "cluster" &&
      value === "mongodb" &&
      (!usernameTouched || databaseUsername.trim().length === 0)
    ) {
      updates.databaseUsername = "databaseAdmin";
      updateDatabaseSetup(updates);
      return;
    }

    if (engine === "redis" && databaseName.trim() === "0") {
      updates.databaseName = "";
    }

    if (
      !usernameTouched &&
      ["default", "readonly", "admin"].includes(databaseUsername.trim())
    ) {
      updates.databaseUsername =
        projectName.trim().length > 0
          ? buildSuggestedUsername(projectName)
          : "";
    }

    updateDatabaseSetup(updates);
  };

  useEffect(() => {
    if (!usernameTouched) {
      if (engine === "redis") {
        updateDatabaseSetup({
          databaseUsername: "default",
          redisAclUserMode: "default",
          redisAclPermissions:
            redisAclPermissions.length > 0
              ? redisAclPermissions
              : redisDefaultAclPermissions,
        });
        return;
      }
      if (deploymentMode === "cluster" && engine === "mongodb") {
        updateDatabaseSetup({ databaseUsername: "databaseAdmin" });
        return;
      }
      updateDatabaseSetup({
        databaseUsername:
          projectName.trim().length > 0
            ? buildSuggestedUsername(projectName)
            : "",
      });
    }
  }, [
    deploymentMode,
    engine,
    projectName,
    redisAclPermissions,
    updateDatabaseSetup,
    usernameTouched,
  ]);

  useEffect(() => {
    if (deploymentMode !== "cluster") {
      return;
    }

    if (!canUseClusterEngine(engine, currentPlanTier)) {
      updateDatabaseSetup({ engine: "postgresql" });
    }
  }, [currentPlanTier, deploymentMode, engine, updateDatabaseSetup]);

  useEffect(() => {
    return () => {
      if (quotaToastIdRef.current !== null) {
        toast.dismiss(quotaToastIdRef.current);
        quotaToastIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!quotaBlockedMessage) {
      return;
    }

    if (quotaToastIdRef.current !== null) {
      toast.dismiss(quotaToastIdRef.current);
      quotaToastIdRef.current = null;
    }

    toast.error(quotaBlockedMessage, {
      id: "quota-blocked",
      duration: 4600,
    });
  }, [quotaBlockedMessage]);

  const applyDeployFailureState = useCallback(
    (failureMessage: string) => {
      const normalizedQuotaMessage =
        normalizeDatabaseDeploymentQuotaErrorMessage(failureMessage);

      updateDatabaseSetup({
        deployStatus: "error",
        deployErrorMessage: normalizedQuotaMessage || failureMessage,
        quotaBlockedMessage: normalizedQuotaMessage,
      });
    },
    [updateDatabaseSetup],
  );

  const handleDeploy = async () => {
    let duplicateNameDetected = duplicateProjectName;

    if (!duplicateNameDetected) {
      updateDatabaseSetup({ isCheckingProjectNames: true });
      const isCluster = deploymentMode === "cluster";
      const latestDeploymentsResult = isCluster
        ? await dispatch(loadClusterDeployments(true))
        : await dispatch(loadDatabaseDeployments(true));
      updateDatabaseSetup({ isCheckingProjectNames: false });

      if (latestDeploymentsResult.ok) {
        const latestProjectSlugs = isCluster
          ? collectClusterDeploymentProjectSlugs(
              latestDeploymentsResult.data as ClusterConfigRecord[],
            )
          : collectDatabaseDeploymentProjectSlugs(
              latestDeploymentsResult.data as DatabaseDeploymentRecord[],
            );
        duplicateNameDetected =
          normalizedProjectSlug.length > 0 &&
          latestProjectSlugs.includes(normalizedProjectSlug);
      }
    }

    if (duplicateNameDetected) {
      updateDatabaseSetup({
        stage: "done",
        deployStatus: "error",
        deployErrorMessage:
          "This project name already exists. Open the existing project or choose a different name.",
        quotaBlockedMessage: null,
      });
      return;
    }

    updateDatabaseSetup({
      stage: "done",
      deployStatus: "loading",
      deployResponse: null,
      deployErrorMessage: null,
      quotaBlockedMessage: null,
    });

    try {
      const normalizedSizeProfile = sizeProfile === "" ? null : sizeProfile;
      if (!normalizedSizeProfile) {
        updateDatabaseSetup({
          deployStatus: "error",
          deployErrorMessage: "Choose a database size before deploying.",
        });
        return;
      }

      const isCluster = deploymentMode === "cluster";
      const selectedClusterResourceProfile = isCluster
        ? getClusterResourceProfile(engine, normalizedSizeProfile)
        : null;

      const createResult = isCluster
        ? await dispatch(
            createNewClusterDeployment({
              projectName: projectName.trim(),
              engine,
              deploymentMode,
              databaseName: databaseName.trim() || undefined,
              username: databaseUsername.trim() || undefined,
              password: databasePassword,
              redisAclPermissions:
                engine === "redis"
                  ? redisAclUserMode === "admin"
                    ? redisAdminAclPermissions
                    : redisAclPermissions
                  : undefined,
              redisFollowersEnabled:
                engine === "redis" ? redisFollowersEnabled : undefined,
              version,
              sizeProfile: normalizedSizeProfile,
              storageSize: selectedClusterResourceProfile?.storageSize,
              sharedGatewayEnabled,
              targetClusterName: clusterDefaultTargetName,
            }),
          )
        : await dispatch(
            createNewDatabaseDeployment({
              projectName: projectName.trim(),
              engine,
              deploymentMode,
              databaseName: databaseName.trim(),
              username: databaseUsername.trim(),
              password: databasePassword,
              version,
              sizeProfile: normalizedSizeProfile,
              tls: {
                enabled: true,
                requireSsl: true,
              },
            }),
          );

      if (!createResult.ok || !createResult.data) {
        const failureMessage =
          createResult.message ||
          `The database ${isCluster ? "cluster " : ""}deployment could not be completed.`;
        applyDeployFailureState(failureMessage);
        return;
      }

      updateDatabaseSetup({
        deployResponse: isCluster
          ? buildClusterDeploymentLogUpdate(null, createResult.data)
          : createResult.data,
      });

      const clusterDeployResponse =
        isCluster && createResult.data && typeof createResult.data === "object"
          ? (createResult.data as {
              successful?: boolean;
              stderr?: string;
              status?: string;
            })
          : null;
      const singleDeployResponse =
        !isCluster && createResult.data && typeof createResult.data === "object"
          ? (createResult.data as {
              status?: string;
              statusMessage?: string;
            })
          : null;
      if (
        clusterDeployResponse?.successful === false ||
        singleDeployResponse?.status === "FAILED"
      ) {
        const failureMessage = isCluster
          ? clusterDeployResponse?.stderr ||
            "The database cluster deployment failed."
          : singleDeployResponse?.statusMessage ||
            "The database deployment failed.";
        applyDeployFailureState(failureMessage);
        return;
      }

      if (!isCluster) {
        const deploymentId = (createResult.data as { id?: string })?.id;
        if (deploymentId) {
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(
              `a8s-singledb-success:${deploymentId}`,
              JSON.stringify({
                projectName: projectName.trim(),
                databaseName: databaseName.trim(),
                username: databaseUsername.trim(),
                password: databasePassword,
                version: version.trim(),
                engine,
              }),
            );
          }
          router.push(`/project/new/deploy?architecture=single&deploymentId=${encodeURIComponent(deploymentId)}`);
          return;
        }
      }

      updateDatabaseSetup({
        deployStatus:
          (isCluster && clusterDeployResponse?.status === "DEPLOYED") ||
          (!isCluster && singleDeployResponse?.status === "DEPLOYED")
            ? "success"
            : "loading",
      });
    } catch {
      const failureMessage =
        "The deployment request could not reach the frontend API route.";
      applyDeployFailureState(failureMessage);
    }
  };

  const handleReviewAgain = () => {
    updateDatabaseSetup({
      stage: "review",
      deployStatus: "idle",
      deployErrorMessage: null,
    });
  };

  const currentStep = stage === "database" ? 2 : stage === "configure" ? 3 : 4;

  useEffect(() => {
    void dispatch(loadDatabaseDeployments(true));
    void dispatch(loadClusterDeployments(true));
  }, [dispatch]);

  const clusterStreamResponse =
    deploymentMode === "cluster"
      ? (deployResponse as
          | {
              namespace?: string;
              releaseName?: string;
              targetClusterName?: string;
            }
          | null
          | undefined)
      : null;
  const clusterStreamNamespace = clusterStreamResponse?.namespace?.trim() || "";
  const clusterStreamReleaseName =
    clusterStreamResponse?.releaseName?.trim() || "";
  const clusterStreamTargetClusterName =
    clusterStreamResponse?.targetClusterName?.trim() || "";

  useEffect(() => {
    if (deploymentMode !== "cluster" || deployStatus !== "loading") {
      return;
    }

    const namespace = clusterStreamNamespace;
    const releaseName = clusterStreamReleaseName;
    const targetClusterName = clusterStreamTargetClusterName;

    if (!namespace || !releaseName) {
      return;
    }

    const streamUrl = new URL(
      `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/releases/${encodeURIComponent(releaseName)}/deployment-stream`,
      window.location.origin,
    );

    if (targetClusterName) {
      streamUrl.searchParams.set("targetClusterName", targetClusterName);
    }

    const eventSource = new EventSource(streamUrl.toString());
    let streamCompleted = false;
    const appendStreamLine = (eventName: string, event: MessageEvent<string>) => {
      const line = extractSseDeploymentLogLine(eventName, event.data);
      if (!line) {
        return;
      }

      const previousResponse = deployResponseRef.current;
      const nextResponse = buildClusterDeploymentLogUpdate(previousResponse, {
        statusMessage: line,
      });
      deployResponseRef.current = nextResponse;
      updateDatabaseSetup({ deployResponse: nextResponse });

      if (isClusterDeploymentStreamSuccessLine(line)) {
        streamCompleted = true;
        eventSource.close();
        updateDatabaseSetup({
          deployStatus: "success",
          deployErrorMessage: null,
        });
      }
    };

    eventSource.addEventListener("open", () => {
      const previousResponse = deployResponseRef.current;
      const nextResponse = buildClusterDeploymentLogUpdate(previousResponse, {
        statusMessage: "Connected to realtime database deployment stream.",
      });
      deployResponseRef.current = nextResponse;
      updateDatabaseSetup({ deployResponse: nextResponse });
    });
    eventSource.addEventListener("deployment-event", (event) =>
      appendStreamLine("deployment-event", event as MessageEvent<string>),
    );
    eventSource.addEventListener("pod-log", (event) =>
      appendStreamLine("pod-log", event as MessageEvent<string>),
    );
    eventSource.addEventListener("console-log", (event) =>
      appendStreamLine("console-log", event as MessageEvent<string>),
    );
    eventSource.onerror = () => {
      if (streamCompleted) {
        return;
      }

      const previousResponse = deployResponseRef.current;
      const nextResponse = buildClusterDeploymentLogUpdate(previousResponse, {
        statusMessage:
          "Realtime deployment stream paused. Continuing readiness checks.",
      });
      deployResponseRef.current = nextResponse;
      updateDatabaseSetup({ deployResponse: nextResponse });
    };

    return () => {
      eventSource.close();
    };
  }, [
    clusterStreamNamespace,
    clusterStreamReleaseName,
    clusterStreamTargetClusterName,
    deployStatus,
    deploymentMode,
    updateDatabaseSetup,
  ]);

  useEffect(() => {
    const isCluster = deploymentMode === "cluster";
    const deploymentId = isCluster
      ? (deployResponse as ClusterConfigRecord | null | undefined)?.clusterId
      : (deployResponse as DatabaseDeploymentRecord | null | undefined)?.id;

    if (stage !== "done" || deployStatus !== "loading" || !deploymentId) {
      return;
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let requestInFlight = false;
    let transientStatusLoadFailures = 0;

    const clearPendingPoll = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const scheduleNextPoll = (delayMs: number) => {
      clearPendingPoll();
      timeoutId = setTimeout(pollDeploymentStatus, delayMs);
    };

    const pollDeploymentStatus = async () => {
      if (cancelled || requestInFlight) {
        return;
      }

      if (document.visibilityState !== "visible") {
        scheduleNextPoll(5000);
        return;
      }

      requestInFlight = true;

      try {
        const clusterNamespace =
          isCluster
            ? ((deployResponse as ClusterConfigRecord | null | undefined)
                ?.namespace?.trim() || "default")
            : "default";
        const deploymentResult = isCluster
          ? await dispatch(
              loadClusterDeployment(deploymentId, {
                force: true,
              }, clusterNamespace),
            )
          : await dispatch(
              loadDatabaseDeployment(deploymentId, {
                force: true,
              }),
            );

        if (!deploymentResult.ok || !deploymentResult.data) {
          if (isCluster && !cancelled) {
            transientStatusLoadFailures += 1;
            const previousResponse = deployResponseRef.current;
            const nextResponse = buildClusterDeploymentLogUpdate(previousResponse, {
              statusMessage:
                transientStatusLoadFailures === 1
                  ? "Cluster status is not readable yet. Kubernetes stream is still running, so continuing readiness checks."
                  : "Cluster status is still pending from the API. Continuing Kubernetes readiness checks.",
            });
            deployResponseRef.current = nextResponse;
            updateDatabaseSetup({ deployResponse: nextResponse });
            scheduleNextPoll(Math.min(5000, 1200 + transientStatusLoadFailures * 600));
            return;
          }

          if (!cancelled) {
            applyDeployFailureState(
              deploymentResult.message ||
                `Could not load the latest database ${isCluster ? "cluster " : ""}deployment status.`,
            );
          }
          return;
        }

        if (cancelled) {
          return;
        }

        transientStatusLoadFailures = 0;

        const nextDeployResponse = isCluster
          ? buildClusterDeploymentLogUpdate(deployResponse, deploymentResult.data)
          : deploymentResult.data;

        updateDatabaseSetup({ deployResponse: nextDeployResponse });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const anyData = nextDeployResponse as any;

        if (
          (isCluster && anyData?.status === "DEPLOYED") ||
          (!isCluster && anyData?.status === "DEPLOYED")
        ) {
          updateDatabaseSetup({
            deployStatus: "success",
            deployErrorMessage: null,
          });
          return;
        }

        if (
          (isCluster && anyData?.status === "FAILED") ||
          (!isCluster && anyData?.status === "FAILED")
        ) {
          applyDeployFailureState(
            isCluster
              ? deploymentResult.message ||
                  "The database cluster deployment failed."
              : anyData?.statusMessage || "The database deployment failed.",
          );
          return;
        }

        scheduleNextPoll(2000);
      } catch (error) {
        if (!cancelled) {
          applyDeployFailureState(
            error instanceof Error && error.message.trim().length > 0
              ? error.message.trim()
              : "Could not load the latest database deployment status.",
          );
        }
      } finally {
        requestInFlight = false;
      }
    };

    const handleVisibilityChange = () => {
      if (
        cancelled ||
        document.visibilityState !== "visible" ||
        requestInFlight
      ) {
        return;
      }

      void pollDeploymentStatus();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    scheduleNextPoll(700);

    return () => {
      cancelled = true;
      clearPendingPoll();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [
    deployResponse,
    deployStatus,
    dispatch,
    stage,
    deploymentMode,
    applyDeployFailureState,
    updateDatabaseSetup,
  ]);

  useEffect(() => {
    const isCluster = deploymentMode === "cluster";
    const deploymentId = isCluster
      ? (deployResponse as ClusterConfigRecord | null | undefined)?.clusterId
      : (deployResponse as DatabaseDeploymentRecord | null | undefined)?.id;

    if (deployStatus !== "success" || !deploymentId) {
      return;
    }

    if (isCluster) {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `a8s-dbcluster-success:${deploymentId}`,
          JSON.stringify({
            projectName: projectName.trim(),
            databaseName: databaseName.trim(),
            username: databaseUsername.trim(),
            password: databasePassword,
            version: version.trim(),
            engine,
          }),
        );
      }
      router.replace(
        `/project/new/success?architecture=dbcluster&clusterId=${encodeURIComponent(deploymentId)}`,
      );
    } else {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `a8s-singledb-success:${deploymentId}`,
          JSON.stringify({
            projectName: projectName.trim(),
            databaseName: databaseName.trim(),
            username: databaseUsername.trim(),
            password: databasePassword,
            version: version.trim(),
            engine,
          }),
        );
      }
      router.replace(
        `/project/new/success?deploymentId=${encodeURIComponent(deploymentId)}`,
      );
    }
  }, [deployResponse, deployStatus, router, deploymentMode, projectName, databaseName, databaseUsername, databasePassword, version, engine]);

  return (
    <section className="grid w-full gap-2.5">
      <article className="grid w-full gap-4">
        <div className="grid gap-4 border-b border-(--dashboard-border-soft) pb-1.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/project/new"
                className="inline-flex h-9 w-9 items-center justify-center no-underline"
                aria-label="Back to project type"
                style={{
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                  color: "var(--dashboard-muted-strong)",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={16} />
              </Link>

              <div className="grid gap-1">
                <h1
                  className="type-title m-0"
                  style={{
                    color: "var(--dashboard-text)",
                    ...getResponsiveTitleTypography(1280, {
                      fontSize: {
                        desktop: "clamp(28px, 4vw, 40px)",
                      },
                      lineHeight: {
                        default: 1.05,
                      },
                      letterSpacing: "-0.04em",
                    }),
                  }}
                >
                  New Project
                </h1>
                <p className="m-0 text-[14px] leading-6 text-(--dashboard-muted)">
                  Set up the database engine, topology, and starter
                  configuration.
                </p>
              </div>
            </div>

            <span
              className="inline-flex min-h-8.5 w-fit items-center justify-center gap-2"
              style={{
                padding: "0 12px",
                borderRadius: borderRadius.lg,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
                ...typography.caption,
                fontWeight: 700,
                lineHeight: 1,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              <Sparkles size={14} />
              Step {currentStep} of 4
            </span>
          </div>

          <StepRail currentStep={currentStep} />
        </div>

        <div
          className="grid w-full gap-5 justify-self-center"
          style={{
            maxWidth: 860,
          }}
        >
          {stage === "database" ? (
            <DatabaseStagePanel
              engine={engine}
              onEngineChange={handleEngineChange}
              deploymentMode={deploymentMode}
              clusterUnlocked={clusterUnlocked}
              planTier={currentPlanTier}
              onDeploymentModeChange={(value) => {
                updateDatabaseSetup({ deploymentMode: value });
              }}
              onContinue={() => updateDatabaseSetup({ stage: "configure" })}
            />
          ) : null}

          {stage === "configure" ? (
            <ConfigureStagePanel
              engine={engine}
              deploymentMode={deploymentMode}
              projectName={projectName}
              duplicateProjectName={duplicateProjectName}
              duplicateProjectHref={duplicateProjectHref}
              isCheckingProjectNames={isCheckingProjectNames}
              onProjectNameChange={setProjectName}
              databaseName={databaseName}
              onDatabaseNameChange={(value) =>
                updateDatabaseSetup({ databaseName: value })
              }
              databaseUsername={databaseUsername}
              onDatabaseUsernameChange={(value) => {
                updateDatabaseSetup({
                  usernameTouched: true,
                  databaseUsername: value,
                });
              }}
              redisAclUserMode={redisAclUserMode}
              onRedisAclUserModeChange={(value) =>
                updateDatabaseSetup({
                  redisAclUserMode: value,
                  usernameTouched: value === "custom",
                })
              }
              redisAclPermissions={redisAclPermissions}
              onRedisAclPermissionsChange={(value) =>
                updateDatabaseSetup({ redisAclPermissions: value })
              }
              redisFollowersEnabled={redisFollowersEnabled}
              onRedisFollowersEnabledChange={(value) =>
                updateDatabaseSetup({ redisFollowersEnabled: value })
              }
              databasePassword={databasePassword}
              onDatabasePasswordChange={(value) =>
                updateDatabaseSetup({ databasePassword: value })
              }
              version={version}
              onVersionChange={(value) =>
                updateDatabaseSetup({ version: value })
              }
              sizeProfile={sizeProfile}
              onSizeProfileChange={(value) =>
                updateDatabaseSetup({ sizeProfile: value })
              }
              onBack={() => updateDatabaseSetup({ stage: "database" })}
              onContinue={() => updateDatabaseSetup({ stage: "review" })}
            />
          ) : null}

          {stage === "review" ? (
            <ReviewStagePanel
              engine={engine}
              deploymentMode={deploymentMode}
              projectName={projectName}
              databaseName={databaseName}
              databaseUsername={databaseUsername}
              databasePassword={databasePassword}
              version={version}
              sizeProfile={sizeProfile}
              duplicateProjectName={duplicateProjectName}
              duplicateProjectHref={duplicateProjectHref}
              quotaBlockedMessage={quotaBlockedMessage}
              isDeploying={deployStatus === "loading"}
              onBack={() => updateDatabaseSetup({ stage: "configure" })}
              onDeploy={handleDeploy}
            />
          ) : null}

          {stage === "done" ? (
            <DeploymentStatusPanel
              deployStatus={deployStatus}
              deployResponse={deployResponse}
              deployErrorMessage={deployErrorMessage}
              deploymentMode={deploymentMode}
              onReviewAgain={handleReviewAgain}
            />
          ) : null}
        </div>
      </article>
    </section>
  );
}
