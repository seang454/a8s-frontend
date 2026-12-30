import { normalizeDatabaseEngineId } from "@/lib/database-deployment-ui";
import { getPublicConnection } from "@/lib/single-database";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

/** Where the password belongs in the texts below. */
const PASSWORD = "<password>";

export type ConnectionText = { id: string; label: string; value: string };

export type DatabaseConnection = {
  host: string;
  port: number;
  /** The first one is the one most people need. */
  texts: ConnectionText[];
};

/** How to connect from outside the cluster; null for a private database. */
export function internetConnection(deployment: DatabaseDeploymentRecord): DatabaseConnection | null {
  const connection = getPublicConnection(deployment);
  if (!connection) {
    return null;
  }
  const texts = connection.fields.filter((field) => !["publicHost", "publicPort"].includes(field.id));
  return {
    host: connection.host,
    port: connection.port,
    texts: withCommand(deployment, connection.host, connection.port, texts, true),
  };
}

/** How apps in the same Kubernetes cluster connect; null while the address is unknown. */
export function clusterConnection(deployment: DatabaseDeploymentRecord): DatabaseConnection | null {
  const { serviceHost: host, servicePort: port, databaseName, username } = deployment;
  if (!host || !port) {
    return null;
  }
  const user = encodeURIComponent(username);
  const database = encodeURIComponent(databaseName);
  const login = `${user}:${PASSWORD}@${host}:${port}`;
  const isCluster = deployment.deploymentMode === "cluster";
  const text = (value: string, jdbc?: string): ConnectionText[] => [
    { id: "uri", label: "Connection string", value },
    ...(jdbc ? [{ id: "jdbc", label: "JDBC URL", value: jdbc }] : []),
  ];

  let texts: ConnectionText[];
  switch (normalizeDatabaseEngineId(deployment.engine)) {
    case "mongodb":
      // The client needs the name of the replica set to find the server that accepts changes.
      texts = text(`mongodb://${login}/${database}?authSource=${isCluster ? "admin&replicaSet=rs0" : database}`);
      break;
    case "redis":
      // a Redis cluster has only database 0
      texts = text(`redis://${login}/${isCluster ? "0" : database}`);
      break;
    case "mysql": {
      if (isCluster) {
        // It starts without a database of its own.
        texts = text(`mysql://${login}/`, `jdbc:mysql://${host}:${port}/?sslMode=PREFERRED&allowPublicKeyRetrieval=true`);
        break;
      }
      // With internet access this server refuses every connection that is not encrypted.
      const encrypted = Boolean(deployment.publicPort);
      texts = text(
        `mysql://${login}/${database}${encrypted ? "?ssl-mode=REQUIRED" : ""}`,
        `jdbc:mysql://${host}:${port}/${database}?${encrypted ? "sslMode=REQUIRED" : "sslMode=DISABLED&allowPublicKeyRetrieval=true"}`,
      );
      break;
    }
    case "sqlserver":
      texts = text(
        `Server=${host},${port};Database=${databaseName};User Id=${username};Password=${PASSWORD};TrustServerCertificate=True`,
        `jdbc:sqlserver://${host}:${port};databaseName=${databaseName};trustServerCertificate=true`,
      );
      break;
    case "oracle":
      texts = text(`${host}:${port}/${databaseName}`, `jdbc:oracle:thin:@//${host}:${port}/${databaseName}`);
      break;
    case "cassandra":
      texts = [{ id: "cqlsh", label: "cqlsh command", value: isCluster
        // it speaks only encrypted, with a certificate of its own
        ? `SSL_VALIDATE=false cqlsh ${host} ${port} --ssl -u ${username}`
        : `cqlsh ${host} ${port} -u ${username} -k ${databaseName}` }];
      break;
    default:
      texts = text(`postgresql://${login}/${database}`, `jdbc:postgresql://${host}:${port}/${database}`);
  }
  return { host, port, texts: withCommand(deployment, host, port, texts, false) };
}

function withCommand(
  deployment: DatabaseDeploymentRecord,
  host: string,
  port: number,
  texts: ConnectionText[],
  fromInternet: boolean,
): ConnectionText[] {
  const command = terminalCommand(deployment, host, port, texts[0]?.value ?? "", fromInternet);
  return command ? [texts[0], { id: "command", label: "Terminal command", value: command }, ...texts.slice(1)] : texts;
}

function terminalCommand(
  deployment: DatabaseDeploymentRecord,
  host: string,
  port: number,
  uri: string,
  fromInternet: boolean,
) {
  const isCluster = deployment.deploymentMode === "cluster";
  switch (normalizeDatabaseEngineId(deployment.engine)) {
    case "mongodb":
      return `mongosh "${uri}"`;
    case "redis":
      // Port 443 is shared, and redis-cli names the database it wants only when told to.
      // Inside, -c goes on to the server that holds the key; from outside a proxy does that.
      return `redis-cli${isCluster && !fromInternet ? " -c" : ""} -u "${uri}"${fromInternet ? ` --sni ${host}` : ""}`;
    case "postgresql":
      return `psql "${uri}"`;
    case "mysql": // asks for the password
      return `mysql -h ${host} -P ${port} -u ${deployment.username} -p${fromInternet || deployment.publicPort ? " --ssl-mode=REQUIRED" : ""}${isCluster ? "" : ` ${deployment.databaseName}`}`;
    case "sqlserver":
      return `sqlcmd -S ${host},${port} -U ${deployment.username} -d ${deployment.databaseName}${fromInternet ? " -N" : " -C"}`;
    default:
      return null;
  }
}

/** Puts the password in, written the way the text needs it. */
export function fillPassword(value: string, password: string) {
  const written = /^Server=/.test(value)
    ? /[;'"=\s]/.test(password)
      ? `"${password.replace(/"/g, '""')}"`
      : password
    : // also the signs a terminal would read as a command, such as "!"
      encodeURIComponent(password).replace(/[!'()*]/g, (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`);
  // a function, so that "$&" in a password stays as it is
  return value.replace(PASSWORD, () => written);
}

export function needsPassword(value: string) {
  return value.includes(PASSWORD);
}

/** For the screen, where somebody may look over the shoulder or take a picture. */
export function hidePassword(value: string) {
  return value.replace(PASSWORD, "••••••••");
}
