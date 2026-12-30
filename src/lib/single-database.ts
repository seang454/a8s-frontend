import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import { normalizeDatabaseEngineId } from "@/lib/database-deployment-ui";

/**
 * Backups, console, restart, upgrades and settings of a single database have no backend yet, so
 * nothing that would only fail is shown. Database clusters are not affected.
 */
export const SINGLE_DATABASE_TOOLS_READY: boolean = false;

const PUBLIC_ENGINES = ["postgresql", "mongodb", "redis"];

/**
 * These can share port 443 with the websites. Clients of the other clusters also have to reach every
 * single server of them, so only a PostgreSQL cluster can. The backend refuses the others.
 */
export function canBePublicDatabase(engine: string, isCluster = false) {
  return isCluster ? engine === "postgresql" : PUBLIC_ENGINES.includes(engine);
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
  const fields = [
    { id: "publicHost", label: "Address", value: host },
    { id: "publicPort", label: "Port", value: String(port) },
  ];

  switch (normalizeDatabaseEngineId(deployment.engine)) {
    case "mongodb":
      fields.push({
        id: "publicUri",
        label: "Connection string",
        value: `mongodb://${login}/${database}?authSource=${database}&tls=true`,
      });
      break;
    case "redis":
      fields.push({
        id: "publicUri",
        label: "Connection string",
        value: `rediss://${login}/${database}`,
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
