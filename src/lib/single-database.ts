import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import { normalizeDatabaseEngineId } from "@/lib/database-deployment-ui";

/**
 * These pages exist, but their backend is still missing, for single databases and for clusters. Nothing that would only
 * fail is shown, so switch each on together with its backend.
 */
export const CLUSTER_BACKUPS_READY: boolean = false;
export const BACKUP_CLONES_READY: boolean = false;
/** The charts of the clusters always use one version. */
export const CLUSTER_UPGRADES_READY: boolean = false;
const CLUSTER_VERSIONS: Record<string, string> = { mongodb: "7.0", mysql: "8.0", redis: "7.2", cassandra: "4.1" };

/** What a cluster really runs. Only for PostgreSQL that is the version somebody chose. */
export function clusterVersion(engine: string | null | undefined, chosen?: string | null) {
  return CLUSTER_VERSIONS[normalizeDatabaseEngineId(engine ?? "")] ?? chosen?.trim() ?? "";
}

/** These share port 443 with the websites. The others get a port of their own, which a firewall may block. */
const SHARED_PORT_ENGINES = ["postgresql", "mongodb", "redis"];

/** The ports the backend gives out; one rule in the firewall can open all of them. */
export const OWN_PORT_RANGE = "31000-31100";

export function needsOwnPort(engine: string) {
  return !SHARED_PORT_ENGINES.includes(engine);
}

/** The same rule as in the backend; null when the password is strong enough. */
export function publicPasswordProblem(password: string, username: string) {
  if (
    password.length < 12 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return "Use at least 12 characters with upper and lower case letters and a number.";
  }
  const name = username.trim().toLowerCase();
  return name && password.toLowerCase().includes(name)
    ? "The password must not contain the username."
    : null;
}

/** What the makers of these databases allow; shown before one is created. */
export function licenseNote(engine: string) {
  switch (engine) {
    case "sqlserver":
      return "This is the free Developer edition. Microsoft allows it for development and tests, but not for production. By creating it you accept Microsoft's license terms.";
    case "oracle":
      return "Oracle Free uses at most 2 CPU threads, 2 GB of memory and 12 GB of data. By creating it you accept Oracle's license terms.";
    default:
      return null;
  }
}

export type PublicConnection = {
  host: string;
  port: number;
  fields: Array<{ id: string; label: string; value: string }>;
};

/** How to connect from outside the cluster. The password is never part of it. */
export function getPublicConnection(
  deployment: DatabaseDeploymentRecord | null,
): PublicConnection | null {
  const host = deployment?.publicHostnames?.[0];
  const port = deployment?.publicPort;
  if (!deployment || !host || !port) {
    return null;
  }

  const user = encodeURIComponent(deployment.username);
  const database = encodeURIComponent(deployment.databaseName);
  const login = `${user}:<password>@${host}:${port}`;
  const isCluster = deployment.deploymentMode === "cluster";
  const fields = [
    { id: "publicHost", label: "Address", value: host },
    { id: "publicPort", label: "Port", value: String(port) },
  ];

  switch (normalizeDatabaseEngineId(deployment.engine)) {
    case "mongodb":
      fields.push({
        id: "publicUri",
        label: "Connection string",
        value: isCluster
          ? // A proxy leads to the server that accepts changes, so the client must not look for the others.
            `mongodb://${login}/${database}?authSource=admin&tls=true&directConnection=true`
          : `mongodb://${login}/${database}?authSource=${database}&tls=true`,
      });
      break;
    case "redis":
      fields.push({
        id: "publicUri",
        label: "Connection string",
        // a Redis cluster has only database 0
        value: `rediss://${login}/${isCluster ? "0" : database}`,
      });
      break;
    case "mysql": {
      // A MySQL cluster starts without a database of its own.
      const path = isCluster ? "" : database;
      fields.push(
        {
          id: "publicUri",
          label: "Connection string",
          value: `mysql://${login}/${path}?ssl-mode=REQUIRED`,
        },
        {
          id: "publicJdbc",
          label: "JDBC URL",
          value: `jdbc:mysql://${host}:${port}/${path}?sslMode=VERIFY_IDENTITY`,
        },
      );
      break;
    }
    case "sqlserver":
      fields.push(
        {
          id: "publicUri",
          label: "Connection string",
          value: `Server=${host},${port};Database=${deployment.databaseName};User Id=${deployment.username};Password=<password>;Encrypt=True`,
        },
        {
          id: "publicJdbc",
          label: "JDBC URL",
          value: `jdbc:sqlserver://${host}:${port};databaseName=${deployment.databaseName};encrypt=true`,
        },
      );
      break;
    case "oracle":
      fields.push(
        {
          id: "publicUri",
          label: "Connection string",
          value: `tcps://${host}:${port}/${deployment.databaseName}`,
        },
        {
          id: "publicJdbc",
          label: "JDBC URL",
          value: `jdbc:oracle:thin:@tcps://${host}:${port}/${deployment.databaseName}`,
        },
      );
      break;
    case "cassandra":
      fields.push({
        id: "publicUri",
        label: "cqlsh command",
        value: `cqlsh ${host} ${port} --ssl -u ${deployment.username}${isCluster ? "" : ` -k ${deployment.databaseName}`}`,
      });
      break;
    default:
      fields.push(
        {
          id: "publicUri",
          label: "Connection string",
          value: `postgresql://${login}/${database}?sslmode=require`,
        },
        {
          id: "publicJdbc",
          label: "JDBC URL",
          // Java already trusts the certificate, so it can also check that it talks to the right server.
          value: `jdbc:postgresql://${host}:${port}/${database}?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory`,
        },
      );
  }

  return { host, port, fields };
}

/** The same list as in the backup service. */
const BACKUP_ENGINES = ["postgresql", "mysql", "mongodb", "redis"];

export function canBackUp(engine: string | null | undefined) {
  return Boolean(engine) && BACKUP_ENGINES.includes(normalizeDatabaseEngineId(engine as string));
}

/** Also while something is being changed; the backend knows whether the database answers. */
export function mayOpenConsole(status: string | null | undefined) {
  return ["RUNNING", "DEPLOYED", "UPDATING"].includes(status?.trim().toUpperCase() ?? "");
}

/** The databases that the backend can look into, single or as a cluster. */
const CONSOLE_ENGINES = ["postgresql", "mysql", "mongodb", "redis"];

export function hasConsole(engine: string | null | undefined) {
  return Boolean(engine) && CONSOLE_ENGINES.includes(normalizeDatabaseEngineId(engine as string));
}
