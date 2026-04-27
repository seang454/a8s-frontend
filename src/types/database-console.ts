type DatabaseConsoleConnectionTestRecord = {
  engine: string;
  success: boolean;
  message: string;
  serverVersion: string | null;
};

type DatabaseConsoleExplorerItemRecord = {
  id: string;
  label: string;
  type: string;
  namespace: string | null;
  subtitle: string | null;
};

type DatabaseConsoleNamespacesRecord = {
  engine: string;
  scopeLabel: string;
  items: DatabaseConsoleExplorerItemRecord[];
};

type DatabaseConsoleObjectsRecord = {
  engine: string;
  namespace: string | null;
  scopeLabel: string;
  items: DatabaseConsoleExplorerItemRecord[];
};

type DatabaseConsoleColumnRecord = {
  id: string;
  label: string;
  type: string;
};

type DatabaseConsoleDataRecord = {
  engine: string;
  namespace: string | null;
  objectName: string | null;
  columns: DatabaseConsoleColumnRecord[];
  rows: Array<Record<string, unknown>>;
  cursor: string | null;
  nextCursor: string | null;
  hasMore: boolean;
  pageSize: number;
  message: string | null;
};

type DatabaseConsoleQueryRecord = {
  engine: string;
  resultSet: boolean;
  columns: DatabaseConsoleColumnRecord[];
  rows: Array<Record<string, unknown>>;
  affectedRows: number | null;
  message: string | null;
};

export type {
  DatabaseConsoleColumnRecord,
  DatabaseConsoleConnectionTestRecord,
  DatabaseConsoleDataRecord,
  DatabaseConsoleExplorerItemRecord,
  DatabaseConsoleNamespacesRecord,
  DatabaseConsoleObjectsRecord,
  DatabaseConsoleQueryRecord,
};
