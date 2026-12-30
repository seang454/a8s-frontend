"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState, useCallback } from "react";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { TargetClusterSelector } from "@/components/projects/TargetClusterSelector";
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
import { licenseNote, needsOwnPort, publicPasswordProblem } from "@/lib/single-database";
import { DatabasePublicPortNote } from "@/components/projects/DatabasePublicPortNote";
import { usePublicPorts } from "@/hooks/usePublicPorts";
import { Switch } from "@/components/ui/switch";
import {
  selectProjectSetupDatabaseSetup,
  selectProjectSetupProjectName,
  selectProjectSetupTargetClusterId,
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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

const configureErrorBorderColor = "color-mix(in srgb, #e11d48 30%, var(--dashboard-border) 70%)";
const configureErrorTextColor = "#e11d48";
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
  const { t } = useDashboardI18n();
  if (!message) return null;

  return (
    <span
      aria-live="polite"
      style={{
        ...typography.caption,
        fontSize: 14,
        lineHeight: 1.25,
        color: configureErrorTextColor,
        marginTop: 2,
      }}
    >
      {t(message)}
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
  const { t } = useDashboardI18n();
  return (
    <div className={`flex flex-col gap-2 ${className || ""}`} style={style}>
      <span style={fieldLabelStyle}>{t(label)}</span>
      <div className="flex flex-col gap-1.5">
        {children}
        <ValidationMessage message={error} />
        {helper && !error ? (
          <span className="text-xs font-normal text-(--dashboard-muted)">
            {t(helper)}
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

/** Accounts SQL Server and Oracle create themselves; the backend refuses them too. */
const reservedLogins = new Set([
  "sa", "dbo", "guest", "public", "sys", "system", "pdbadmin", "dbsnmp", "outln", "xdb", "admin",
]);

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
  externalAccess,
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
  externalAccess: boolean;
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
  } else if (externalAccess) {
    const problem = publicPasswordProblem(databasePassword, trimmedUsername);
    if (problem) {
      errors.databasePassword = problem;
    }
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
      } else if (/^free(pdb1)?$/i.test(trimmedDatabaseName)) {
        errors.databaseName = "The database uses this name itself.";
      }

      if (!isLetterIdentifier(trimmedUsername)) {
        errors.databaseUsername =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedUsername.length > 30) {
        errors.databaseUsername = "Max 30 characters.";
      } else if (reservedLogins.has(trimmedUsername.toLowerCase())) {
        errors.databaseUsername = "The database uses this name itself.";
      }

      if (!/^[A-Za-z0-9_.#+-]{8,30}$/.test(databasePassword)) {
        errors.databasePassword = "Use 8 to 30 letters, numbers or _ . # + -";
      }
      break;
    }
    case "sqlserver": {
      if (!isLetterIdentifier(trimmedDatabaseName)) {
        errors.databaseName =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedDatabaseName.length > 30) {
        errors.databaseName = "Max 30 characters.";
      } else if (/^(master|model|msdb|tempdb)$/i.test(trimmedDatabaseName)) {
        errors.databaseName = "The database uses this name itself.";
      }

      if (!isLetterIdentifier(trimmedUsername)) {
        errors.databaseUsername =
          "Start with a letter. Use only letters, numbers, _.";
      } else if (trimmedUsername.length > 30) {
        errors.databaseUsername = "Max 30 characters.";
      } else if (reservedLogins.has(trimmedUsername.toLowerCase())) {
        errors.databaseUsername = "The database uses this name itself.";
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
    } else if (databasePassword.toLowerCase().includes(trimmedUsername.toLowerCase())) {
      errors.databasePassword = "The password must not contain the username.";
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
  borderRadius: 16,
  border: "1px solid var(--form-input-border)",
  background: "var(--form-input-bg)",
  color: "var(--app-text)",
  outline: "none",
  boxSizing: "border-box",
  appearance: "none",
  WebkitAppearance: "none",
  ...typography.body,
};

const fieldLabelStyle: CSSProperties = {
  ...typography.caption,
  color: "var(--dashboard-muted)",
  letterSpacing: 0,
};

function StepRail({ currentStep }: { currentStep: number }) {
  const { t } = useDashboardI18n();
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
                className="inline-flex items-center justify-center transition-all duration-200"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: borderRadius.circle,
                  border: `1px solid ${
                    isComplete
                      ? "rgba(16, 185, 129, 0.4)"
                      : isCurrent
                        ? "var(--dashboard-accent)"
                        : "color-mix(in srgb, var(--dashboard-text) 25%, transparent)"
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
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                {isComplete ? <Check size={16} strokeWidth={3} /> : step.number}
              </span>
              <span
                style={{
                  ...typography.caption,
                  fontSize: 14,
                  fontWeight: isCurrent ? 700 : 500,
                  letterSpacing: 0,
                  color:
                    isComplete
                      ? "#10b981"
                      : isCurrent
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-muted)",
                  opacity: isUpcoming ? 0.6 : 1,
                }}
              >
                {t(step.label)}
              </span>
            </div>

            {index < stepItems.length - 1 ? (
              <span
                aria-hidden="true"
                style={{
                  width: 60,
                  height: 1,
                  margin: "0 -8px 24px",
                  background: isComplete ? "#10b981" : "color-mix(in srgb, var(--dashboard-text) 25%, transparent)",
                  opacity: isComplete ? 0.4 : 1,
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
  const { t } = useDashboardI18n();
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
        fontWeight: 600,
        letterSpacing: 0,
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
        t(engine.shortLabel)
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
  const { t } = useDashboardI18n();
  const Icon = option.icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={`grid gap-3 rounded-xl text-left transition-all ${
        selected
          ? "a8s-glass-card ring-2 ring-(--primary)/45"
          : "a8s-glass-card hover:ring-1 hover:ring-(--app-border-strong)"
      }`}
      style={{
        width: "100%",
        padding: "15px 15px 14px",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.58 : 1,
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className={`inline-flex items-center justify-center rounded-xl ${
            selected ? "a8s-glass-elevated" : "a8s-glass-tray"
          }`}
          style={{
            width: 40,
            height: 40,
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
                fontSize: 16,
              }}
            >
              {t(option.label)}
            </span>

            {selected ? (
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: borderRadius.circle,
                  background: "var(--primary-fill)",
                  color: "#ffffff",
                  flexShrink: 0,
                }}
              >
                <Check size={12} />
              </span>
            ) : disabled ? (
              <span
                className="a8s-glass-tray inline-flex items-center justify-center rounded-xl"
                style={{
                  minHeight: 20,
                  padding: "0 8px",
                  color: "var(--dashboard-muted)",
                  ...typography.caption,
                }}
              >
                {t("Unavailable")}
              </span>
            ) : null}
          </div>

          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {t(option.description)}
          </span>
        </div>
      </div>

      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
        }}
      >
        {t(option.helper)}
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
  availableClusters,
  selectedTargetCluster,
  onTargetClusterChange,
  onContinue,
}: {
  engine: DatabaseEngineId;
  onEngineChange: (value: DatabaseEngineId) => void;
  deploymentMode: DatabaseDeploymentMode;
  onDeploymentModeChange: (value: DatabaseDeploymentMode) => void;
  clusterUnlocked: boolean;
  planTier: PlanTier | null | undefined;
  availableClusters: Array<{ id: string; name: string; status: string; ownershipType?: string }>;
  selectedTargetCluster: string;
  onTargetClusterChange: (value: string) => void;
  onContinue: () => void;
}) {
  const { t } = useDashboardI18n();
  const engineOptions = databaseEngineOptions
    .filter((option) => deploymentMode !== "cluster" || clusterSupportedEngineIds.has(option.id))
    .map((option) =>
      deploymentMode === "cluster" && !canUseClusterEngine(option.id, planTier)
        ? { ...option, available: false }
        : option,
    );
  const selectedEngine =
    engineOptions.find((option) => option.id === engine) ?? engineOptions[0];
  const isClusterMode = deploymentMode === "cluster";

  return (
    <div className="grid gap-5">
      <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="min-w-0">
          <p className="m-0 text-sm font-semibold text-(--dashboard-text)">
            {t("Deployment Target Cluster")}
          </p>
          <p className="m-0 text-xs text-(--dashboard-muted)">
            {t("Choose A8S Shared Quota or any of your Bought / Imported clusters before deploying.")}
          </p>
        </div>
        <TargetClusterSelector
          variant="compact"
          workloadKind={isClusterMode ? "database-cluster" : "database"}
          value={selectedTargetCluster}
          onChange={(sel) => onTargetClusterChange(sel.agentName || "")}
        />
      </div>

      <div className="a8s-glass-card grid gap-6 rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-(--dashboard-border-soft) pb-4">
          <div className="grid gap-1">
            <h2
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: "clamp(19px, 1.9vw, 22px)",
                lineHeight: 1.2,
                fontWeight: 600,
              }}
            >
              {t("Choose your database engine")}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {isClusterMode
                ? t("Select the engine for your high-availability database cluster. Each deploy creates a versioned release.")
                : t("Select the engine for your single database instance. Each deploy becomes a new version under the same project.")}
            </p>
          </div>

          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shrink-0"
            style={{
              borderColor:
                "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
              background:
                "color-mix(in srgb, var(--dashboard-accent-soft) 72%, var(--dashboard-panel) 28%)",
              color: "var(--dashboard-text)",
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: "var(--primary-fill)" }}
            />
            {isClusterMode ? "HA Database Cluster" : t("Single Instance")}
          </span>
        </div>

        <div className="grid gap-3">
          <span style={fieldLabelStyle}>Database engine</span>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {engineOptions.map((option) => {
              const active = option.id === engine;
              const disabled = option.available === false;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => {
                    if (!disabled) {
                      onEngineChange(option.id);
                    }
                  }}
                  className="group relative flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all"
                  style={{
                    opacity: disabled ? 0.5 : 1,
                    cursor: disabled ? "not-allowed" : "pointer",
                    borderColor: active
                      ? `color-mix(in srgb, ${option.accent} 48%, var(--dashboard-border) 52%)`
                      : "var(--dashboard-border)",
                    background: active
                      ? `color-mix(in srgb, ${option.accent} 9%, var(--dashboard-panel) 91%)`
                      : "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                    boxShadow: active
                      ? `0 0 0 3px color-mix(in srgb, ${option.accent} 14%, transparent)`
                      : "none",
                  }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <EngineBadge engine={option} size="regular" />
                      <div className="grid min-w-0 gap-0.5">
                        <span className="truncate text-[15px] font-semibold text-(--dashboard-text)">
                          {t(option.label)}
                        </span>
                        <span className="truncate text-[11px] font-semibold text-(--dashboard-muted)">
                          v{option.versions.join(" · ")}
                        </span>
                      </div>
                    </div>

                    {active ? (
                      <span
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                        style={{
                          background: "var(--dashboard-text)",
                          color: "var(--dashboard-panel)",
                        }}
                      >
                        <Check size={13} strokeWidth={2.6} />
                      </span>
                    ) : disabled ? (
                      <span
                        className="inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold text-(--dashboard-muted)"
                        style={{
                          borderColor: "var(--dashboard-border)",
                          background: "var(--dashboard-panel-soft)",
                        }}
                      >
                        {t("Unavailable")}
                      </span>
                    ) : (
                      <span
                        className="inline-flex h-6 w-6 shrink-0 rounded-lg border transition-colors group-hover:border-(--dashboard-muted)"
                        style={{
                          borderColor: "var(--dashboard-border)",
                        }}
                      />
                    )}
                  </div>

                  <p className="m-0 text-xs leading-relaxed text-(--dashboard-muted)">
                    {t(option.description)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

      <div
        className="flex flex-wrap items-center justify-between gap-4 border-t border-(--dashboard-border-soft) pt-4"
      >
        <div className="flex items-center gap-3 min-w-0">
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

          <div className="grid gap-0.5 min-w-0">
            <span
              className="text-xs font-semibold text-(--dashboard-text)"
            >
              {t("Project-based deployments")}
            </span>
            <p className="m-0 text-xs text-(--dashboard-muted)">
              {t(selectedEngine.label)}{" "}{t("stays grouped under one project, while each deploy becomes a separate version with its own release and port.")}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="a8s-btn-primary inline-flex items-center gap-2 min-h-9 px-4 shrink-0 cursor-pointer"
          style={{
            ...typography.bodyStrong,
          }}
        >
          {t("Continue")}
          <ArrowRight size={15} />
        </button>
      </div>
      </div>
    </div>
  );
}

function ConfigureStagePanel({
  engine,
  deploymentMode,
  targetCluster,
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
  externalAccess,
  onExternalAccessChange,
  version,
  onVersionChange,
  sizeProfile,
  onSizeProfileChange,
  onBack,
  onContinue,
}: {
  engine: DatabaseEngineId;
  deploymentMode: DatabaseDeploymentMode;
  targetCluster: string;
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
  externalAccess: boolean;
  onExternalAccessChange: (value: boolean) => void;
  version: string;
  onVersionChange: (value: string) => void;
  sizeProfile: DatabaseDeploymentSizeSelection;
  onSizeProfileChange: (value: DatabaseDeploymentSizeProfile) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const { t } = useDashboardI18n();
  const selectedEngine =
    databaseEngineOptions.find((option) => option.id === engine) ??
    databaseEngineOptions[0];
  const fieldProfile = getActiveEngineFieldProfile(engine, deploymentMode);

  const selectedMode =
    deploymentModeOptions.find((option) => option.id === deploymentMode) ??
    deploymentModeOptions[1];
  const isClusterMode = deploymentMode === "cluster";

  const [redisAclUserMenuOpen, setRedisAclUserMenuOpen] = useState(false);
  const redisAclUserMenuRef = useRef<HTMLDivElement | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const fieldErrors = validateConfigureFields({
    engine,
    deploymentMode,
    projectName,
    databaseName,
    databaseUsername,
    redisAclUserMode,
    databasePassword,
    externalAccess,
    version,
    sizeProfile,
  });
  const visibleFieldErrors = showValidation ? fieldErrors : {};
  const requireIdentity = requiresClusterDatabaseIdentity(
    engine,
    deploymentMode,
  );

  const publicPorts = usePublicPorts(targetCluster, externalAccess && needsOwnPort(engine));

  const canContinue =
    Object.keys(fieldErrors).length === 0 && !duplicateProjectName && publicPorts?.free !== 0;

  const selectedRedisAclUserType =
    redisAclUserTypeOptions.find((option) => option.id === redisAclUserMode) ??
    redisAclUserTypeOptions[0];
  const clusterResourceOptions =
    deploymentMode === "cluster" ? getClusterResourceProfiles(engine) : [];
  const singleTierDescriptions: Record<DatabaseDeploymentSizeProfile, string> = {
    small: "Dev, staging & lightweight apps",
    medium: "Balanced production workloads",
    large: "High-throughput & larger datasets",
  };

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

  const handleContinueClick = () => {
    setShowValidation(true);
    if (canContinue) {
      onContinue();
    }
  };

  const inputBaseClass =
    "w-full min-h-12 rounded-full border bg-(--form-input-bg) px-3.5 py-2.5 text-sm font-medium text-(--app-text) placeholder:text-(--dashboard-muted)/65 outline-none transition focus:border-(--dashboard-accent) focus:ring-2 focus:ring-(--dashboard-accent)/15";

  return (
    <div className="a8s-glass-card grid gap-6 rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-(--dashboard-border-soft) pb-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <EngineBadge engine={selectedEngine} size="regular" />
          <div className="grid gap-0.5">
            <h2
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: "clamp(19px, 1.9vw, 22px)",
                lineHeight: 1.2,
                fontWeight: 600,
              }}
            >
              {t("Configure")}{" "}{t(selectedEngine.label)}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {isClusterMode
                ? requireIdentity
                  ? t("Set up your {0} cluster credentials and sizing. Port and DNS are handled automatically.", [selectedEngine.label])
                  : t("This {0} cluster only requires a password and sizing. Port and DNS are handled automatically.", [selectedEngine.label])
                : t("Set your project name, credentials, version, and storage tier for {0}.", [selectedEngine.label])}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              borderColor:
                "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
              background:
                "color-mix(in srgb, var(--dashboard-accent-soft) 72%, var(--dashboard-panel) 28%)",
              color: "var(--dashboard-text)",
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: "var(--primary-fill)" }}
            />
            {isClusterMode ? "HA Database Cluster" : t(selectedMode.label)}
          </span>
          {isClusterMode ? (
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold"
              style={{
                borderColor: "var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-accent)",
              }}
            >
              {getClusterPortHint(engine)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
        <ConfigField
          label={t("Project name")}
          error={visibleFieldErrors.projectName}
          helper={
            isCheckingProjectNames
              ? t("Checking existing project names...")
              : duplicateProjectName
                ? undefined
                : isClusterMode
                  ? t("Used to generate your cluster release name.")
                  : t("This becomes your main project label.")
          }
        >
          <input
            type="text"
            aria-label={t("Project name")}
            value={projectName}
            onChange={(event) => onProjectNameChange(event.target.value)}
            placeholder={t("e.g. orders-db")}
            className={inputBaseClass}
            style={{
              borderColor:
                duplicateProjectName || visibleFieldErrors.projectName
                  ? configureErrorBorderColor
                  : "var(--form-input-border)",
            }}
          />
          {duplicateProjectName ? (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span
                aria-live="polite"
                className="text-xs font-semibold"
                style={{ color: configureErrorTextColor }}
              >
                {t("This project name already exists.")}
              </span>
              {duplicateProjectHref ? (
                <Link
                  href={duplicateProjectHref}
                  className="text-xs font-semibold no-underline hover:underline"
                  style={{ color: "var(--dashboard-accent)" }}
                >
                  {t("Open existing project →")}
                </Link>
              ) : null}
            </div>
          ) : null}
        </ConfigField>

        {isClusterMode ? (
          <div className="a8s-glass-subcard md:col-span-2 rounded-xl px-4 py-3.5">
            <p className="m-0 text-[11px] font-semibold text-(--dashboard-muted)">
              {t("Automatic Endpoint & DNS")}
            </p>
            <p className="m-0 mt-1 text-xs leading-relaxed text-(--dashboard-text)">
              {t("Cluster hostnames and internal/external ports are provisioned automatically on your selected target cluster.")}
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
                placeholder={t(fieldProfile.databasePlaceholder)}
                className={inputBaseClass}
                style={{
                  borderColor: visibleFieldErrors.databaseName
                    ? configureErrorBorderColor
                    : "var(--form-input-border)",
                }}
              />
            </ConfigField>

            {engine === "redis" ? (
              <div className="grid gap-3 md:col-span-2">
                <div className="grid gap-4 md:grid-cols-2">
                  {isClusterMode ? (
                    <ConfigField
                      label={t("ACL user type")}
                      helper={t("Use `default` for the application user, or choose a managed/debug/admin/custom ACL user.")}
                    >
                      <div className="relative" ref={redisAclUserMenuRef}>
                        <button
                          type="button"
                          onClick={() =>
                            setRedisAclUserMenuOpen((current) => !current)
                          }
                          className={`${inputBaseClass} flex items-center justify-between gap-3 text-left cursor-pointer`}
                          style={{
                            borderColor: redisAclUserMenuOpen
                              ? "var(--dashboard-accent)"
                              : "var(--form-input-border)",
                          }}
                        >
                          <span className="truncate font-semibold text-(--dashboard-text)">
                            {t(selectedRedisAclUserType.label)}
                          </span>
                          <ChevronDown size={14} />
                        </button>
                        {redisAclUserMenuOpen ? (
                          <div
                            className="absolute top-[calc(100%+8px)] z-30 grid w-full gap-1 rounded-xl border p-2"
                            style={{
                              background: "var(--frost-panel-bg)",
                              backdropFilter: "var(--frost-panel-blur)",
                              WebkitBackdropFilter: "var(--frost-panel-blur)",
                              borderColor: "var(--glass-panel-border)",
                              boxShadow: "var(--glass-panel-shadow)",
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
                                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold transition hover:bg-(--dashboard-panel-soft)"
                                  style={{
                                    background: selected
                                      ? "var(--dashboard-accent-soft)"
                                      : "transparent",
                                    color: "var(--dashboard-text)",
                                  }}
                                >
                                  <span>{t(option.label)}</span>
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
                        ? t("Custom users cannot be default, readonly, or admin.")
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
                          : t(fieldProfile.usernamePlaceholder)
                      }
                      className={inputBaseClass}
                      style={{
                        borderColor: visibleFieldErrors.databaseUsername
                          ? configureErrorBorderColor
                          : "var(--form-input-border)",
                        opacity: redisAclUserMode === "custom" ? 1 : 0.82,
                      }}
                    />
                  </ConfigField>
                </div>

                {isClusterMode ? (
                  <div className="a8s-glass-subcard grid gap-3 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="grid gap-0.5">
                        <span className="text-[11px] font-semibold text-(--dashboard-muted)">
                          {t("ACL permissions")}
                        </span>
                        <span className="text-xs text-(--dashboard-muted)">
                          {t("Applied to the selected Redis ACL user during cluster bootstrap.")}
                        </span>
                      </div>
                      {redisAclUserMode === "admin" ? (
                        <span
                          className="rounded-full px-3 py-1 text-xs font-semibold"
                          style={{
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
                            className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                              checked
                                ? "a8s-glass-elevated ring-1 ring-(--primary)/35"
                                : "a8s-glass-tray"
                            }`}
                            style={{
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
                            <span className="grid gap-0.5">
                              <span className="text-sm font-semibold text-(--dashboard-text)">
                                {t(permission.label)}
                              </span>
                              <span className="text-xs leading-snug text-(--dashboard-muted)">
                                {permission.value} — {t(permission.description)}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {isClusterMode ? (
                  <label
                    className={`flex items-start gap-3 rounded-2xl p-4 transition-colors ${
                      redisFollowersEnabled
                        ? "a8s-glass-elevated ring-1 ring-(--primary)/35"
                        : "a8s-glass-subcard"
                    }`}
                    style={{ cursor: "pointer" }}
                  >
                    <input
                      type="checkbox"
                      checked={redisFollowersEnabled}
                      onChange={(event) =>
                        onRedisFollowersEnabledChange(event.target.checked)
                      }
                      className="mt-1"
                    />
                    <span className="grid gap-0.5">
                      <span className="text-sm font-semibold text-(--dashboard-text)">
                        {t("Enable follower replicas")}
                      </span>
                      <span className="text-xs leading-relaxed text-(--dashboard-muted)">
                        {t("Create one Redis follower for each leader (6 Redis pods total for failover).")}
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
                  placeholder={t(fieldProfile.usernamePlaceholder)}
                  className={inputBaseClass}
                  style={{
                    borderColor: visibleFieldErrors.databaseUsername
                      ? configureErrorBorderColor
                      : "var(--form-input-border)",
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
            placeholder={t(fieldProfile.passwordPlaceholder)}
            autoComplete="new-password"
            className={inputBaseClass}
            style={{
              borderColor: visibleFieldErrors.databasePassword
                ? configureErrorBorderColor
                : "var(--form-input-border)",
            }}
          />
        </ConfigField>

        <div className="md:col-span-2 flex items-start justify-between gap-4 border-t border-(--dashboard-border-soft) pt-5">
          <div className="grid gap-1">
            <label
              htmlFor="database-external-access"
              className="text-sm font-semibold text-(--dashboard-text)"
            >
              {t("Allow access from the internet")}
            </label>
            <span id="database-external-access-help" className="max-w-[62ch] text-[13px] leading-relaxed text-(--dashboard-muted)">
              {t(
                externalAccess
                  ? "Everyone who knows the address can try to log in, so choose a strong password. The connection is always encrypted."
                  : "Off: only apps in the same cluster can connect. This is the safest choice, and it can't be changed after the database is created.",
              )}
            </span>
            {externalAccess && needsOwnPort(engine) ? (
              <DatabasePublicPortNote engineLabel={selectedEngine.label} ports={publicPorts} />
            ) : null}
          </div>
          <Switch
            id="database-external-access"
            aria-describedby="database-external-access-help"
            checked={externalAccess}
            onCheckedChange={onExternalAccessChange}
          />
        </div>

        <div className="md:col-span-2 border-t border-(--dashboard-border-soft) pt-5">
          <ConfigField
            label={t("Engine Version")}
            error={visibleFieldErrors.version}
            helper={t("Choose a supported {0} release.", [selectedEngine.label])}
          >
            <div className="flex flex-wrap gap-2.5">
              {selectedEngine.versions.map((option, index) => {
                const isSelected = option === version;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onVersionChange(option)}
                    className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all cursor-pointer"
                    style={{
                      borderColor: isSelected
                        ? `color-mix(in srgb, ${selectedEngine.accent} 48%, var(--dashboard-border) 52%)`
                        : "var(--dashboard-border)",
                      background: isSelected
                        ? `color-mix(in srgb, ${selectedEngine.accent} 10%, var(--dashboard-panel) 90%)`
                        : "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                      color: "var(--dashboard-text)",
                      boxShadow: isSelected
                        ? `0 0 0 3px color-mix(in srgb, ${selectedEngine.accent} 14%, transparent)`
                        : "none",
                    }}
                  >
                    <span>{option}</span>
                    {index === 0 ? (
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          background: "var(--dashboard-accent-soft)",
                          color: "var(--dashboard-accent)",
                        }}
                      >
                        {t("Latest")}
                      </span>
                    ) : null}
                    {isSelected ? (
                      <Check size={14} strokeWidth={2.8} style={{ color: "var(--dashboard-accent)" }} />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </ConfigField>
        </div>

        <div className="md:col-span-2">
          <ConfigField
            label={t("Resources & Storage Tier")}
            error={visibleFieldErrors.sizeProfile}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(isClusterMode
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
                    ? `${getDatabaseDeploymentPresetStorage(engine, option)} Storage`
                    : `${option.storageSize}/node · ${option.cpuRequest}-${option.cpuLimit} CPU · ${option.memRequest}-${option.memLimit}`;
                const optionHelper =
                  typeof option === "string"
                    ? singleTierDescriptions[option]
                    : option.helper;
                const isSelected = optionId === sizeProfile;

                return (
                  <button
                    key={optionId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSizeProfileChange(optionId)}
                    className="flex flex-col justify-between gap-2.5 rounded-2xl border p-4 text-left transition-all cursor-pointer"
                    style={{
                      borderColor: isSelected
                        ? `color-mix(in srgb, ${selectedEngine.accent} 48%, var(--dashboard-border) 52%)`
                        : "var(--dashboard-border)",
                      background: isSelected
                        ? `color-mix(in srgb, ${selectedEngine.accent} 9%, var(--dashboard-panel) 91%)`
                        : "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                      boxShadow: isSelected
                        ? `0 0 0 3px color-mix(in srgb, ${selectedEngine.accent} 14%, transparent)`
                        : "none",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="grid gap-1 min-w-0">
                        <span className="text-[15px] font-semibold text-(--dashboard-text)">
                          {t(optionLabel)}
                        </span>
                        <span
                          className="inline-flex w-fit items-center rounded-full px-2 py-0.5 font-mono text-xs font-semibold"
                          style={{
                            background: "var(--dashboard-accent-soft)",
                            color: "var(--dashboard-accent)",
                          }}
                        >
                          {t(optionSummary)}
                        </span>
                      </div>
                      <span
                        className="mt-0.5 inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border transition"
                        style={{
                          borderColor: isSelected
                            ? "var(--dashboard-text)"
                            : "var(--dashboard-border)",
                          background: isSelected
                            ? "var(--dashboard-text)"
                            : "transparent",
                          color: "var(--dashboard-panel)",
                        }}
                      >
                        {isSelected ? <Check size={12} strokeWidth={2.8} /> : null}
                      </span>
                    </div>
                    {optionHelper ? (
                      <span className="text-xs leading-snug text-(--dashboard-muted)">
                        {t(optionHelper)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </ConfigField>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--dashboard-border-soft) pt-4">
        <button
          type="button"
          onClick={onBack}
          className="a8s-btn-glass inline-flex min-h-9 items-center gap-2 px-4 cursor-pointer"
          style={{
            ...typography.button,
          }}
        >
          <ArrowLeft size={15} />
          {t("Back")}
        </button>

        <button
          type="button"
          onClick={handleContinueClick}
          className="a8s-btn-primary inline-flex min-h-9 items-center gap-2 px-4"
          style={{
            cursor: canContinue ? "pointer" : "not-allowed",
            opacity: canContinue ? 1 : 0.65,
            ...typography.button,
            fontWeight: 600,
          }}
        >
          {t("Continue")}
          <ArrowRight size={15} />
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
  externalAccess,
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
  externalAccess: boolean;
  version: string;
  sizeProfile: DatabaseDeploymentSizeSelection;
  duplicateProjectName: boolean;
  duplicateProjectHref: string | null;
  quotaBlockedMessage: string | null;
  isDeploying: boolean;
  onBack: () => void;
  onDeploy: () => void;
}) {
  const { t } = useDashboardI18n();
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
    ["Internet access", t(externalAccess ? "On, encrypted" : "Off")],
  ];
  const deployBlocked = duplicateProjectName || Boolean(quotaBlockedMessage);

  return (
    <div className="a8s-glass-card grid gap-6 rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-(--dashboard-border-soft) pb-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <EngineBadge engine={selectedEngine} size="large" />
          <div className="grid gap-0.5">
            <h2
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: "clamp(19px, 1.9vw, 22px)",
                lineHeight: 1.2,
                fontWeight: 600,
              }}
            >
              {projectName}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {t("Review your")}{" "}{t(selectedEngine.label)}{" "}{t("configuration before deploying")}
              {requireIdentity && databaseName ? ` (${databaseName})` : ""}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              borderColor:
                "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
              background:
                "color-mix(in srgb, var(--dashboard-accent-soft) 72%, var(--dashboard-panel) 28%)",
              color: "var(--dashboard-text)",
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: "var(--primary-fill)" }}
            />
            {deploymentMode === "cluster"
              ? "HA Database Cluster"
              : t(selectedMode.label)}
          </span>
          <span
            className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              borderColor: "var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
              color: "var(--dashboard-text)",
            }}
          >
            {t(selectedEngine.label)} {version}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {configurationItems.map(([label, value]) => (
          <div
            key={label}
            className="grid gap-1 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel)/80 px-4 py-3"
          >
            <span className="text-[11px] font-semibold text-(--dashboard-muted)">
              {t(label)}
            </span>
            <span
              className="text-sm font-semibold text-(--dashboard-text)"
              style={{ overflowWrap: "anywhere" }}
            >
              {value}
            </span>
          </div>
        ))}
      </div>

      {licenseNote(engine) ? (
        <p className="m-0 rounded-xl border border-(--dashboard-border) px-4 py-3.5 text-[13px] leading-relaxed text-(--dashboard-text)">
          {t(licenseNote(engine))}
        </p>
      ) : null}

      {duplicateProjectName ? (
        <div className="grid gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3.5">
          <span className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            {t("This project name is already taken.")}
          </span>
          <p className="m-0 text-xs text-(--dashboard-muted)">
            {t("Use a different project name here, or open the existing project and add another deployment version from there.")}
          </p>
          {duplicateProjectHref ? (
            <Link
              href={duplicateProjectHref}
              className="mt-1 text-xs font-semibold text-rose-700 dark:text-rose-300 no-underline hover:underline"
            >
              {t("Go to the existing project →")}
            </Link>
          ) : null}
        </div>
      ) : null}

      {quotaBlockedMessage ? (
        <div className="grid gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3.5">
          <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            {t("Resource limit reached")}
          </span>
          <p className="m-0 text-xs text-(--dashboard-muted)">
            {t(quotaBlockedMessage)}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--dashboard-border-soft) pt-4">
        <button
          type="button"
          onClick={onBack}
          className="a8s-btn-glass inline-flex min-h-9 items-center gap-2 px-4 cursor-pointer"
          style={{
            ...typography.button,
          }}
        >
          <ArrowLeft size={15} />
          {t("Back")}
        </button>

        <button
          type="button"
          onClick={onDeploy}
          disabled={isDeploying || deployBlocked}
          className="a8s-btn-primary inline-flex min-h-9 items-center gap-2 px-4 disabled:opacity-50"
          style={{
            cursor: isDeploying
              ? "wait"
              : deployBlocked
                ? "not-allowed"
                : "pointer",
            ...typography.button,
            fontWeight: 600,
          }}
        >
          {isDeploying ? (
            <>
              <LoaderCircle size={15} className="animate-spin" />
              {t("Deploying...")}
            </>
          ) : duplicateProjectName ? (
            <>
              <AlertCircle size={15} />
              {t("Choose another project name")}
            </>
          ) : quotaBlockedMessage ? (
            <>
              <AlertCircle size={15} />
              {t("Resource limit reached")}
            </>
          ) : (
            <>
              <Layers3 size={15} />
              {deploymentMode === "cluster"
                ? t("Deploy Database Cluster")
                : t("Deploy Database")}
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
  const { t } = useDashboardI18n();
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
              : "color-mix(in srgb, #e11d48 16%, var(--dashboard-panel) 84%)",
          color: isSuccess
            ? "var(--dashboard-accent)"
            : isLoading
              ? "var(--dashboard-text)"
              : "#e11d48",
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
            fontWeight: 600,
          }}
        >
          {isSuccess
            ? t("Opening success page")
            : isLoading
              ? deploymentMode === "cluster"
                ? t("Deploying database cluster")
                : t("Deploying database")
              : deploymentMode === "cluster"
                ? t("Database cluster deployment failed")
                : t("Database deployment failed")}
        </h2>
        <p
          style={{
            ...typography.body,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {isSuccess
            ? t("The deployment finished successfully. Redirecting you to the dedicated success page now.")
            : isLoading
              ? t("The backend is rendering Helm values, applying the release, and streaming deployment progress in real time.")
              : t(userFacingFailureMessage)}
        </p>
      </div>

      {isLoading ? (
        <div
          className="a8s-glass-card w-full rounded-2xl"
          style={{
            maxWidth: 780,
            padding: "16px 18px",
          }}
        >
          <div
            className="rounded-xl border border-(--app-border)"
            style={{
              overflow: "hidden",
              background: "#090b0e",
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
                className="grid h-80 place-items-center px-4 py-3 text-center font-mono"
                style={{
                  color: "#cbd5e1",
                  fontSize: 15,
                }}
              >
                {deployResponse?.statusMessage ||
                  t("Submitting deployment request and waiting for the first backend progress update...")}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center pt-4 mt-4 border-t border-(--dashboard-border-soft)">
            <Link
              href="/project"
              className="a8s-btn-glass min-h-9 px-3.5 no-underline"
              style={{
                ...typography.bodySm,
              }}
            >
              <ArrowLeft size={16} />
              {t("Back to dahboard")}
            </Link>
          </div>
        </div>
      ) : null}

      {showFailureLogs ? (
        <div
          className="a8s-glass-card w-full rounded-2xl"
          style={{
            maxWidth: 780,
            padding: "16px 18px",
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
              {t("Deployment logs")}
            </strong>
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              {t("Review the latest backend output for the failure details.")}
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
            className="a8s-btn-glass min-h-9 px-4"
            style={{
              ...typography.button,
            }}
          >
            {t("Back to Review")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DatabaseProjectSetupContent() {
  const { t } = useDashboardI18n();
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
    externalAccess,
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
  const searchParams = useSearchParams();
  const reduxTargetClusterId = useAppSelector(selectProjectSetupTargetClusterId);
  const [availableClusters, setAvailableClusters] = useState<
    Array<{ id: string; name: string; status: string; ownershipType?: string }>
  >([]);
  const [selectedTargetCluster, setSelectedTargetCluster] = useState<string>(
    reduxTargetClusterId
      ? reduxTargetClusterId.startsWith("cluster-")
        ? reduxTargetClusterId
        : `cluster-${reduxTargetClusterId}`
      : "",
  );

  useEffect(() => {
    const modeParam = searchParams.get("mode");
    if (modeParam === "single" || modeParam === "single-instance") {
      dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "single-instance" }));
    } else if (modeParam === "cluster") {
      dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "cluster" }));
    }
  }, [searchParams, dispatch]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/clusters?includeManaged=true", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.content)
            ? data.content
            : Array.isArray(data.data)
              ? data.data
              : [];
        const normalized = list
          .filter(
            (
              item: unknown,
            ): item is { id: string; name?: string; status?: string; ownershipType?: string } =>
              typeof item === "object" &&
              item !== null &&
              typeof (item as { id?: unknown }).id === "string",
          )
          .map((item: { id: string; name?: string; status?: string; ownershipType?: string }) => ({
            id: item.id,
            name: item.name?.trim() || item.id,
            status: (item.status || "UNKNOWN").toUpperCase(),
            ownershipType: (item.ownershipType || "BYOC").toUpperCase(),
          }));
        setAvailableClusters(normalized);
        const preferred =
          normalized.find(
            (c: { status: string }) => c.status === "ACTIVE" || c.status === "CONNECTED",
          ) ?? normalized[0];
        if (preferred) {
          setSelectedTargetCluster(
            preferred.id.startsWith("cluster-")
              ? preferred.id
              : `cluster-${preferred.id}`,
          );
        }
      })
      .catch(() => {
        // Keep fallback target cluster when /api/clusters is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
              externalAccess,
              targetClusterName:
                selectedTargetCluster || clusterDefaultTargetName,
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
              // the size the form shows, or the backend would take a much larger one
              storageSize: getDatabaseDeploymentPresetStorage(engine, normalizedSizeProfile),
              targetClusterName: selectedTargetCluster || undefined,
              externalAccess,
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
                  anyData?.statusMessage ||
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
    <section
      className="grid w-full gap-5"
      style={{
        maxWidth: 1080,
        margin: "0 auto",
        padding: "8px 0 36px",
      }}
    >
      <SetupFlowHeader
        backHref="/project/new"
        title={
          stage === "database"
            ? t("Select Database")
            : stage === "configure"
              ? t("Configure Database")
              : t("Review & Deploy")
        }
        description={t("Set up the database engine, target cluster, credentials, and resources.")}
        currentStep={currentStep}
        steps={[
          { number: 1, label: "Type" },
          { number: 2, label: "Database" },
          { number: 3, label: "Configure" },
          { number: 4, label: "Review" },
        ]}
      />

      <article className="grid w-full gap-5">
        <div
          className="grid w-full gap-5 justify-self-center"
          style={{
            width: "100%",
          }}
        >
          {stage === "database" ? (
            <DatabaseStagePanel
              engine={engine}
              onEngineChange={handleEngineChange}
              deploymentMode={deploymentMode}
              clusterUnlocked={clusterUnlocked}
              planTier={currentPlanTier}
              availableClusters={availableClusters}
              selectedTargetCluster={selectedTargetCluster}
              onTargetClusterChange={setSelectedTargetCluster}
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
              targetCluster={selectedTargetCluster}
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
              externalAccess={externalAccess}
              onExternalAccessChange={(value) =>
                updateDatabaseSetup({ externalAccess: value })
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
              externalAccess={externalAccess}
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
