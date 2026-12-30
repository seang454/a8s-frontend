"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Database,
  Eye,
  EyeOff,
  Folder,
  FolderTree,
  LoaderCircle,
  MoreVertical,
  Play,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  TerminalSquare,
  Trash2,
  X,
} from "lucide-react";
import { RouteLoader } from "@/components/loading/RouteLoader";
import {
  fetchDatabaseDeployments,
  fetchDatabaseDeploymentById,
  fetchDatabaseDeploymentCredentials,
} from "@/lib/database-deployment-client";
import {
  fetchDatabaseConsoleData,
  fetchDatabaseConsoleNamespaces,
  fetchDatabaseConsoleObjects,
  runDatabaseConsoleQuery,
  testDatabaseConsoleConnection,
} from "@/lib/database-console-client";
import {
  fetchClusterConsoleCredentials,
  fetchClusterConsoleData,
  fetchClusterConsoleDeployment,
  fetchClusterConsoleNamespaces,
  fetchClusterConsoleObjects,
  runClusterConsoleQuery,
  testClusterConsoleConnection,
} from "@/lib/cluster-console-client";
import {
  normalizeDatabaseEngineId,
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { hasConsole, mayOpenConsole } from "@/lib/single-database";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  DatabaseConsoleColumnRecord,
  DatabaseConsoleConnectionTestRecord,
  DatabaseConsoleDataRecord,
  DatabaseConsoleNamespacesRecord,
  DatabaseConsoleObjectsRecord,
  DatabaseConsoleQueryRecord,
} from "@/types/database-console";
import type {
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
} from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type QueryConsoleTabRecord = {
  id: string;
  title: string;
  queryText: string;
  queryResult: DatabaseConsoleQueryRecord | null;
  queryError: string | null;
};

type ManualDataSourceEngine =
  | "postgresql"
  | "mysql"
  | "sqlserver"
  | "redis"
  | "oracle"
  | "cassandra"
  | "mongodb";

type ManualDataSourceRecord = {
  id: string;
  engine: ManualDataSourceEngine;
  name: string;
  host: string;
  port: string;
  username: string;
  password: string;
  databaseName: string;
  serviceName: string;
  tlsEnabled: boolean;
};

type ManualDataSourceFormState = {
  name: string;
  host: string;
  port: string;
  username: string;
  password: string;
  databaseName: string;
  serviceName: string;
  tlsEnabled: boolean;
};

type ManualDataSourceFieldSpec = {
  id: keyof ManualDataSourceFormState;
  label: string;
  placeholder: string;
  required?: boolean;
  secret?: boolean;
  type?: "text" | "number" | "password";
};

const MANUAL_DATA_SOURCE_ENGINES: ManualDataSourceEngine[] = [
  "postgresql",
  "mysql",
  "sqlserver",
  "redis",
  "oracle",
  "cassandra",
  "mongodb",
];

function defaultPortForManualDataSource(engine: ManualDataSourceEngine) {
  switch (engine) {
    case "postgresql":
      return "5432";
    case "mysql":
      return "3306";
    case "sqlserver":
      return "1433";
    case "redis":
      return "6379";
    case "oracle":
      return "1521";
    case "cassandra":
      return "9042";
    case "mongodb":
      return "27017";
    default:
      return "";
  }
}

function createManualDataSourceFormState(
  engine: ManualDataSourceEngine,
): ManualDataSourceFormState {
  const engineLabel = normalizeDatabaseEngineLabel(engine);

  return {
    name: engineLabel,
    host: "",
    port: defaultPortForManualDataSource(engine),
    username: "",
    password: "",
    databaseName:
      engine === "redis" ? "0" : engine === "oracle" ? "" : "appdb",
    serviceName: engine === "oracle" ? "FREEPDB1" : "",
    tlsEnabled: false,
  };
}

function getManualDataSourceFieldSpecs(
  engine: ManualDataSourceEngine,
): ManualDataSourceFieldSpec[] {
  const commonFields: ManualDataSourceFieldSpec[] = [
    {
      id: "name",
      label: "Data source name",
      placeholder: `${normalizeDatabaseEngineLabel(engine)} source`,
      required: true,
    },
    {
      id: "host",
      label: "Host",
      placeholder: "db.example.com",
      required: true,
    },
    {
      id: "port",
      label: "Port",
      placeholder: defaultPortForManualDataSource(engine),
      required: true,
      type: "number",
    },
  ];

  switch (engine) {
    case "postgresql":
    case "mysql":
    case "sqlserver":
      return [
        ...commonFields,
        {
          id: "databaseName",
          label: "Database",
          placeholder: "appdb",
          required: true,
        },
        {
          id: "username",
          label: "Username",
          placeholder: "app_user",
          required: true,
        },
        {
          id: "password",
          label: "Password",
          placeholder: "Enter password",
          required: true,
          secret: true,
          type: "password",
        },
      ];
    case "oracle":
      return [
        ...commonFields,
        {
          id: "serviceName",
          label: "Service name",
          placeholder: "FREEPDB1",
          required: true,
        },
        {
          id: "username",
          label: "Username",
          placeholder: "app_user",
          required: true,
        },
        {
          id: "password",
          label: "Password",
          placeholder: "Enter password",
          required: true,
          secret: true,
          type: "password",
        },
      ];
    case "mongodb":
      return [
        ...commonFields,
        {
          id: "databaseName",
          label: "Database",
          placeholder: "appdb",
          required: true,
        },
        {
          id: "username",
          label: "Username",
          placeholder: "app_user",
        },
        {
          id: "password",
          label: "Password",
          placeholder: "Enter password",
          secret: true,
          type: "password",
        },
      ];
    case "redis":
      return [
        ...commonFields,
        {
          id: "databaseName",
          label: "Database index",
          placeholder: "0",
          required: true,
          type: "number",
        },
        {
          id: "username",
          label: "ACL user",
          placeholder: "default",
        },
        {
          id: "password",
          label: "Password",
          placeholder: "Enter password",
          secret: true,
          type: "password",
        },
      ];
    case "cassandra":
      return [
        ...commonFields,
        {
          id: "databaseName",
          label: "Keyspace",
          placeholder: "app_keyspace",
          required: true,
        },
        {
          id: "username",
          label: "Username",
          placeholder: "app_user",
        },
        {
          id: "password",
          label: "Password",
          placeholder: "Enter password",
          secret: true,
          type: "password",
        },
      ];
    default:
      return commonFields;
  }
}

const DEFAULT_PAGE_SIZE = 50;
const CONSOLE_COLORS = {
  background: "var(--app-background)",
  panel: "var(--app-surface)",
  panelSoft: "var(--app-surface-strong)",
  panelRaised: "color-mix(in srgb, var(--app-surface-strong) 82%, var(--app-surface) 18%)",
  border: "var(--app-border)",
  borderSoft: "color-mix(in srgb, var(--app-border) 55%, transparent)",
  text: "var(--app-text)",
  muted: "var(--app-text-muted)",
  accent: "var(--primary)",
  accentSoft: "color-mix(in srgb, var(--primary) 14%, transparent)",
  success: "#22c55e",
  danger: "#e11d48",
};

function formatConsoleValue(value: unknown): string {
  if (value == null) {
    return "null";
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function engineSupportsSqlRunner(engine: string | null | undefined) {
  const normalized = normalizeDatabaseEngineId(engine);
  return (
    normalized === "postgresql" ||
    normalized === "mysql" ||
    normalized === "sqlserver" ||
    normalized === "oracle" ||
    normalized === "mongodb" ||
    normalized === "redis"
  );
}

const SQL_KEYWORDS = new Set([
  "add",
  "alter",
  "and",
  "as",
  "asc",
  "begin",
  "between",
  "boolean",
  "by",
  "cascade",
  "case",
  "constraint",
  "create",
  "current_timestamp",
  "database",
  "default",
  "delete",
  "desc",
  "distinct",
  "drop",
  "else",
  "end",
  "exists",
  "false",
  "foreign",
  "from",
  "group",
  "having",
  "in",
  "index",
  "insert",
  "int",
  "into",
  "is",
  "join",
  "key",
  "left",
  "like",
  "limit",
  "not",
  "null",
  "offset",
  "on",
  "or",
  "order",
  "outer",
  "primary",
  "references",
  "returning",
  "right",
  "select",
  "serial",
  "set",
  "table",
  "text",
  "timestamp",
  "true",
  "truncate",
  "union",
  "unique",
  "update",
  "user",
  "using",
  "values",
  "varchar",
  "view",
  "when",
  "where",
]);

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function highlightSqlToHtml(sql: string) {
  const chunks: string[] = [];
  let index = 0;

  const pushToken = (value: string, kind?: "keyword" | "string" | "comment" | "number" | "function") => {
    const escaped = escapeHtml(value);
    if (!kind) {
      chunks.push(escaped);
      return;
    }

    const styles: Record<typeof kind, string> = {
      keyword: "color:#f6a54c;font-weight:700;",
      string: "color:#8bd49c;",
      comment: "color:#697181;font-style:italic;",
      number: "color:#7ab8ff;",
      function: "color:#c792ea;",
    };

    chunks.push(`<span style="${styles[kind]}">${escaped}</span>`);
  };

  while (index < sql.length) {
    const current = sql[index];
    const next = sql[index + 1];

    if (current === "-" && next === "-") {
      let end = index + 2;
      while (end < sql.length && sql[end] !== "\n") {
        end += 1;
      }
      pushToken(sql.slice(index, end), "comment");
      index = end;
      continue;
    }

    if (current === "/" && next === "*") {
      let end = index + 2;
      while (end < sql.length && !(sql[end] === "*" && sql[end + 1] === "/")) {
        end += 1;
      }
      end = Math.min(end + 2, sql.length);
      pushToken(sql.slice(index, end), "comment");
      index = end;
      continue;
    }

    if (current === "'") {
      let end = index + 1;
      while (end < sql.length) {
        if (sql[end] === "'" && sql[end + 1] === "'") {
          end += 2;
          continue;
        }
        if (sql[end] === "'") {
          end += 1;
          break;
        }
        end += 1;
      }
      pushToken(sql.slice(index, end), "string");
      index = end;
      continue;
    }

    if (/\d/.test(current)) {
      let end = index + 1;
      while (end < sql.length && /[\d._]/.test(sql[end])) {
        end += 1;
      }
      pushToken(sql.slice(index, end), "number");
      index = end;
      continue;
    }

    if (/[A-Za-z_]/.test(current)) {
      let end = index + 1;
      while (end < sql.length && /[A-Za-z0-9_$]/.test(sql[end])) {
        end += 1;
      }

      const word = sql.slice(index, end);
      const normalized = word.toLowerCase();
      let nextNonWhitespaceIndex = end;
      while (nextNonWhitespaceIndex < sql.length && /\s/.test(sql[nextNonWhitespaceIndex])) {
        nextNonWhitespaceIndex += 1;
      }

      if (SQL_KEYWORDS.has(normalized)) {
        pushToken(word, "keyword");
      } else if (sql[nextNonWhitespaceIndex] === "(") {
        pushToken(word, "function");
      } else {
        pushToken(word);
      }

      index = end;
      continue;
    }

    pushToken(current);
    index += 1;
  }

  return chunks.join("");
}

function quoteExplorerIdentifier(engine: string, identifier: string) {
  if (engine === "mysql") {
    return `\`${identifier.replaceAll("`", "``")}\``;
  }

  if (engine === "sqlserver") {
    return `[${identifier.replaceAll("]", "]]")}]`;
  }

  return `"${identifier.replaceAll('"', '""')}"`;
}

function buildDropObjectStatement(
  engine: string,
  namespaceId: string | null,
  objectLabel: string,
  objectType: string,
) {
  if (!["postgresql", "mysql", "sqlserver", "oracle"].includes(engine)) {
    return null;
  }

  if (!["table", "view"].includes(objectType)) {
    return null;
  }

  const kind = objectType === "view" ? "VIEW" : "TABLE";
  const qualifiedName = namespaceId
    ? `${quoteExplorerIdentifier(engine, namespaceId)}.${quoteExplorerIdentifier(engine, objectLabel)}`
    : quoteExplorerIdentifier(engine, objectLabel);

  if (engine === "oracle") {
    return `DROP ${kind} ${qualifiedName}`;
  }

  if (engine === "sqlserver") {
    return `DROP ${kind} IF EXISTS ${qualifiedName};`;
  }

  if (engine === "postgresql" && objectType === "table") {
    return `DROP ${kind} IF EXISTS ${qualifiedName} CASCADE;`;
  }

  return `DROP ${kind} IF EXISTS ${qualifiedName};`;
}

function ResultTable({
  columns,
  rows,
  filterText,
  filterColumn = "__all__",
}: {
  columns: DatabaseConsoleColumnRecord[];
  rows: Array<Record<string, unknown>>;
  filterText: string;
  filterColumn?: string;
}) {
  const { t } = useDashboardI18n();
  const filteredRows = useMemo(() => {
    const normalizedFilter = filterText.trim().toLowerCase();
    if (!normalizedFilter) {
      return rows;
    }

    const targetColumns =
      filterColumn && filterColumn !== "__all__"
        ? columns.filter((c) => c.id === filterColumn)
        : columns;
    const colsToSearch = targetColumns.length > 0 ? targetColumns : columns;

    return rows.filter((row) =>
      colsToSearch.some((column) =>
        formatConsoleValue(row[column.id]).toLowerCase().includes(normalizedFilter),
      ),
    );
  }, [columns, filterColumn, filterText, rows]);

  return (
    <div className="a8s-table-card h-full">
      <div className="h-full max-h-full overflow-auto">
        <table
          className="a8s-table"
          style={{
            minWidth: columns.length > 0 ? Math.max(columns.length * 180, 640) : 640,
          }}
        >
          <thead
            className="sticky top-0 z-[1]"
            style={{
              background: "var(--glass-panel-bg)",
            }}
          >
            <tr>
              {columns.map((column) => (
                <th key={column.id}>
                  <div className="grid gap-0.5">
                    <span>{column.label}</span>
                    <span className="text-[11px] font-medium opacity-75">
                      {column.type}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(columns.length, 1)}
                  className="py-6 text-center text-xs text-(--dashboard-muted)"
                >
                  {t("No rows match the current filter.")}
                </td>
              </tr>
            ) : null}
            {filteredRows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`}>
                {columns.map((column) => (
                  <td
                    key={`${rowIndex}-${column.id}`}
                    className="align-top"
                  >
                    <pre
                      className="m-0 whitespace-pre-wrap font-mono tabular-nums text-[13px] leading-relaxed"
                      style={{
                        overflowWrap: "anywhere",
                        color: "var(--app-text)",
                        fontFamily: "var(--font-jetbrains-mono)",
                      }}
                    >
                      {formatConsoleValue(row[column.id])}
                    </pre>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DatabaseConsolePageContent({
  deploymentId,
  clusterId,
  clusterNamespace,
}: {
  deploymentId?: string;
  clusterId?: string;
  clusterNamespace?: string;
}) {
  const { t } = useDashboardI18n();
  const isClusterConsole = Boolean(clusterId && clusterNamespace);
  const initialConsoleTargetId = clusterId || deploymentId || "";
  const [availableDeployments, setAvailableDeployments] = useState<
    DatabaseDeploymentRecord[]
  >([]);
  const [activeDeploymentId, setActiveDeploymentId] = useState<string>(
    initialConsoleTargetId,
  );
  const [deployment, setDeployment] = useState<DatabaseDeploymentRecord | null>(null);
  const [credentials, setCredentials] =
    useState<DatabaseDeploymentCredentialsRecord | null>(null);
  const [namespaces, setNamespaces] = useState<DatabaseConsoleNamespacesRecord | null>(null);
  const [objects, setObjects] = useState<DatabaseConsoleObjectsRecord | null>(null);
  const [dataPreview, setDataPreview] = useState<DatabaseConsoleDataRecord | null>(null);
  const [queryTabs, setQueryTabs] = useState<QueryConsoleTabRecord[]>([
    {
      id: "console-1",
      title: "console 1",
      queryText: "",
      queryResult: null,
      queryError: null,
    },
  ]);
  const [activeQueryTabId, setActiveQueryTabId] = useState<string | null>(
    "console-1",
  );
  const [connectionTest, setConnectionTest] =
    useState<DatabaseConsoleConnectionTestRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [namespacesLoading, setNamespacesLoading] = useState(false);
  const [objectsLoading, setObjectsLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [queryLoadingTabId, setQueryLoadingTabId] = useState<string | null>(null);
  const [testLoading, setTestLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Something in the explorer failed; what was typed must stay. */
  const [explorerError, setExplorerError] = useState<string | null>(null);
  const [activeNamespace, setActiveNamespace] = useState<string | null>(null);
  const [activeObject, setActiveObject] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");
  const [filterColumn, setFilterColumn] = useState<string>("__all__");
  const [activeCursor, setActiveCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<Array<string | null>>([]);
  const [objectColumnCache, setObjectColumnCache] = useState<Record<string, DatabaseConsoleColumnRecord[]>>({});
  const [objectContextMenu, setObjectContextMenu] = useState<{
    x: number;
    y: number;
    objectId: string;
    objectLabel: string;
    objectType: string;
    namespaceId: string | null;
  } | null>(null);
  const [expandedObjectIds, setExpandedObjectIds] = useState<Record<string, boolean>>({});
  const [explorerActionsMenu, setExplorerActionsMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [createMenu, setCreateMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [createMenuSection, setCreateMenuSection] = useState<"data-source" | null>(null);
  const [, setManualDataSources] = useState<ManualDataSourceRecord[]>([]);
  const [manualDataSourceEngine, setManualDataSourceEngine] =
    useState<ManualDataSourceEngine | null>(null);
  const [manualDataSourceForm, setManualDataSourceForm] =
    useState<ManualDataSourceFormState | null>(null);
  const [manualDataSourceError, setManualDataSourceError] = useState<
    string | null
  >(null);
  const [deploymentSwitcherLoading, setDeploymentSwitcherLoading] =
    useState(false);
  const [isDeploymentMenuOpen, setIsDeploymentMenuOpen] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<"preview" | "query" | "fields">("preview");
  const [reloadToken, setReloadToken] = useState(0);
  const [resultsPaneHeight, setResultsPaneHeight] = useState(320);
  const [isExplorerVisible, setIsExplorerVisible] = useState(true);
  const [expandedDeploymentIds, setExpandedDeploymentIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedNamespaceIds, setExpandedNamespaceIds] = useState<Record<string, boolean>>({});
  const [isResizingResultsPane, setIsResizingResultsPane] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const workspacePaneRef = useRef<HTMLDivElement | null>(null);
  const editorTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightedEditorRef = useRef<HTMLPreElement | null>(null);
  const nextQueryTabNumberRef = useRef(2);

  useEffect(() => {
    if (isClusterConsole) {
      return;
    }

    let cancelled = false;

    async function loadDeploymentList() {
      setDeploymentSwitcherLoading(true);
      const deploymentsResult = await fetchDatabaseDeployments();

      if (cancelled) {
        return;
      }

      if (!deploymentsResult.ok || !deploymentsResult.data) {
        setError(deploymentsResult.message || "Could not load database deployments.");
        setDeploymentSwitcherLoading(false);
        return;
      }

      const nextDeployments = deploymentsResult.data.filter((item) =>
        mayOpenConsole(item.status) && hasConsole(item.engine),
      );
      setAvailableDeployments(nextDeployments);
      // never another database than the one that was opened
      setActiveDeploymentId((current) => current || deploymentId || nextDeployments[0]?.id || "");
      setDeploymentSwitcherLoading(false);
    }

    void loadDeploymentList();

    return () => {
      cancelled = true;
    };
  }, [clusterId, deploymentId, isClusterConsole, reloadToken]);

  useEffect(() => {
    if (!activeDeploymentId) {
      return;
    }

    let cancelled = false;

    async function loadActiveDeployment() {
      setLoading(true);
      setError(null);
      setExplorerError(null);
      setConnectionTest(null);
      setNamespaces(null);
      setObjects(null);
      setDataPreview(null);
      setActiveNamespace(null);
      setActiveObject(null);
      setActiveCursor(null);
      setCursorHistory([]);
      setObjectColumnCache({});
      setExpandedObjectIds({});
      setExpandedNamespaceIds({});
      setQueryTabs([
        {
          id: "console-1",
          title: "console 1",
          queryText: "",
          queryResult: null,
          queryError: null,
        },
      ]);
      setActiveQueryTabId("console-1");
      nextQueryTabNumberRef.current = 2;

      const deploymentResult = isClusterConsole
        ? await fetchClusterConsoleDeployment(clusterNamespace || "", activeDeploymentId)
        : await fetchDatabaseDeploymentById(activeDeploymentId);

      if (cancelled) {
        return;
      }

      if (!deploymentResult.ok || !deploymentResult.data) {
        setError(deploymentResult.message || "Could not load deployment details.");
        setLoading(false);
        return;
      }

      const loadedDeployment = deploymentResult.data;
      if (!isClusterConsole && !mayOpenConsole(loadedDeployment.status)) {
        setDeployment(null);
        setCredentials(null);
        setError("Database console is available after the database deploys successfully.");
        setLoading(false);
        return;
      }

      const credentialsResult = isClusterConsole
        ? await fetchClusterConsoleCredentials(clusterNamespace || "", activeDeploymentId)
        : await fetchDatabaseDeploymentCredentials(activeDeploymentId);

      if (cancelled) {
        return;
      }

      if (!credentialsResult.ok || !credentialsResult.data) {
        setError(credentialsResult.message || "Could not load deployment credentials.");
        setLoading(false);
        return;
      }

      const loadedCredentials = credentialsResult.data;

      setDeployment(loadedDeployment);
      setCredentials(loadedCredentials);
      if (isClusterConsole) {
        setAvailableDeployments([loadedDeployment]);
      }
      
      // Phase 1 complete: show the shell
      setLoading(false);

      // Phase 2: Load namespaces in background
      setNamespacesLoading(true);
      const namespacesResult = isClusterConsole
        ? await fetchClusterConsoleNamespaces(clusterNamespace || "", activeDeploymentId)
        : await fetchDatabaseConsoleNamespaces(activeDeploymentId);

      if (cancelled) {
        return;
      }

      if (namespacesResult.ok && namespacesResult.data) {
        const loadedNamespaces = namespacesResult.data;
        setNamespaces(loadedNamespaces);
        setActiveNamespace(loadedNamespaces.items[0]?.id || null);
      } else {
        setExplorerError(namespacesResult.message || "Could not load database objects.");
      }
      
      setNamespacesLoading(false);
    }

    void loadActiveDeployment();

    return () => {
      cancelled = true;
    };
  }, [activeDeploymentId, clusterNamespace, isClusterConsole, reloadToken]);

  useEffect(() => {
    if (!activeDeploymentId || !activeNamespace) {
      const timeoutId = window.setTimeout(() => {
        setObjects(null);
        setActiveObject(null);
      }, 0);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }

    let cancelled = false;
    const namespaceId = activeNamespace;

    async function loadObjects() {
      setObjectsLoading(true);
      const result = isClusterConsole
        ? await fetchClusterConsoleObjects(
            clusterNamespace || "",
            activeDeploymentId,
            namespaceId,
          )
        : await fetchDatabaseConsoleObjects(
            activeDeploymentId,
            namespaceId,
          );

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setExplorerError(result.message || "Could not load database objects.");
        setObjectsLoading(false);
        return;
      }

      const loadedObjects = result.data;

      setObjects(loadedObjects);
      setExplorerError(null);
      setActiveObject((current) =>
        current && loadedObjects.items.some((item) => item.id === current)
          ? current
          : loadedObjects.items[0]?.id || null,
      );
      setExpandedObjectIds((current) => {
        const nextExpandedIds = loadedObjects.items.reduce<Record<string, boolean>>(
          (accumulator, item) => {
            if (current[item.id]) {
              accumulator[item.id] = true;
            }
            return accumulator;
          },
          {},
        );

        if (
          Object.keys(nextExpandedIds).length === 0 &&
          loadedObjects.items[0]?.id
        ) {
          nextExpandedIds[loadedObjects.items[0].id] = true;
        }

        return nextExpandedIds;
      });
      setActiveCursor(null);
      setCursorHistory([]);
      setObjectsLoading(false);
    }

    void loadObjects();

    return () => {
      cancelled = true;
    };
  }, [activeDeploymentId, activeNamespace, clusterNamespace, isClusterConsole, reloadToken]);

  useEffect(() => {
    if (!activeDeploymentId || !activeObject) {
      const timeoutId = window.setTimeout(() => {
        setDataPreview(null);
      }, 0);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }

    let cancelled = false;
    const namespaceId = activeNamespace;
    const objectId = activeObject;

    async function loadPreview() {
      setDataLoading(true);
      const result = isClusterConsole
        ? await fetchClusterConsoleData(clusterNamespace || "", activeDeploymentId, {
            namespace: namespaceId,
            objectName: objectId,
            cursor: activeCursor,
            pageSize: DEFAULT_PAGE_SIZE,
          })
        : await fetchDatabaseConsoleData(activeDeploymentId, {
            namespace: namespaceId,
            objectName: objectId,
            cursor: activeCursor,
            pageSize: DEFAULT_PAGE_SIZE,
          });

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setExplorerError(result.message || "Could not load data preview.");
        setDataLoading(false);
        return;
      }

      const previewData = result.data;
      setDataPreview(previewData);
      setExplorerError(null);
      setObjectColumnCache((current) => ({
        ...current,
        [objectId]: previewData.columns,
      }));
      setDataLoading(false);
    }

    void loadPreview();

    return () => {
      cancelled = true;
    };
  }, [
    activeCursor,
    activeDeploymentId,
    activeNamespace,
    activeObject,
    clusterNamespace,
    isClusterConsole,
    reloadToken,
  ]);

  useEffect(() => {
    if (!isResizingResultsPane) {
      return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (!isResizingResultsPane) return;
      
      const nextHeight = window.innerHeight - event.clientY;
      const minHeight = 44;
      const maxHeight = window.innerHeight - 240; // Leave space for headers

      setResultsPaneHeight(Math.min(Math.max(nextHeight, minHeight), maxHeight));
    };

    const handleMouseUp = () => {
      setIsResizingResultsPane(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    document.body.style.userSelect = "none";
    document.body.style.cursor = "row-resize";

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [isResizingResultsPane]);

  const resolvedEngine = credentials?.engine || deployment?.engine || "";
  const deploymentOptions =
    availableDeployments.length > 0
      ? availableDeployments
      : deployment && mayOpenConsole(deployment.status)
        ? [deployment]
        : [];
  const activeDeploymentOption =
    deploymentOptions.find((item) => item.id === activeDeploymentId) || deployment;
  const engineLabel = normalizeDatabaseEngineLabel(resolvedEngine);
  const engineLogoSrc = resolveDatabaseEngineLogoSrc(resolvedEngine);
  const manualDataSourceFieldSpecs = manualDataSourceEngine
    ? getManualDataSourceFieldSpecs(manualDataSourceEngine)
    : [];
  const manualDataSourceEngineLabel = manualDataSourceEngine
    ? normalizeDatabaseEngineLabel(manualDataSourceEngine)
    : "";
  const manualDataSourceEngineLogo = manualDataSourceEngine
    ? resolveDatabaseEngineLogoSrc(manualDataSourceEngine)
    : null;
  const sqlRunnerEnabled = engineSupportsSqlRunner(
    resolvedEngine,
  );
  const activeQueryTab =
    queryTabs.find((tab) => tab.id === activeQueryTabId) || queryTabs[0] || null;
  const queryText = activeQueryTab?.queryText || "";
  const queryResult = activeQueryTab?.queryResult || null;
  const queryError = activeQueryTab?.queryError || null;
  const queryLoading = Boolean(activeQueryTabId && queryLoadingTabId === activeQueryTabId);
  const projectHref = deployment
    ? isClusterConsole
      ? `/project/${activeDeploymentId}?kind=dbcluster`
      : `/project/${toProjectSlug(deployment.projectName)}`
    : "/dashboard";
  const editorLineCount = Math.max(queryText.split(/\r?\n/).length, 1);
  const editorLineNumbers = Array.from({ length: editorLineCount }, (_, index) => index + 1);
  const resultsColumns =
    workspaceTab === "query"
      ? queryResult?.resultSet
        ? queryResult.columns
        : []
      : dataPreview?.columns || [];
  const resultsRows =
    workspaceTab === "query"
      ? queryResult?.resultSet
        ? queryResult.rows
        : []
      : dataPreview?.rows || [];
  const highlightedSqlMarkup = useMemo(
    () => highlightSqlToHtml(queryText || " "),
    [queryText],
  );
  const syncEditorScroll = () => {
    const textarea = editorTextareaRef.current;
    const highlighted = highlightedEditorRef.current;
    if (!textarea || !highlighted) {
      return;
    }

    highlighted.scrollTop = textarea.scrollTop;
    highlighted.scrollLeft = textarea.scrollLeft;
  };


  useEffect(() => {
    if (
      !objectContextMenu &&
      !explorerActionsMenu &&
      !createMenu &&
      !isDeploymentMenuOpen
    ) {
      return;
    }

    const handleClose = () => {
      setObjectContextMenu(null);
      setExplorerActionsMenu(null);
      setCreateMenu(null);
      setCreateMenuSection(null);
      setIsDeploymentMenuOpen(false);
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setObjectContextMenu(null);
        setExplorerActionsMenu(null);
        setCreateMenu(null);
        setCreateMenuSection(null);
        setIsDeploymentMenuOpen(false);
      }
    };

    window.addEventListener("click", handleClose);
    window.addEventListener("contextmenu", handleClose);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("click", handleClose);
      window.removeEventListener("contextmenu", handleClose);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [createMenu, explorerActionsMenu, isDeploymentMenuOpen, objectContextMenu]);

  const handleCloseManualDataSourceModal = useCallback(() => {
    setManualDataSourceEngine(null);
    setManualDataSourceForm(null);
    setManualDataSourceError(null);
  }, []);

  useEffect(() => {
    if (!manualDataSourceEngine) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleCloseManualDataSourceModal();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [handleCloseManualDataSourceModal, manualDataSourceEngine]);

  useEffect(() => {
    if (!activeNamespace) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setExpandedNamespaceIds((current) => ({
        ...current,
        [activeNamespace]: true,
      }));
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [activeNamespace]);

  useEffect(() => {
    if (!activeDeploymentId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setExpandedDeploymentIds((current) => ({
        ...current,
        [activeDeploymentId]: true,
      }));
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [activeDeploymentId]);

  const fetchObjectPreview = async (
    namespaceId: string | null,
    objectId: string,
    cursor: string | null = null,
  ) => {
    if (!activeDeploymentId) {
      return {
        ok: false,
        data: null,
        message: "No active deployment selected.",
        status: 400,
      };
    }

    setDataLoading(true);
    const previewResult = isClusterConsole
      ? await fetchClusterConsoleData(clusterNamespace || "", activeDeploymentId, {
          namespace: namespaceId,
          objectName: objectId,
          cursor,
          pageSize: DEFAULT_PAGE_SIZE,
        })
      : await fetchDatabaseConsoleData(activeDeploymentId, {
          namespace: namespaceId,
          objectName: objectId,
          cursor,
          pageSize: DEFAULT_PAGE_SIZE,
        });

    if (previewResult.ok && previewResult.data) {
      const previewData = previewResult.data;
      setDataPreview(previewData);
      setObjectColumnCache((current) => ({
        ...current,
        [objectId]: previewData.columns,
      }));
    }

    setDataLoading(false);
    return previewResult;
  };

  const refreshExplorerAndPreview = async () => {
    if (!activeDeploymentId) {
      return;
    }

    setNamespacesLoading(true);
    const namespacesResult = isClusterConsole
      ? await fetchClusterConsoleNamespaces(clusterNamespace || "", activeDeploymentId)
      : await fetchDatabaseConsoleNamespaces(
          activeDeploymentId,
        );
    let nextNamespace = activeNamespace;

    if (namespacesResult.ok && namespacesResult.data) {
      const nextNamespaces = namespacesResult.data;
      setNamespaces(nextNamespaces);

      if (
        !nextNamespace ||
        !nextNamespaces.items.some((item) => item.id === nextNamespace)
      ) {
        nextNamespace = nextNamespaces.items[0]?.id || null;
        setActiveNamespace(nextNamespace);
      }
    }

    setNamespacesLoading(false);

    if (!nextNamespace) {
      setObjects(null);
      setActiveObject(null);
      setDataPreview(null);
      return;
    }

    setObjectsLoading(true);
    const objectsResult = isClusterConsole
      ? await fetchClusterConsoleObjects(
          clusterNamespace || "",
          activeDeploymentId,
          nextNamespace,
        )
      : await fetchDatabaseConsoleObjects(
          activeDeploymentId,
          nextNamespace,
        );

    if (!objectsResult.ok || !objectsResult.data) {
      setObjectsLoading(false);
      return;
    }

    const nextObjects = objectsResult.data;
    setObjects(nextObjects);
    setObjectsLoading(false);

    let nextObject = activeObject;
    if (!nextObject || !nextObjects.items.some((item) => item.id === nextObject)) {
      nextObject = nextObjects.items[0]?.id || null;
      setActiveObject(nextObject);
      setActiveCursor(null);
      setCursorHistory([]);
    }

    if (!nextObject) {
      setDataPreview(null);
      return;
    }

    await fetchObjectPreview(
      nextNamespace,
      nextObject,
      nextObject === activeObject ? activeCursor : null,
    );
  };

  const handleRefreshWorkspace = () => {
    if (!activeNamespace && !activeObject) {
      setReloadToken((current) => current + 1);
      return;
    }

    void refreshExplorerAndPreview();
  };

  const updateQueryTab = (
    tabId: string,
    updater: (tab: QueryConsoleTabRecord) => QueryConsoleTabRecord,
  ) => {
    setQueryTabs((current) =>
      current.map((tab) => (tab.id === tabId ? updater(tab) : tab)),
    );
  };

  const createQueryTemplate = () => {
    if (normalizeDatabaseEngineId(resolvedEngine) === "mongodb") {
      if (activeObject) {
        const collectionRef = /^[A-Za-z0-9_$-]+$/.test(activeObject)
          ? `db.${activeObject}`
          : `db.getCollection(${JSON.stringify(activeObject)})`;
        return `${collectionRef}.find({}).limit(${DEFAULT_PAGE_SIZE});`;
      }

      return `db.createCollection("items");\n\ndb.items.insertOne({ "name": "demo", "createdAt": { "$date": "${new Date().toISOString()}" } });\n\ndb.items.find({}).limit(${DEFAULT_PAGE_SIZE});`;
    }

    if (!activeObject) {
      return "";
    }

    return `select * from ${
      activeNamespace
        ? `${quoteExplorerIdentifier(
            normalizeDatabaseEngineId(resolvedEngine),
            activeNamespace,
          )}.`
        : ""
    }${quoteExplorerIdentifier(
      normalizeDatabaseEngineId(resolvedEngine),
      activeObject,
    )}\nlimit ${DEFAULT_PAGE_SIZE};`;
  };

  const focusQueryEditor = () => {
    window.requestAnimationFrame(() => {
      editorTextareaRef.current?.focus();
    });
  };

  const handleOpenNewQuery = () => {
    if (!sqlRunnerEnabled) {
      setWorkspaceTab("preview");
      return;
    }

    const nextTabNumber =
      queryTabs.length === 0 ? 1 : nextQueryTabNumberRef.current;
    nextQueryTabNumberRef.current = nextTabNumber + 1;
    const nextTabId = `console-${nextTabNumber}`;

    setQueryTabs((current) => [
      ...current,
      {
        id: nextTabId,
        title: `console ${nextTabNumber}`,
        queryText: createQueryTemplate(),
        queryResult: null,
        queryError: null,
      },
    ]);
    setActiveQueryTabId(nextTabId);
    setWorkspaceTab("query");
    setCreateMenu(null);
    setCreateMenuSection(null);
    focusQueryEditor();
  };

  const handleShowPreview = () => {
    if (activeObject) {
      setWorkspaceTab("preview");
      if (!dataPreview || dataPreview.objectName !== activeObject) {
        void fetchObjectPreview(activeNamespace, activeObject, null);
      }
    }
  };

  const handleSelectDeploymentSource = (nextDeploymentId: string) => {
    if (nextDeploymentId === activeDeploymentId) {
      setCreateMenu(null);
      setCreateMenuSection(null);
      setIsDeploymentMenuOpen(false);
      return;
    }

    setCreateMenu(null);
    setCreateMenuSection(null);
    setIsDeploymentMenuOpen(false);
    setExpandedDeploymentIds((current) => ({
      ...current,
      [nextDeploymentId]: true,
    }));
    setActiveDeploymentId(nextDeploymentId);
    window.history.replaceState(
      null,
      "",
      `/database-deployments/${encodeURIComponent(nextDeploymentId)}/console`,
    );
  };

  const handleOpenManualDataSourceModal = (engine: ManualDataSourceEngine) => {
    setCreateMenu(null);
    setCreateMenuSection(null);
    setManualDataSourceEngine(engine);
    setManualDataSourceForm(createManualDataSourceFormState(engine));
    setManualDataSourceError(null);
  };

  const handleUpdateManualDataSourceField = (
    field: keyof ManualDataSourceFormState,
    value: string | boolean,
  ) => {
    setManualDataSourceForm((current) =>
      current
        ? {
            ...current,
            [field]: value,
          }
        : current,
    );
  };

  const handleSaveManualDataSource = () => {
    if (!manualDataSourceEngine || !manualDataSourceForm) {
      return;
    }

    const requiredFields = getManualDataSourceFieldSpecs(
      manualDataSourceEngine,
    ).filter((field) => field.required);

    const firstMissingField = requiredFields.find((field) => {
      const value = manualDataSourceForm[field.id];
      return typeof value === "string" ? value.trim().length === 0 : !value;
    });

    if (firstMissingField) {
      setManualDataSourceError(`${firstMissingField.label} is required.`);
      return;
    }

    setManualDataSources((current) => [
      ...current,
      {
        id: `manual-source-${Date.now()}`,
        engine: manualDataSourceEngine,
        name: manualDataSourceForm.name.trim(),
        host: manualDataSourceForm.host.trim(),
        port: manualDataSourceForm.port.trim(),
        username: manualDataSourceForm.username.trim(),
        password: manualDataSourceForm.password,
        databaseName: manualDataSourceForm.databaseName.trim(),
        serviceName: manualDataSourceForm.serviceName.trim(),
        tlsEnabled: manualDataSourceForm.tlsEnabled,
      },
    ]);

    const nextTabNumber =
      queryTabs.length === 0 ? 1 : nextQueryTabNumberRef.current;
    nextQueryTabNumberRef.current = nextTabNumber + 1;
    const nextTabId = `console-${nextTabNumber}`;

    setQueryTabs((current) => [
      ...current,
      {
        id: nextTabId,
        title: manualDataSourceForm.name.trim() || `console ${nextTabNumber}`,
        queryText: "",
        queryResult: null,
        queryError:
          "Custom data source saved locally. Backend connectivity for manual sources is not wired yet.",
      },
    ]);
    setActiveQueryTabId(nextTabId);
    setWorkspaceTab("query");
    handleCloseManualDataSourceModal();
  };

  const handleCloseQueryTab = (tabId: string) => {
    const closingIndex = queryTabs.findIndex((tab) => tab.id === tabId);
    const remainingTabs = queryTabs.filter((tab) => tab.id !== tabId);
    const nextActiveTab =
      remainingTabs[Math.max(0, Math.min(closingIndex, remainingTabs.length - 1))];

    setQueryTabs(remainingTabs);
    setActiveQueryTabId(nextActiveTab?.id || null);
    if (remainingTabs.length === 0) {
      nextQueryTabNumberRef.current = 1;
    }
    setQueryLoadingTabId((current) => (current === tabId ? null : current));
  };

  const handleToggleObjectExpanded = (objectId: string) => {
    const nextExpanded = !expandedObjectIds[objectId];
    setExpandedObjectIds((current) => ({
      ...current,
      [objectId]: nextExpanded,
    }));

    if (!nextExpanded) {
      return;
    }

    if (activeObject !== objectId) {
      setActiveObject(objectId);
      setActiveCursor(null);
      setCursorHistory([]);
      setDataPreview(null);
      setWorkspaceTab("preview");
      return;
    }

    if (!objectColumnCache[objectId]) {
      void fetchObjectPreview(activeNamespace, objectId, null);
    }
  };

  const handleFocusObject = (objectId: string) => {
    setActiveObject(objectId);
    setActiveCursor(null);
    setCursorHistory([]);
    setWorkspaceTab("preview");
    setExpandedObjectIds((current) => ({
      ...current,
      [objectId]: true,
    }));

    if (activeObject === objectId) {
      void fetchObjectPreview(activeNamespace, objectId, null);
    }
  };

  const openObjectActionsMenu = ({
    objectId,
    objectLabel,
    objectType,
    namespaceId,
    x,
    y,
  }: {
    objectId: string;
    objectLabel: string;
    objectType: string;
    namespaceId: string | null;
    x: number;
    y: number;
  }) => {
    setExplorerActionsMenu(null);
    setObjectContextMenu({
      objectId,
      objectLabel,
      objectType,
      namespaceId,
      x,
      y,
    });
  };

  const handleRefreshObject = (namespaceId: string | null, objectId: string) => {
    setObjectContextMenu(null);
    setExpandedObjectIds((current) => ({
      ...current,
      [objectId]: true,
    }));
    setActiveObject(objectId);
    setActiveCursor(null);
    setCursorHistory([]);
    setWorkspaceTab("preview");
    void fetchObjectPreview(namespaceId, objectId, null);
  };

  const handleDropObject = async () => {
    if (!objectContextMenu) {
      return;
    }

    if (!activeQueryTabId) {
      handleOpenNewQuery();
      return;
    }

    if (!activeDeploymentId) {
      return;
    }

    const statement = buildDropObjectStatement(
      normalizeDatabaseEngineId(resolvedEngine),
      objectContextMenu.namespaceId,
      objectContextMenu.objectLabel,
      objectContextMenu.objectType,
    );

    if (!statement) {
      setObjectContextMenu(null);
      return;
    }

    const confirmed = window.confirm(
      translateNow(`Drop ${objectContextMenu.objectType} "${objectContextMenu.objectLabel}"? This cannot be undone.`),
    );

    if (!confirmed) {
      setObjectContextMenu(null);
      return;
    }

    setObjectContextMenu(null);
    setWorkspaceTab("query");
    setQueryLoadingTabId(activeQueryTabId);
    updateQueryTab(activeQueryTabId, (tab) => ({
      ...tab,
      queryText: statement,
      queryError: null,
      queryResult: null,
    }));

    const result = isClusterConsole
      ? await runClusterConsoleQuery(clusterNamespace || "", activeDeploymentId, statement)
      : await runDatabaseConsoleQuery(activeDeploymentId, statement);
    if (!result.ok || !result.data) {
      updateQueryTab(activeQueryTabId, (tab) => ({
        ...tab,
        queryResult: null,
        queryError: result.message || "Could not drop the object.",
      }));
      setQueryLoadingTabId(null);
      return;
    }

    updateQueryTab(activeQueryTabId, (tab) => ({
      ...tab,
      queryResult: result.data,
      queryError: null,
    }));
    setQueryLoadingTabId(null);
    setExpandedObjectIds((current) => {
      const nextExpandedIds = { ...current };
      delete nextExpandedIds[objectContextMenu.objectId];
      return nextExpandedIds;
    });
    void refreshExplorerAndPreview();
  };

  const toggleNamespace = (namespaceId: string, isActive: boolean) => {
    setExpandedNamespaceIds((current) => {
      const currentlyExpanded = current[namespaceId] ?? isActive;
      return {
        ...current,
        [namespaceId]: isActive ? !currentlyExpanded : true,
      };
    });

    setActiveNamespace(namespaceId);
    setActiveObject(null);
    setDataPreview(null);
    setWorkspaceTab("preview");
  };

  const handleTestConnection = async () => {
    if (!activeDeploymentId) {
      return;
    }

    setTestLoading(true);
    const result = isClusterConsole
      ? await testClusterConsoleConnection(clusterNamespace || "", activeDeploymentId)
      : await testDatabaseConsoleConnection(activeDeploymentId);
    if (!result.ok || !result.data) {
      setConnectionTest({
        engine: resolvedEngine,
        success: false,
        message: result.message || "Could not test the database connection.",
        serverVersion: null,
      });
      setTestLoading(false);
      return;
    }

    const testResult = result.data;
    setConnectionTest(testResult);
    setTestLoading(false);
  };

  const handleRunQuery = async () => {
    if (!activeQueryTabId || !activeQueryTab) {
      handleOpenNewQuery();
      return;
    }

    if (!activeDeploymentId) {
      return;
    }

    if (!queryText.trim()) {
      updateQueryTab(activeQueryTabId, (tab) => ({
        ...tab,
        queryError: "Write a query before running it.",
      }));
      setWorkspaceTab("query");
      return;
    }

    setQueryLoadingTabId(activeQueryTabId);
    updateQueryTab(activeQueryTabId, (tab) => ({
      ...tab,
      queryError: null,
      queryResult: null,
    }));
    setWorkspaceTab("query");
    
    let queryToRun = queryText;
    const textarea = editorTextareaRef.current;
    if (textarea) {
      const selection = queryText.substring(textarea.selectionStart, textarea.selectionEnd);
      if (selection.trim()) {
        queryToRun = selection;
      }
    }

    const result = isClusterConsole
      ? await runClusterConsoleQuery(clusterNamespace || "", activeDeploymentId, queryToRun)
      : await runDatabaseConsoleQuery(activeDeploymentId, queryToRun);
    if (!result.ok || !result.data) {
      updateQueryTab(activeQueryTabId, (tab) => ({
        ...tab,
        queryResult: null,
        queryError: result.message || "Could not run the query.",
      }));
      setQueryLoadingTabId(null);
      return;
    }

    updateQueryTab(activeQueryTabId, (tab) => ({
      ...tab,
      queryResult: result.data,
      queryError: null,
    }));
    setQueryLoadingTabId(null);

    if (!result.data.resultSet) {
      void refreshExplorerAndPreview();
    }
  };

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void handleRunQuery();
    }

    if (event.key === "Tab") {
      event.preventDefault();
      const textarea = event.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const value = textarea.value;

      const nextValue = value.substring(0, start) + "  " + value.substring(end);
      if (activeQueryTabId) {
        updateQueryTab(activeQueryTabId, (tab) => ({
          ...tab,
          queryText: nextValue,
        }));
      }

      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      }, 0);
    }
  };

  const handleNextPage = () => {
    if (!dataPreview?.nextCursor) {
      return;
    }

    setCursorHistory((current) => [...current, activeCursor]);
    setActiveCursor(dataPreview.nextCursor);
  };

  const handlePreviousPage = () => {
    if (cursorHistory.length === 0) {
      return;
    }

    const previousCursor = cursorHistory[cursorHistory.length - 1] ?? null;
    setCursorHistory((current) => current.slice(0, -1));
    setActiveCursor(previousCursor);
  };

  const handleExpandAllObjects = () => {
    if (!objects?.items.length) {
      return;
    }

    setExpandedObjectIds(
      objects.items.reduce<Record<string, boolean>>((accumulator, item) => {
        accumulator[item.id] = true;
        return accumulator;
      }, {}),
    );
    setExplorerActionsMenu(null);
  };

  const handleCollapseAllObjects = () => {
    setExpandedObjectIds({});
    setExplorerActionsMenu(null);
  };

  if (loading) {
    return (
      <RouteLoader
        title="database console"
        description={t("Preparing the database console workspace.")}
      />
    );
  }

  if (!deployment || !credentials || error) {
    return (
      <section
        className="grid gap-4"
        style={{
          minHeight: "100vh",
          padding: "24px",
          background: CONSOLE_COLORS.background,
          alignContent: "center",
        }}
      >
        <div
          className="grid gap-2"
          style={{
            maxWidth: 920,
            margin: "0 auto",
            padding: "22px 20px",
            borderRadius: borderRadius.xl,
            border: `1px solid ${CONSOLE_COLORS.border}`,
            background: "rgba(225, 29, 72,0.12)",
          }}
        >
          <h1 style={{ ...typography.subtitle, margin: 0, color: CONSOLE_COLORS.text }}>
            {t("Could not open database console")}
          </h1>
          <p style={{ ...typography.bodySm, margin: 0, color: CONSOLE_COLORS.muted }}>
            {t(error) || t("The console needs deployment and credential details before it can start.")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="w-full"
      style={{
        height: "100vh",
        padding: 0,
        overflow: "hidden",
        background: CONSOLE_COLORS.panel,
      }}
    >
      <style jsx global>{`
        .console-editor-textarea::selection {
          background: rgba(59, 130, 246, 0.24) !important;
          color: inherit !important;
        }
        .console-editor-textarea::-moz-selection {
          background: rgba(59, 130, 246, 0.24) !important;
          color: inherit !important;
        }
      `}</style>
      <div
        style={{
          width: "100%",
          height: "100vh",
          minHeight: 0,
          display: "grid",
          gridTemplateRows: "1fr",
        }}
      >
      <div
        className={isExplorerVisible ? "grid grid-cols-1 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]" : "grid grid-cols-1"}
        style={{
          height: "100%",
          minHeight: 0,
        }}
      >
        {isExplorerVisible ? (
        <aside
          className="grid content-start overflow-hidden"
          style={{
            minHeight: 0,
            borderRight: `1px solid ${CONSOLE_COLORS.border}`,
            background: CONSOLE_COLORS.panel,
          }}
        >
          <div
            className="flex items-center justify-between gap-3"
            style={{
              minHeight: 54,
              padding: "0 16px",
              borderBottom: `1px solid ${CONSOLE_COLORS.border}`,
            }}
          >
            <span style={{ ...typography.bodyStrong, color: CONSOLE_COLORS.text, fontSize: 14 }}>
              {t("Database Explorer")}
            </span>
            <div className="flex items-center gap-2">
              {namespacesLoading || objectsLoading ? (
                <LoaderCircle size={15} className="animate-spin" style={{ color: CONSOLE_COLORS.muted }} />
              ) : null}
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  const rect = event.currentTarget.getBoundingClientRect();
                  setObjectContextMenu(null);
                  setExplorerActionsMenu((current) =>
                    current
                      ? null
                      : {
                          x: rect.right - 170,
                          y: rect.bottom + 8,
                        },
                  );
                }}
                className="inline-flex h-8 w-8 items-center justify-center border-0"
                style={{
                  borderRadius: 12,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.muted,
                  cursor: "pointer",
                }}
                aria-label={t("Explorer actions")}
                title={t("Explorer actions")}
              >
                <MoreVertical size={16} />
              </button>
            </div>
          </div>

          <div
            className="flex items-center gap-2 flex-wrap"
            style={{
              minHeight: 48,
              padding: "8px 12px",
              borderBottom: `1px solid ${CONSOLE_COLORS.border}`,
            }}
          >
            {[{
              icon: <RefreshCcw size={14} />,
              label: "Refresh",
              onClick: handleRefreshWorkspace,
            }, {
              icon: <Search size={14} />,
              label: "Preview",
              onClick: handleShowPreview,
            }].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="inline-flex h-8 w-8 items-center justify-center border-0"
                style={{
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.muted,
                  cursor: "pointer",
                }}
                aria-label={t(item.label)}
                title={t(item.label)}
              >
                {item.icon}
              </button>
            ))}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                const rect = event.currentTarget.getBoundingClientRect();
                setExplorerActionsMenu(null);
                setObjectContextMenu(null);
                setCreateMenu((current) =>
                  current
                    ? null
                    : {
                        x: rect.left,
                        y: rect.bottom + 8,
                      },
                );
                setCreateMenuSection(null);
              }}
              className="inline-flex h-8 w-8 items-center justify-center border-0"
              style={{
                borderRadius: 12,
                background: CONSOLE_COLORS.panelSoft,
                color: CONSOLE_COLORS.muted,
                cursor: "pointer",
                order: -1,
              }}
              aria-label={t("New")}
              title={t("New")}
            >
              <Plus size={14} />
            </button>
          </div>

          <div
            className="grid gap-1"
            style={{
              minHeight: 0,
              padding: "10px 8px 14px",
              overflowY: "auto",
            }}
          >
            {deploymentOptions.map((deploymentItem) => {
              const itemActive = deploymentItem.id === activeDeploymentId;
              const itemExpanded =
                expandedDeploymentIds[deploymentItem.id] ?? itemActive;
              const itemLogo = resolveDatabaseEngineLogoSrc(deploymentItem.engine);
              const itemReady = Boolean(
                deploymentItem.serviceHost && deploymentItem.servicePort,
              );

              return (
                <div key={`explorer-deployment-${deploymentItem.id}`} className="grid gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (itemActive) {
                        setExpandedDeploymentIds((current) => ({
                          ...current,
                          [deploymentItem.id]: !itemExpanded,
                        }));
                        return;
                      }

                      handleSelectDeploymentSource(deploymentItem.id);
                    }}
                    className="flex items-center gap-2 border-0 text-left"
                    style={{
                      minHeight: 40,
                      padding: "0 10px",
                      borderRadius: 9999,
                      background: itemActive
                        ? CONSOLE_COLORS.accentSoft
                        : "transparent",
                      color: CONSOLE_COLORS.text,
                      cursor: itemReady ? "pointer" : "not-allowed",
                      opacity: itemReady || itemActive ? 1 : 0.58,
                      ...typography.bodyStrong,
                      transition: "background 180ms ease-out, color 180ms ease-out",
                    }}
                    title={`${deploymentItem.projectName} · ${deploymentItem.databaseName}`}
                  >
                    <ChevronDown
                      size={14}
                      style={{
                        color: CONSOLE_COLORS.muted,
                        transform: itemExpanded
                          ? "rotate(0deg)"
                          : "rotate(-90deg)",
                        transition: "transform 180ms ease-out",
                      }}
                    />
                    {itemLogo ? (
                      <Image
                        src={itemLogo}
                        alt={`${normalizeDatabaseEngineLabel(deploymentItem.engine)} logo`}
                        width={15}
                        height={15}
                        style={{ width: 15, height: 15, objectFit: "contain" }}
                      />
                    ) : (
                      <Database size={15} style={{ color: CONSOLE_COLORS.accent }} />
                    )}
                    <div className="grid gap-0.5" style={{ minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {deploymentItem.databaseName}
                      </span>
                      <span
                        style={{
                          ...typography.caption,
                          color: CONSOLE_COLORS.muted,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {deploymentItem.projectName}
                      </span>
                    </div>
                    <span
                      style={{
                        padding: "0 7px",
                        borderRadius: 9999,
                        background: CONSOLE_COLORS.panelSoft,
                        color: CONSOLE_COLORS.muted,
                        ...typography.caption,
                      }}
                    >
                      {itemActive
                        ? activeNamespace && objects?.items.length
                          ? `${objects.items.length}`
                          : `${namespaces?.items.length || 0}`
                        : ""}
                    </span>
                  </button>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateRows: itemExpanded && itemActive ? "1fr" : "0fr",
                      transition: "grid-template-rows 180ms ease-out, opacity 180ms ease-out",
                      opacity: itemExpanded && itemActive ? 1 : 0,
                    }}
                  >
                    <div className="grid gap-1" style={{ paddingLeft: 14, overflow: "hidden" }}>
                      {(namespaces?.items || []).map((namespaceItem) => {
                        const namespaceActive = namespaceItem.id === activeNamespace;
                        const namespaceExpanded =
                          namespaceActive &&
                          (expandedNamespaceIds[namespaceItem.id] ?? namespaceActive);
                        return (
                          <div key={`${deploymentItem.id}-${namespaceItem.id}`} className="grid gap-1">
                            <button
                              type="button"
                              onClick={() => toggleNamespace(namespaceItem.id, namespaceActive)}
                              className="flex items-center gap-2 border-0 text-left"
                              style={{
                                minHeight: 34,
                                padding: "0 10px",
                                borderRadius: 9999,
                                background: namespaceActive
                                  ? CONSOLE_COLORS.accentSoft
                                  : "transparent",
                                color: CONSOLE_COLORS.text,
                                cursor: "pointer",
                                ...typography.bodySm,
                                transition: "background 180ms ease-out, color 180ms ease-out",
                              }}
                            >
                              <ChevronDown
                                size={14}
                                style={{
                                  color: namespaceActive
                                    ? CONSOLE_COLORS.accent
                                    : CONSOLE_COLORS.muted,
                                  transform: namespaceExpanded
                                    ? "rotate(0deg)"
                                    : "rotate(-90deg)",
                                  transition: "transform 180ms ease-out",
                                }}
                              />
                              <Folder size={14} style={{ color: CONSOLE_COLORS.muted }} />
                              <span style={{ flex: 1, minWidth: 0 }}>
                                {namespaceItem.label}
                              </span>
                            </button>

                            <div
                              style={{
                                display: "grid",
                                gridTemplateRows: namespaceExpanded ? "1fr" : "0fr",
                                transition:
                                  "grid-template-rows 180ms ease-out, opacity 180ms ease-out",
                                opacity: namespaceExpanded ? 1 : 0,
                              }}
                            >
                              <div
                                className="grid gap-1"
                                style={{ paddingLeft: 14, overflow: "hidden" }}
                              >
                                {(objects?.items || []).map((objectItem) => {
                                  const objectActive = objectItem.id === activeObject;
                                  const objectExpanded = Boolean(
                                    expandedObjectIds[objectItem.id],
                                  );
                                  const objectColumns =
                                    objectColumnCache[objectItem.id] ||
                                    (dataPreview?.objectName === objectItem.id
                                      ? dataPreview.columns
                                      : []);
                                  const objectColumnsLoading =
                                    objectExpanded &&
                                    objectActive &&
                                    dataLoading &&
                                    objectColumns.length === 0;
                                  return (
                                    <div
                                      key={`${deploymentItem.id}-${objectItem.id}`}
                                      className="grid gap-1"
                                    >
                                      <div
                                        onContextMenu={(event) => {
                                          event.preventDefault();
                                          openObjectActionsMenu({
                                            objectId: objectItem.id,
                                            objectLabel: objectItem.label,
                                            objectType: objectItem.type,
                                            namespaceId: objectItem.namespace,
                                            x: event.clientX,
                                            y: event.clientY,
                                          });
                                        }}
                                        className="flex items-center gap-1"
                                        style={{
                                          minHeight: 32,
                                          padding: "0 6px 0 2px",
                                          borderRadius: 9999,
                                        }}
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleToggleObjectExpanded(objectItem.id)
                                          }
                                          className="inline-flex h-7 w-7 items-center justify-center border-0"
                                          style={{
                                            borderRadius: 9999,
                                            background: "transparent",
                                            color: CONSOLE_COLORS.muted,
                                            cursor: "pointer",
                                            flexShrink: 0,
                                          }}
                                          aria-label={
                                            objectExpanded
                                              ? t("Collapse {0}", [objectItem.label])
                                              : t("Expand {0}", [objectItem.label])
                                          }
                                          title={
                                            objectExpanded
                                              ? t("Collapse {0}", [objectItem.label])
                                              : t("Expand {0}", [objectItem.label])
                                          }
                                        >
                                          <ChevronRight
                                            size={13}
                                            style={{
                                              transform: objectExpanded
                                                ? "rotate(90deg)"
                                                : "rotate(0deg)",
                                              transition: "transform 180ms ease-out",
                                            }}
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleFocusObject(objectItem.id)}
                                          className="flex min-h-8 flex-1 items-center gap-2 border-0 text-left"
                                          style={{
                                            padding: "0 8px",
                                            borderRadius: 9999,
                                            background: "transparent",
                                            color: CONSOLE_COLORS.text,
                                            cursor: "pointer",
                                            ...typography.bodySm,
                                            transition:
                                              "background 180ms ease-out, color 180ms ease-out",
                                          }}
                                        >
                                          <FolderTree
                                            size={13}
                                            style={{ color: CONSOLE_COLORS.muted }}
                                          />
                                          <span style={{ flex: 1, minWidth: 0 }}>
                                            {objectItem.label}
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(event) => {
                                            event.stopPropagation();
                                            const rect =
                                              event.currentTarget.getBoundingClientRect();
                                            openObjectActionsMenu({
                                              objectId: objectItem.id,
                                              objectLabel: objectItem.label,
                                              objectType: objectItem.type,
                                              namespaceId: objectItem.namespace,
                                              x: rect.right - 164,
                                              y: rect.bottom + 6,
                                            });
                                          }}
                                          className="inline-flex h-7 w-7 items-center justify-center border-0"
                                          style={{
                                            borderRadius: 12,
                                            background: "transparent",
                                            color: CONSOLE_COLORS.muted,
                                            cursor: "pointer",
                                            flexShrink: 0,
                                          }}
                                          aria-label={t("Actions for {0}", [objectItem.label])}
                                          title={t("Actions for {0}", [objectItem.label])}
                                        >
                                          <MoreVertical size={13} />
                                        </button>
                                      </div>

                                      <div
                                        style={{
                                          display: "grid",
                                          gridTemplateRows: objectExpanded ? "1fr" : "0fr",
                                          transition:
                                            "grid-template-rows 180ms ease-out, opacity 180ms ease-out",
                                          opacity: objectExpanded ? 1 : 0,
                                        }}
                                      >
                                        <div
                                          className="grid gap-1"
                                          style={{ paddingLeft: 18, overflow: "hidden" }}
                                        >
                                          {objectColumnsLoading ? (
                                            <div
                                              className="inline-flex items-center gap-2"
                                              style={{
                                                minHeight: 28,
                                                padding: "0 10px",
                                                color: CONSOLE_COLORS.muted,
                                                ...typography.caption,
                                              }}
                                            >
                                              <LoaderCircle
                                                size={12}
                                                className="animate-spin"
                                              />
                                              {t("Loading columns…")}
                                            </div>
                                          ) : null}
                                          {(objectExpanded ? objectColumns : []).map(
                                            (column) => (
                                              <div
                                                key={`${objectItem.id}-${column.id}`}
                                                className="flex items-center gap-2"
                                                style={{
                                                  minHeight: 28,
                                                  padding: "0 10px",
                                                  borderRadius: 9999,
                                                  color: CONSOLE_COLORS.muted,
                                                  ...typography.caption,
                                                  textTransform: "none",
                                                }}
                                              >
                                                <span
                                                  style={{
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: 999,
                                                    background: CONSOLE_COLORS.border,
                                                    flexShrink: 0,
                                                  }}
                                                />
                                                <span
                                                  style={{
                                                    flex: 1,
                                                    minWidth: 0,
                                                    color: CONSOLE_COLORS.text,
                                                    ...typography.bodySm,
                                                  }}
                                                >
                                                  {column.label}
                                                </span>
                                                <span
                                                  style={{ color: CONSOLE_COLORS.muted }}
                                                >
                                                  {column.type}
                                                </span>
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
        ) : null}

        <div
          className="flex flex-col"
          style={{
            height: "100vh",
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          {/* Header area with gap */}
          <div className="flex-none grid gap-3" style={{ paddingBottom: 12 }}>
          {explorerError ? (
            <p
              role="alert"
              className="m-0 rounded-xl px-3 py-2 text-sm [overflow-wrap:anywhere]"
              style={{ background: "rgba(225, 29, 72,0.14)", color: CONSOLE_COLORS.danger }}
            >
              {t(explorerError)}
            </p>
          ) : null}
          <div
            className="flex items-center justify-between gap-2 flex-wrap"
            style={{
              minHeight: 54,
              padding: "0 10px",
              borderRadius: 16,
              border: `1px solid ${CONSOLE_COLORS.border}`,
              background: CONSOLE_COLORS.panel,
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Link
                href={projectHref}
                className="inline-flex items-center justify-center no-underline"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.text,
                }}
                aria-label={t("Back to project")}
              >
                <ChevronLeft size={17} />
              </Link>
              <div
                className="inline-flex items-center gap-2"
                style={{
                  minHeight: 34,
                  padding: "0 12px",
                  borderRadius: 9999,
                  border: `1px solid ${CONSOLE_COLORS.border}`,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.text,
                  ...typography.bodyStrong,
                }}
              >
                {engineLogoSrc ? (
                  <Image
                    src={engineLogoSrc}
                    alt={`${engineLabel} logo`}
                    width={15}
                    height={15}
                    style={{ width: 15, height: 15, objectFit: "contain" }}
                  />
                ) : (
                  <Database size={15} style={{ color: CONSOLE_COLORS.accent }} />
                )}
                console
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {connectionTest ? (
                <span
                  className="inline-flex items-center gap-2"
                  style={{
                    minHeight: 34,
                    padding: "0 10px",
                    borderRadius: 9999,
                    background: connectionTest.success
                      ? "rgba(34,197,94,0.14)"
                      : "rgba(225, 29, 72,0.14)",
                    color: connectionTest.success ? CONSOLE_COLORS.success : CONSOLE_COLORS.danger,
                    ...typography.caption,
                  }}
                >
                  <ShieldCheck size={14} />
                  {connectionTest.success ? t("Connected") : t("Connection failed")}
                </span>
              ) : null}
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setCreateMenu(null);
                    setCreateMenuSection(null);
                    setObjectContextMenu(null);
                    setExplorerActionsMenu(null);
                    setIsDeploymentMenuOpen((current) => !current);
                  }}
                  className="inline-flex items-center gap-2 border-0"
                  style={{
                    minHeight: 34,
                    padding: "0 10px",
                    borderRadius: 9999,
                    border: `1px solid ${CONSOLE_COLORS.border}`,
                    background: CONSOLE_COLORS.panelSoft,
                    color: CONSOLE_COLORS.muted,
                    cursor: "pointer",
                    ...typography.caption,
                  }}
                >
                  {deploymentSwitcherLoading ? (
                    <LoaderCircle size={13} className="animate-spin" />
                  ) : null}
                  <span
                    style={{
                      maxWidth: 220,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {activeDeploymentOption?.databaseName ||
                      credentials.databaseName ||
                      deployment.databaseName}
                  </span>
                  <ChevronDown
                    size={14}
                    style={{
                      color: CONSOLE_COLORS.muted,
                      transform: isDeploymentMenuOpen
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                      transition: "transform 180ms ease-out",
                    }}
                  />
                </button>

                {isDeploymentMenuOpen ? (
                  <div
                    onClick={(event) => event.stopPropagation()}
                    style={{
                      position: "absolute",
                      top: "calc(100% + 8px)",
                      right: 0,
                      zIndex: 40,
                      width: 320,
                      maxHeight: 320,
                      overflowY: "auto",
                      padding: 8,
                      borderRadius: 16,
                      border: `1px solid ${CONSOLE_COLORS.border}`,
                      background: CONSOLE_COLORS.panel,
                      boxShadow: "var(--glass-panel-shadow)",
                    }}
                  >
                    <div className="grid gap-1">
                      {deploymentOptions.map((item) => {
                        const itemActive = item.id === activeDeploymentId;
                        const itemReady = Boolean(item.serviceHost && item.servicePort);
                        const itemLogo = resolveDatabaseEngineLogoSrc(item.engine);

                        return (
                          <button
                            key={`deployment-option-${item.id}`}
                            type="button"
                            onClick={() =>
                              itemReady
                                ? handleSelectDeploymentSource(item.id)
                                : undefined
                            }
                            className="flex w-full items-center gap-3 border-0 text-left"
                            style={{
                              minHeight: 44,
                              padding: "0 12px",
                              borderRadius: 9999,
                              background: itemActive
                                ? CONSOLE_COLORS.accentSoft
                                : "transparent",
                              color: itemActive
                                ? CONSOLE_COLORS.text
                                : CONSOLE_COLORS.muted,
                              cursor: itemActive
                                ? "default"
                                : itemReady
                                  ? "pointer"
                                  : "not-allowed",
                              opacity: itemReady || itemActive ? 1 : 0.58,
                            }}
                            title={`${item.projectName} · ${normalizeDatabaseEngineLabel(
                              item.engine,
                            )} · ${item.databaseName}${
                              itemReady ? "" : " · Not ready yet"
                            }`}
                          >
                            {itemLogo ? (
                              <Image
                                src={itemLogo}
                                alt={`${normalizeDatabaseEngineLabel(item.engine)} logo`}
                                width={16}
                                height={16}
                                style={{
                                  width: 16,
                                  height: 16,
                                  objectFit: "contain",
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <Database
                                size={16}
                                style={{
                                  color: CONSOLE_COLORS.accent,
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <div className="grid gap-0.5" style={{ minWidth: 0, flex: 1 }}>
                              <span
                                style={{
                                  ...typography.bodySm,
                                  color: CONSOLE_COLORS.text,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {item.databaseName}
                              </span>
                              <span
                                style={{
                                  ...typography.caption,
                                  color: CONSOLE_COLORS.muted,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {t(normalizeDatabaseEngineLabel(item.engine))}
                                {!itemReady ? t(" · Not ready") : ""}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-3 flex-wrap"
            style={{
              minHeight: 48,
              padding: "0 12px",
              borderRadius: 16,
              border: `1px solid ${CONSOLE_COLORS.border}`,
              background: CONSOLE_COLORS.panel,
            }}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleTestConnection}
                className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                style={{
                  padding: "0 10px",
                  borderRadius: 9999,
                  background: workspaceTab === "query" ? CONSOLE_COLORS.accentSoft : CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.text,
                  cursor: "pointer",
                  ...typography.caption,
                }}
              >
                {testLoading ? <LoaderCircle size={14} className="animate-spin" /> : <Play size={14} />}
                {t("Test")}
              </button>
              <button
                type="button"
                onClick={handleRefreshWorkspace}
                className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                style={{
                  padding: "0 10px",
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.text,
                  cursor: "pointer",
                  ...typography.caption,
                }}
              >
                <RefreshCcw size={14} />
                {t("Refresh")}
              </button>
              <button
                type="button"
                onClick={() => setIsExplorerVisible((current) => !current)}
                className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                style={{
                  padding: "0 10px",
                  borderRadius: 9999,
                  background: isExplorerVisible ? CONSOLE_COLORS.accentSoft : CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.text,
                  cursor: "pointer",
                  ...typography.caption,
                }}
              >
                {isExplorerVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                Explorer
              </button>
              {sqlRunnerEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    void handleRunQuery();
                  }}
                  disabled={queryLoading}
                  className="inline-flex min-h-9 items-center justify-center gap-2 border-0 text-white"
                  style={{
                    padding: "0 10px",
                    borderRadius: 9999,
                    background: CONSOLE_COLORS.accent,
                    cursor: queryLoading ? "wait" : "pointer",
                    ...typography.caption,
                    fontWeight: 600,
                  }}
                >
                  {queryLoading ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Play size={14} />
                  )}
                  {t("Run")}
                </button>
              ) : null}
              <div
                className="inline-flex items-center gap-2"
                style={{
                  minHeight: 34,
                  padding: "0 10px",
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.muted,
                  ...typography.caption,
                }}
              >
                Tx: Auto
              </div>
            </div>

            <div
              className="inline-flex items-center gap-2"
              style={{
                color: CONSOLE_COLORS.muted,
                ...typography.caption,
              }}
            >
              {activeNamespace || credentials.databaseName || deployment.databaseName}
              {activeObject ? ` / ${activeObject}` : ""}
            </div>
          </div>
        </div>

        <div
          ref={workspacePaneRef}
          className="flex-1"
          style={{ minHeight: 0 }}
        >
          <article
            className="grid overflow-hidden"
            style={{
              minHeight: 0,
              height: "100%",
              borderBottom: `1px solid ${CONSOLE_COLORS.border}`,
              background: CONSOLE_COLORS.panel,
              gridTemplateRows: sqlRunnerEnabled ? "auto minmax(0, 1fr)" : "minmax(0, 1fr)",
            }}
          >
              {sqlRunnerEnabled ? (
                <>
                  <div
                    className="flex items-center gap-2 overflow-x-auto"
                    style={{
                      minHeight: 46,
                      padding: "0 10px",
                      borderBottom: `1px solid ${CONSOLE_COLORS.border}`,
                      background: CONSOLE_COLORS.panelSoft,
                    }}
                  >
                    {queryTabs.map((tab) => {
                      const active = tab.id === activeQueryTabId;
                      return (
                        <div
                          key={tab.id}
                          className="inline-flex items-center gap-2"
                          style={{
                            minWidth: 0,
                            maxWidth: 220,
                            minHeight: 32,
                            padding: "0 10px",
                            borderRadius: 9999,
                            border: `1px solid ${
                              active ? CONSOLE_COLORS.borderSoft : "transparent"
                            }`,
                            background: active ? CONSOLE_COLORS.panel : "transparent",
                            color: active ? CONSOLE_COLORS.text : CONSOLE_COLORS.muted,
                            flexShrink: 0,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveQueryTabId(tab.id);
                              setWorkspaceTab("query");
                            }}
                            className="flex min-h-8 flex-1 items-center border-0 text-left"
                            style={{
                              minWidth: 0,
                              background: "transparent",
                              color: "inherit",
                              cursor: "pointer",
                              ...typography.bodySm,
                            }}
                            title={t(tab.title)}
                          >
                            <span
                              style={{
                                minWidth: 0,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {t(tab.title)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCloseQueryTab(tab.id)}
                            className="inline-flex h-5 w-5 items-center justify-center border-0"
                            style={{
                              borderRadius: 9999,
                              background: "transparent",
                              color: "inherit",
                              cursor: "pointer",
                              flexShrink: 0,
                              opacity: queryTabs.length > 1 ? 0.9 : 0.55,
                            }}
                            aria-label={t("Close {0}", [tab.title])}
                            title={t("Close {0}", [tab.title])}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        const rect = event.currentTarget.getBoundingClientRect();
                        setExplorerActionsMenu(null);
                        setObjectContextMenu(null);
                        setIsDeploymentMenuOpen(false);
                        setCreateMenu((current) =>
                          current
                            ? null
                            : {
                                x: rect.left,
                                y: rect.bottom + 8,
                              },
                        );
                        setCreateMenuSection(null);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center border-0"
                      style={{
                        borderRadius: 12,
                        background: "transparent",
                        color: CONSOLE_COLORS.muted,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      aria-label={t("New console tab")}
                      title={t("New console tab")}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  {activeQueryTab ? (
                    <div
                      className="grid"
                      style={{
                        minHeight: 0,
                        height: "100%",
                        gridTemplateColumns: "56px minmax(0, 1fr)",
                      }}
                    >
                      <div
                        className="grid content-start"
                        style={{
                          padding: "12px 0",
                          borderRight: `1px solid ${CONSOLE_COLORS.border}`,
                          background: CONSOLE_COLORS.panelSoft,
                        }}
                      >
                        {editorLineNumbers.map((lineNumber) => (
                          <span
                            key={lineNumber}
                            style={{
                              height: 24,
                              padding: "0 14px 0 0",
                              textAlign: "right",
                              color: CONSOLE_COLORS.muted,
                              ...typography.caption,
                              fontFamily: "var(--font-jetbrains-mono)",
                            }}
                          >
                            {lineNumber}
                          </span>
                        ))}
                      </div>

                      <div
                        style={{
                          position: "relative",
                          minHeight: 0,
                          height: "100%",
                          overflow: "hidden",
                        }}
                      >
                        {!queryText ? (
                          <div
                            style={{
                              position: "absolute",
                              top: 12,
                              left: 16,
                              zIndex: 1,
                              pointerEvents: "none",
                              color: CONSOLE_COLORS.muted,
                              fontFamily: "var(--font-jetbrains-mono)",
                              fontSize: 14,
                              lineHeight: "24px",
                              maxWidth: 520,
                            }}
                          >
                            {normalizeDatabaseEngineId(resolvedEngine) === "mongodb"
                              ? t("Write MongoDB script in {0}. Example: db.items.insertOne({ \"name\": \"demo\" });", [activeQueryTab.title])
                              : normalizeDatabaseEngineId(resolvedEngine) === "redis"
                              ? t("Write one Redis command in {0}. Example: SET name \"demo\"", [activeQueryTab.title])
                              : t("Write SQL in {0}. Use this console for SELECT, CREATE, INSERT, UPDATE, or DELETE statements.", [activeQueryTab.title])}
                          </div>
                        ) : null}

                        <pre
                          ref={highlightedEditorRef}
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            inset: 0,
                            margin: 0,
                            overflow: "hidden",
                            padding: "12px 16px",
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                            pointerEvents: "none",
                            background: CONSOLE_COLORS.panel,
                            fontFamily: "var(--font-jetbrains-mono)",
                            fontSize: 14,
                            lineHeight: "24px",
                          }}
                          dangerouslySetInnerHTML={{ __html: highlightedSqlMarkup }}
                        />

                        <textarea
                          ref={editorTextareaRef}
                          value={queryText}
                          onChange={(event) => {
                            const val = event.target.value;
                            if (activeQueryTabId) {
                              updateQueryTab(activeQueryTabId, (tab) => ({
                                ...tab,
                                queryText: val,
                              }));
                            }
                          }}
                          onKeyDown={handleEditorKeyDown}
                          spellCheck={false}
                          autoComplete="off"
                          autoCapitalize="off"
                          autoCorrect="off"
                          onScroll={syncEditorScroll}
                          className="console-editor-textarea absolute inset-0 w-full h-full resize-none border-0 p-0 m-0 outline-none"
                          style={{
                            position: "relative",
                            zIndex: 1,
                            minHeight: 0,
                            width: "100%",
                            height: "100%",
                            resize: "none",
                            border: "none",
                            background: "transparent",
                            color: "transparent",
                            caretColor: CONSOLE_COLORS.text,
                            padding: "12px 16px",
                            outline: "none",
                            fontFamily: "var(--font-jetbrains-mono)",
                            fontSize: 14,
                            lineHeight: "24px",
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      className="grid place-items-center"
                      style={{
                        minHeight: 0,
                        height: "100%",
                        padding: "24px",
                      }}
                    >
                      <div
                        className="grid gap-3 justify-items-center text-center"
                        style={{
                          maxWidth: 420,
                        }}
                      >
                        <div
                          className="inline-flex items-center justify-center"
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: 12,
                            border: `1px solid ${CONSOLE_COLORS.border}`,
                            background: CONSOLE_COLORS.panelSoft,
                            color: CONSOLE_COLORS.muted,
                          }}
                        >
                          <TerminalSquare size={20} />
                        </div>
                        <div className="grid gap-1">
                          <span
                            style={{
                              ...typography.bodyStrong,
                              color: CONSOLE_COLORS.text,
                            }}
                          >
                            {t("No query console open")}
                          </span>
                          <span
                            style={{
                              ...typography.bodySm,
                              color: CONSOLE_COLORS.muted,
                            }}
                          >
                            {normalizeDatabaseEngineId(resolvedEngine) === "mongodb"
                              ? t("Open a new console to write and run MongoDB scripts for this database.")
                              : normalizeDatabaseEngineId(resolvedEngine) === "redis"
                              ? t("Open a new console to run Redis commands for this database.")
                              : t("Open a new console to write and run SQL for this database.")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenNewQuery}
                          className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
                          style={{
                            padding: "0 14px",
                            borderRadius: 9999,
                            background: CONSOLE_COLORS.accent,
                            color: "#08111d",
                            cursor: "pointer",
                            ...typography.caption,
                            fontWeight: 600,
                          }}
                        >
                          <Plus size={14} />
                          {t("Open new console")}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div
                  style={{
                    padding: "18px",
                    color: CONSOLE_COLORS.muted,
                    ...typography.bodySm,
                  }}
                >
                  The query runner is available for SQL engines. Use the explorer and preview tabs for {t(engineLabel)}.
                </div>
              )}
            </article>
        </div>

        <div
          className="flex-none flex flex-col"
          style={{
            height: resultsPaneHeight + 12,
            background: CONSOLE_COLORS.panel,
            borderTop: `1px solid ${CONSOLE_COLORS.border}`,
          }}
        >
          <div
            onMouseDown={(event) => {
              event.preventDefault();
              setIsResizingResultsPane(true);
            }}
            role="separator"
            aria-orientation="horizontal"
            className="grid place-items-center"
            style={{ cursor: "row-resize", height: 24, marginTop: -12, zIndex: 10 }}
          >
            <div
              style={{
                width: 64,
                height: 4,
                borderRadius: 999,
                background: CONSOLE_COLORS.border,
              }}
            />
          </div>

          <article
            className="flex-1 grid gap-4 overflow-hidden"
            style={{
              minHeight: 0,
              height: resultsPaneHeight,
              padding: resultsPaneHeight > 60 ? "14px" : "4px 14px",
              background: CONSOLE_COLORS.panel,
              gridTemplateRows: "auto auto minmax(0, 1fr) auto",
            }}
          >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { id: "preview", label: "Preview" },
                    { id: "fields", label: "Fields" },
                    { id: "query", label: "Query Result" },
                  ].map((tab) => {
                    const active = workspaceTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setWorkspaceTab(tab.id as "preview" | "fields" | "query")}
                        className="inline-flex min-h-9 items-center justify-center border-0"
                        style={{
                          padding: "0 12px",
                          borderRadius: 9999,
                          background: active ? CONSOLE_COLORS.panelSoft : "transparent",
                          color: active ? CONSOLE_COLORS.text : CONSOLE_COLORS.muted,
                          cursor: "pointer",
                          ...typography.caption,
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        {t(tab.label)}
                      </button>
                    );
                  })}
                </div>

                  {(resultsColumns.length > 0 || workspaceTab === "fields") ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {workspaceTab !== "fields" && resultsColumns.length > 1 ? (
                        <Select value={filterColumn} onValueChange={setFilterColumn}>
                          <SelectTrigger
                            size="sm"
                            aria-label={t("Filter by column")}
                            className="min-w-[130px]"
                          >
                            <SelectValue placeholder={t("All columns")} />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectItem value="__all__">{t("All columns")}</SelectItem>
                            {resultsColumns.map((col) => (
                              <SelectItem key={col.id} value={col.id}>
                                {col.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : null}
                      <div className="relative min-w-[180px]">
                        <Search
                          size={14}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        />
                        <input
                          type="text"
                          value={filterText}
                          onChange={(event) => setFilterText(event.target.value)}
                          placeholder={t("Filter rows...")}
                          className="h-9 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
                        />
                        {filterText ? (
                          <button
                            type="button"
                            onClick={() => setFilterText("")}
                            aria-label={t("Clear row filter")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                {workspaceTab === "query" && queryError ? (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: `1px solid ${CONSOLE_COLORS.border}`,
                      background: "rgba(225, 29, 72,0.12)",
                      color: CONSOLE_COLORS.text,
                      ...typography.bodySm,
                    }}
                  >
                    {t(queryError)}
                  </div>
                ) : null}

                {workspaceTab === "query" && queryResult ? (
                  <div
                    className="flex items-center gap-2 flex-wrap"
                    style={{
                      minHeight: 38,
                      padding: "0 12px",
                      borderRadius: 9999,
                      border: `1px solid ${CONSOLE_COLORS.border}`,
                      background: CONSOLE_COLORS.panelSoft,
                      color: CONSOLE_COLORS.text,
                      ...typography.bodySm,
                    }}
                  >
                    <ShieldCheck size={14} />
                    {queryResult.message || t("Statement completed.")}
                  </div>
                ) : workspaceTab === "query" && queryLoading ? (
                  <div
                    className="inline-flex items-center gap-2"
                    style={{ color: CONSOLE_COLORS.muted }}
                  >
                    <LoaderCircle size={16} className="animate-spin" />
                    {t("Running query…")}
                  </div>
                ) : workspaceTab === "preview" && dataLoading ? (
                  <div
                    className="inline-flex items-center gap-2"
                    style={{ color: CONSOLE_COLORS.muted }}
                  >
                    <LoaderCircle size={16} className="animate-spin" />
                    {t("Loading preview…")}
                  </div>
                ) : null}

                <div style={{ minHeight: 0, overflow: "hidden" }}>
                  {resultsColumns.length > 0 ? (
                    <ResultTable
                      columns={resultsColumns}
                      rows={resultsRows}
                      filterText={filterText}
                      filterColumn={filterColumn}
                    />
                  ) : workspaceTab === "query" && queryResult && !queryResult.resultSet ? (
                    <div
                      style={{
                        height: "100%",
                        padding: "20px 16px",
                        borderRadius: 12,
                        border: `1px solid ${CONSOLE_COLORS.border}`,
                        background: CONSOLE_COLORS.panelSoft,
                        color: CONSOLE_COLORS.muted,
                        ...typography.bodySm,
                      }}
                    >
                      {t("This statement completed without a result grid.")}
                    </div>
                  ) : workspaceTab === "preview" && dataPreview ? (
                    <div
                      style={{
                        height: "100%",
                        padding: "20px 16px",
                        borderRadius: 12,
                        border: `1px solid ${CONSOLE_COLORS.border}`,
                        background: CONSOLE_COLORS.panelSoft,
                        color: CONSOLE_COLORS.muted,
                        ...typography.bodySm,
                      }}
                    >
                      {t("No preview rows are available for this object yet.")}
                    </div>
                  ) : workspaceTab === "fields" ? (
                    <div style={{ minHeight: 0, overflow: "hidden" }}>
                      <ResultTable
                        columns={[
                          { id: "name", label: "Name", type: "string" },
                          { id: "type", label: "Type", type: "string" },
                          { id: "nullable", label: "Nullable", type: "boolean" },
                        ]}
                        rows={(activeObject ? objectColumnCache[activeObject] || [] : []).map((col) => ({
                          name: col.label,
                          type: col.type,
                          nullable: "Unknown",
                        }))}
                        filterText={filterText}
                      />
                    </div>
                  ) : null}
                </div>

              </article>

              {workspaceTab === "preview" && dataPreview ? (
                <div
                  className="flex-none flex items-center justify-between gap-3 flex-wrap"
                  style={{
                    padding: "10px 14px",
                    background: CONSOLE_COLORS.panel,
                    borderTop: `1px solid ${CONSOLE_COLORS.borderSoft}`,
                  }}
                >
                  <span style={{ ...typography.bodySm, color: CONSOLE_COLORS.muted }}>
                    {dataPreview.objectName || "Object"} · {resultsRows.length}{" "}{t("row(s)")}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePreviousPage}
                      disabled={cursorHistory.length === 0}
                      className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                      style={{
                        padding: "0 10px",
                        borderRadius: 9999,
                        background: CONSOLE_COLORS.panelSoft,
                        color: CONSOLE_COLORS.text,
                        cursor: cursorHistory.length === 0 ? "not-allowed" : "pointer",
                        opacity: cursorHistory.length === 0 ? 0.55 : 1,
                        ...typography.caption,
                      }}
                    >
                      <ChevronLeft size={14} />
                      {t("Previous")}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextPage}
                      disabled={!dataPreview.hasMore || !dataPreview.nextCursor}
                      className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                      style={{
                        padding: "0 10px",
                        borderRadius: 9999,
                        background: CONSOLE_COLORS.panelSoft,
                        color: CONSOLE_COLORS.text,
                        cursor:
                          dataPreview.hasMore && dataPreview.nextCursor
                            ? "pointer"
                            : "not-allowed",
                        opacity:
                          dataPreview.hasMore && dataPreview.nextCursor ? 1 : 0.55,
                        ...typography.caption,
                      }}
                    >
                      {t("Next")}
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          </div>
        </div>
      {createMenu ? (
        <>
          <div
            style={{
              position: "fixed",
              top: createMenu?.y,
              left: createMenu?.x,
              zIndex: 50,
              minWidth: 220,
              padding: 8,
              borderRadius: 16,
              border: `1px solid ${CONSOLE_COLORS.border}`,
              background: CONSOLE_COLORS.panel,
              boxShadow: "var(--glass-panel-shadow)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleOpenNewQuery}
              className="flex w-full items-center gap-3 border-0 text-left"
              style={{
                minHeight: 42,
                padding: "0 12px",
                borderRadius: 9999,
                background: "transparent",
                color: CONSOLE_COLORS.text,
                cursor: "pointer",
                ...typography.bodySm,
              }}
            >
              <Play size={15} style={{ color: CONSOLE_COLORS.muted }} />
              {t("New Console")}
            </button>
            <button
              type="button"
              onClick={() =>
                setCreateMenuSection((current) =>
                  current === "data-source" ? null : "data-source",
                )
              }
              onMouseEnter={() => setCreateMenuSection("data-source")}
              className="flex w-full items-center gap-3 border-0 text-left"
              style={{
                minHeight: 42,
                padding: "0 12px",
                borderRadius: 9999,
                background:
                  createMenuSection === "data-source"
                    ? CONSOLE_COLORS.accentSoft
                    : "transparent",
                color: CONSOLE_COLORS.text,
                cursor: "pointer",
                ...typography.bodySm,
              }}
            >
              <Database size={15} style={{ color: CONSOLE_COLORS.muted }} />
              <span style={{ flex: 1, minWidth: 0 }}>Data Source</span>
              <ChevronRight size={14} style={{ color: CONSOLE_COLORS.muted }} />
            </button>
          </div>
          {createMenuSection === "data-source" ? (
            <div
              style={{
                position: "fixed",
                top: createMenu?.y,
                left: (createMenu?.x || 0) + 232,
                zIndex: 51,
                minWidth: 260,
                maxHeight: 340,
                overflowY: "auto",
                padding: 8,
                borderRadius: 16,
                border: `1px solid ${CONSOLE_COLORS.border}`,
                background: CONSOLE_COLORS.panel,
                boxShadow: "var(--glass-panel-shadow)",
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className="flex items-center justify-between gap-2"
                style={{
                  padding: "4px 10px 8px",
                  color: CONSOLE_COLORS.muted,
                  ...typography.caption,
                }}
              >
                <span>Data Source</span>
                {MANUAL_DATA_SOURCE_ENGINES.length > 0 ? (
                  <span
                    style={{
                      padding: "0 7px",
                      borderRadius: 9999,
                      background: CONSOLE_COLORS.panelSoft,
                      color: CONSOLE_COLORS.text,
                    }}
                  >
                    {MANUAL_DATA_SOURCE_ENGINES.length}
                  </span>
                ) : null}
              </div>
              <div className="grid gap-1">
                {MANUAL_DATA_SOURCE_ENGINES.map((engine) => {
                  const itemLogo = resolveDatabaseEngineLogoSrc(engine);
                  const itemLabel = normalizeDatabaseEngineLabel(engine);

                  return (
                    <button
                      key={`manual-engine-${engine}`}
                      type="button"
                      onClick={() => handleOpenManualDataSourceModal(engine)}
                      className="flex w-full items-center gap-3 border-0 text-left"
                      style={{
                        minHeight: 44,
                        padding: "0 12px",
                        borderRadius: 9999,
                        background: "transparent",
                        color: CONSOLE_COLORS.text,
                        cursor: "pointer",
                      }}
                    >
                      {itemLogo ? (
                        <Image
                          src={itemLogo}
                          alt={`${itemLabel} logo`}
                          width={16}
                          height={16}
                          style={{ width: 16, height: 16, objectFit: "contain" }}
                        />
                      ) : (
                        <Database size={16} style={{ color: CONSOLE_COLORS.accent }} />
                      )}
                      <div className="grid gap-0.5" style={{ minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            ...typography.bodySm,
                            color: CONSOLE_COLORS.text,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t(itemLabel)}
                        </span>
                        <span
                          style={{
                            ...typography.caption,
                            color: CONSOLE_COLORS.muted,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t("Add a new {0} connection", [itemLabel])}
                        </span>
                      </div>
                      <ChevronRight size={14} style={{ color: CONSOLE_COLORS.muted }} />
                    </button>
                  );
                })}

              </div>
            </div>
          ) : null}
        </>
      ) : null}
      {explorerActionsMenu ? (
        <div
          style={{
            position: "fixed",
            top: explorerActionsMenu.y,
            left: explorerActionsMenu.x,
            zIndex: 50,
            minWidth: 180,
            padding: 6,
            borderRadius: 16,
            border: `1px solid ${CONSOLE_COLORS.border}`,
            background: CONSOLE_COLORS.panel,
            boxShadow: "var(--glass-panel-shadow)",
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              handleRefreshWorkspace();
              setExplorerActionsMenu(null);
            }}
            className="flex w-full items-center gap-2 border-0 text-left"
            style={{
              minHeight: 36,
              padding: "0 10px",
              borderRadius: 9999,
              background: "transparent",
              color: CONSOLE_COLORS.text,
              cursor: "pointer",
              ...typography.bodySm,
            }}
          >
            <RefreshCcw size={14} />
            {t("Refresh explorer")}
          </button>
          <button
            type="button"
            onClick={handleExpandAllObjects}
            className="flex w-full items-center gap-2 border-0 text-left"
            style={{
              minHeight: 36,
              padding: "0 10px",
              borderRadius: 9999,
              background: "transparent",
              color: CONSOLE_COLORS.text,
              cursor: "pointer",
              ...typography.bodySm,
            }}
          >
            <ChevronDown size={14} />
            {t("Expand tables")}
          </button>
          <button
            type="button"
            onClick={handleCollapseAllObjects}
            className="flex w-full items-center gap-2 border-0 text-left"
            style={{
              minHeight: 36,
              padding: "0 10px",
              borderRadius: 9999,
              background: "transparent",
              color: CONSOLE_COLORS.text,
              cursor: "pointer",
              ...typography.bodySm,
            }}
          >
            <ChevronRight size={14} />
            {t("Collapse tables")}
          </button>
        </div>
      ) : null}
      {objectContextMenu ? (
        <div
          style={{
            position: "fixed",
            top: objectContextMenu.y,
            left: objectContextMenu.x,
            zIndex: 50,
            minWidth: 168,
            padding: 6,
            borderRadius: 16,
            border: `1px solid ${CONSOLE_COLORS.border}`,
            background: CONSOLE_COLORS.panel,
            boxShadow: "var(--glass-panel-shadow)",
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              handleRefreshObject(
                objectContextMenu.namespaceId,
                objectContextMenu.objectId,
              )
            }
            className="flex w-full items-center gap-2 border-0 text-left"
            style={{
              minHeight: 36,
              padding: "0 10px",
              borderRadius: 9999,
              background: "transparent",
              color: CONSOLE_COLORS.text,
              cursor: "pointer",
              ...typography.bodySm,
            }}
          >
            <RefreshCcw size={14} />
            {t("Refresh")}
          </button>
          {buildDropObjectStatement(
            normalizeDatabaseEngineId(resolvedEngine),
            objectContextMenu.namespaceId,
            objectContextMenu.objectLabel,
            objectContextMenu.objectType,
          ) ? (
            <button
              type="button"
              onClick={() => {
                void handleDropObject();
              }}
              className="flex w-full items-center gap-2 border-0 text-left"
              style={{
                minHeight: 36,
                padding: "0 10px",
                borderRadius: 9999,
                background: "transparent",
                color: CONSOLE_COLORS.danger,
                cursor: "pointer",
                ...typography.bodySm,
              }}
            >
              <Trash2 size={14} />
              Drop
            </button>
          ) : null}
        </div>
      ) : null}
      {manualDataSourceEngine && manualDataSourceForm ? (
        <ViewportPortal>
        <div
          className="grid place-items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-data-source-dialog-title"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            padding: 24,
            background: "rgba(5, 8, 13, 0.72)",
          }}
          onClick={handleCloseManualDataSourceModal}
        >
          <div
            className="grid gap-5"
            style={{
              width: "min(100%, 720px)",
              maxHeight: "min(88vh, 840px)",
              overflowY: "auto",
              padding: 22,
              borderRadius: 16,
              border: `1px solid ${CONSOLE_COLORS.border}`,
              background: CONSOLE_COLORS.panel,
              boxShadow: "var(--glass-panel-shadow)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    border: `1px solid ${CONSOLE_COLORS.border}`,
                    background: CONSOLE_COLORS.panelSoft,
                    flexShrink: 0,
                  }}
                >
                  {manualDataSourceEngineLogo ? (
                    <Image
                      src={manualDataSourceEngineLogo}
                      alt={`${manualDataSourceEngineLabel} logo`}
                      width={20}
                      height={20}
                      style={{ width: 20, height: 20, objectFit: "contain" }}
                    />
                  ) : (
                    <Database size={18} style={{ color: CONSOLE_COLORS.accent }} />
                  )}
                </span>
                <div className="grid gap-1">
                  <h2
                    id="manual-data-source-dialog-title"
                    style={{
                      ...typography.subtitle,
                      margin: 0,
                      color: CONSOLE_COLORS.text,
                      fontSize: 20,
                    }}
                  >
                    {t("Add")}{" "}{t(manualDataSourceEngineLabel)} data source
                  </h2>
                  <p
                    style={{
                      ...typography.bodySm,
                      margin: 0,
                      color: CONSOLE_COLORS.muted,
                      maxWidth: 520,
                    }}
                  >
                    {t("Enter the connection values for this engine. The form changes by database type.")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseManualDataSourceModal}
                className="inline-flex h-10 w-10 items-center justify-center border-0"
                style={{
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.muted,
                  cursor: "pointer",
                  flexShrink: 0,
                }}
                aria-label={t("Close add data source dialog")}
                title={t("Close")}
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {manualDataSourceFieldSpecs.map((field) => {
                const value = manualDataSourceForm[field.id];
                const isWide =
                  field.id === "name" || field.id === "host";

                return (
                  <label
                    key={field.id}
                    className="grid gap-2"
                    style={{
                      gridColumn: isWide ? "1 / -1" : undefined,
                    }}
                  >
                    <span
                      style={{
                        ...typography.caption,
                        color: CONSOLE_COLORS.muted,
                        letterSpacing: 0,
                      }}
                    >
                      {t(field.label)}
                    </span>
                    <input
                      type={field.type || (field.secret ? "password" : "text")}
                      value={typeof value === "string" ? value : ""}
                      onChange={(event) =>
                        handleUpdateManualDataSourceField(
                          field.id,
                          event.target.value,
                        )
                      }
                      placeholder={t(field.placeholder)}
                      style={{
                        minHeight: 48,
                        padding: "0 14px",
                        borderRadius: 16,
                        border: `1px solid ${CONSOLE_COLORS.border}`,
                        background: CONSOLE_COLORS.panelSoft,
                        color: CONSOLE_COLORS.text,
                        outline: "none",
                        ...typography.bodySm,
                      }}
                    />
                  </label>
                );
              })}
            </div>

            <label
              className="inline-flex items-center gap-3"
              style={{
                width: "fit-content",
                minHeight: 40,
                padding: "0 12px",
                borderRadius: 9999,
                border: `1px solid ${CONSOLE_COLORS.border}`,
                background: CONSOLE_COLORS.panelSoft,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={manualDataSourceForm.tlsEnabled}
                onChange={(event) =>
                  handleUpdateManualDataSourceField(
                    "tlsEnabled",
                    event.target.checked,
                  )
                }
              />
              <span style={{ ...typography.bodySm, color: CONSOLE_COLORS.text }}>
                {t("Enable TLS / SSL")}
              </span>
            </label>

            {manualDataSourceError ? (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 16,
                  border: `1px solid rgba(225, 29, 72, 0.24)`,
                  background: "rgba(225, 29, 72, 0.12)",
                  color: "#fca5a5",
                  ...typography.bodySm,
                }}
              >
                {t(manualDataSourceError)}
              </div>
            ) : null}

            <div
              style={{
                padding: "12px 14px",
                borderRadius: 16,
                border: `1px solid ${CONSOLE_COLORS.border}`,
                background: CONSOLE_COLORS.panelSoft,
                color: CONSOLE_COLORS.muted,
                ...typography.bodySm,
              }}
            >
              {t("Manual data sources are saved in the console UI. Backend connectivity for non-deployment sources is not wired yet.")}
            </div>

            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCloseManualDataSourceModal}
                className="inline-flex min-h-11 items-center justify-center border-0"
                style={{
                  padding: "0 16px",
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.panelSoft,
                  color: CONSOLE_COLORS.text,
                  cursor: "pointer",
                  ...typography.button,
                }}
              >
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={handleSaveManualDataSource}
                className="inline-flex min-h-11 items-center justify-center gap-2 border-0"
                style={{
                  padding: "0 16px",
                  borderRadius: 9999,
                  background: CONSOLE_COLORS.accent,
                  color: "#08111d",
                  cursor: "pointer",
                  ...typography.button,
                  fontWeight: 600,
                }}
              >
                <Plus size={15} />
                {t("Save data source")}
              </button>
            </div>
          </div>
        </div>
        </ViewportPortal>
      ) : null}
    </section>
  );
}
