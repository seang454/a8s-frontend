import type { DatabaseEngineId } from "@/types/database-deployment";

export type DatabaseEngineCatalogEntry = {
  id: DatabaseEngineId;
  label: string;
  shortLabel: string;
  accent: string;
  description: string;
  versions: string[];
  available?: boolean;
};

const POSTGRESQL_MINOR_VERSIONS = ["18", "17", "16", "15"];

/** Only what the backend can really create. */
export const DATABASE_ENGINE_OPTIONS: DatabaseEngineCatalogEntry[] = [
  {
    id: "mongodb",
    label: "MongoDB",
    shortLabel: "MG",
    accent: "#22c55e",
    description: "Document storage with flexible schema support.",
    versions: ["8.0", "7.0"],
  },
  {
    id: "postgresql",
    label: "PostgreSQL",
    shortLabel: "PG",
    accent: "#60a5fa",
    description: "Relational engine for structured production workloads.",
    versions: POSTGRESQL_MINOR_VERSIONS,
  },
  {
    id: "mysql",
    label: "MySQL",
    shortLabel: "MY",
    accent: "#f59e0b",
    description: "Familiar relational option for app-ready deployments.",
    versions: ["8.4", "8.0"],
  },
  {
    id: "redis",
    label: "Redis",
    shortLabel: "RD",
    accent: "#ef4444",
    description: "In-memory data structure store for cache and queue workloads.",
    versions: ["8.0", "7.2"],
  },
  {
    id: "cassandra",
    label: "Cassandra",
    shortLabel: "CS",
    accent: "#06b6d4",
    description: "Wide-column engine for resilient, horizontally scaled datasets.",
    versions: ["5.0.5", "4.1.3"],
  },
  {
    id: "sqlserver",
    label: "Microsoft SQL Server",
    shortLabel: "MS",
    accent: "#38bdf8",
    description: "SQL Server on Linux for development and tests.",
    versions: ["2022-latest", "2019-latest"],
  },
  {
    id: "oracle",
    label: "Oracle Database",
    shortLabel: "OR",
    accent: "#f97316",
    description: "Oracle Free for development and application integration testing.",
    versions: ["23-slim"],
  },
];

export function getDatabaseEngineOption(
  engine: string | null | undefined,
) {
  const normalized = (engine || "").trim().toLowerCase();
  return DATABASE_ENGINE_OPTIONS.find((option) => option.id === normalized) ?? null;
}

export function getDatabaseSupportedVersions(
  engine: string | null | undefined,
) {
  return getDatabaseEngineOption(engine)?.versions ?? [];
}

export function getDatabaseSupportedUpgradeTargets(
  engine: string | null | undefined,
  currentVersion: string | null | undefined,
) {
  const versions = getDatabaseSupportedVersions(engine);
  const normalizedCurrentVersion = (currentVersion || "").trim();
  if (!normalizedCurrentVersion) {
    return versions;
  }

  // 2022 did not start with the files of 2019 when it was tried.
  if ((engine || "").trim().toLowerCase() === "sqlserver") {
    return [];
  }

  if ((engine || "").trim().toLowerCase() === "postgresql") {
    const currentMajor = getVersionMajor(normalizedCurrentVersion);
    return versions.filter(
      (version) =>
        getVersionMajor(version) === currentMajor &&
        compareVersion(version, normalizedCurrentVersion) > 0,
    );
  }

  const currentIndex = versions.findIndex(
    (version) => version === normalizedCurrentVersion,
  );
  if (currentIndex < 0) {
    return versions.filter((version) => version !== normalizedCurrentVersion);
  }

  return versions.slice(0, currentIndex);
}

export function getDatabaseVersionScopeSummary(
  engine: string | null | undefined,
) {
  const versions = getDatabaseSupportedVersions(engine);
  if (versions.length === 0) {
    return "";
  }

  if ((engine || "").trim().toLowerCase() !== "postgresql") {
    return `Available versions: ${versions.join(", ")}.`;
  }

  const scopes = versions.map((version) => `${getVersionMajor(version)}.x: ${version}`);
  return `Available PostgreSQL minor scopes: ${scopes.join("; ")}. Major upgrades require clone/restore.`;
}

function getVersionMajor(version: string) {
  return version.trim().split(".")[0] || version.trim();
}

function compareVersion(left: string, right: string) {
  const leftParts = toVersionParts(left);
  const rightParts = toVersionParts(right);
  const length = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < length; index += 1) {
    const leftValue = leftParts[index] ?? 0;
    const rightValue = rightParts[index] ?? 0;
    if (leftValue !== rightValue) {
      return leftValue - rightValue;
    }
  }

  return 0;
}

function toVersionParts(version: string) {
  return version
    .trim()
    .split(".")
    .map((part) => Number.parseInt(part, 10))
    .filter((part) => Number.isFinite(part));
}
