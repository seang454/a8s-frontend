import { normalizeDatabaseEngineId } from "@/lib/database-deployment-ui";

type DatabaseConnectionProfileField = {
  id: string;
  label: string;
  value: string;
  fullWidth?: boolean;
  monospace?: boolean;
  tone?: "database" | "security" | "connection";
};

type DatabaseConnectionProfile = {
  primaryField: DatabaseConnectionProfileField | null;
  secondaryFields: DatabaseConnectionProfileField[];
  connectionFields: DatabaseConnectionProfileField[];
  connectionField: DatabaseConnectionProfileField | null;
};

type BuildDatabaseConnectionProfileInput = {
  engine: string | null | undefined;
  databaseName: string | null | undefined;
  username: string | null | undefined;
  serviceHost: string | null | undefined;
  serviceHosts?: Array<string | null | undefined> | null | undefined;
  servicePort: number | null | undefined;
  connectionTlsEnabled: boolean;
  connectionServiceName?: string | null | undefined;
};

function readTrimmedString(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildJdbcHostPort(host: string | null, port: number | null) {
  if (!host || port == null || !Number.isFinite(port)) {
    return null;
  }

  return `${host}:${port}`;
}

function buildHostPorts(hosts: string[], port: number | null) {
  if (port == null || !Number.isFinite(port)) {
    return [];
  }

  return hosts.map((host) => `${host}:${port}`);
}

function buildRedisClusterHosts(hosts: string[]) {
  if (hosts.length !== 1) {
    return hosts;
  }

  const seedHost = hosts[0];
  const leaderMatch = /^(.*redis-leader-)0(\..*)$/i.exec(seedHost);
  if (!leaderMatch) {
    return hosts;
  }

  return [0, 1, 2].map((index) => `${leaderMatch[1]}${index}${leaderMatch[2]}`);
}

function encodePathSegment(value: string) {
  return encodeURIComponent(value);
}

function buildField(
  id: string,
  label: string,
  value: string | null,
  options: Omit<DatabaseConnectionProfileField, "id" | "label" | "value"> = {},
) {
  if (!value) {
    return null;
  }

  return {
    id,
    label,
    value,
    ...options,
  } satisfies DatabaseConnectionProfileField;
}

export function buildDatabaseConnectionProfile({
  engine,
  databaseName,
  username,
  serviceHost,
  serviceHosts,
  servicePort,
  connectionTlsEnabled,
  connectionServiceName,
}: BuildDatabaseConnectionProfileInput): DatabaseConnectionProfile {
  const normalizedEngine = normalizeDatabaseEngineId(engine);
  const trimmedDatabaseName = readTrimmedString(databaseName);
  const trimmedUsername = readTrimmedString(username);
  const trimmedHost = readTrimmedString(serviceHost);
  const trimmedHosts = (serviceHosts || [])
    .map(readTrimmedString)
    .filter((host): host is string => host !== null);
  const connectionHosts = trimmedHosts.length > 0 ? trimmedHosts : trimmedHost ? [trimmedHost] : [];
  const trimmedServiceName = readTrimmedString(connectionServiceName);
  const hostPort = buildJdbcHostPort(trimmedHost, servicePort ?? null);
  const hostPorts = buildHostPorts(connectionHosts, servicePort ?? null);
  const primaryFields: Array<DatabaseConnectionProfileField | null> = [];
  const secondaryFields: Array<DatabaseConnectionProfileField | null> = [];
  const connectionFields: Array<DatabaseConnectionProfileField | null> = [];

  switch (normalizedEngine) {
    case "postgresql": {
      primaryFields.push(
        buildField("database", "Database", trimmedDatabaseName, { tone: "database" }),
      );
      secondaryFields.push(
        buildField(
          "sslMode",
          "SSL mode",
          connectionTlsEnabled ? "require" : "disable",
          { tone: "security" },
        ),
      );

      if (hostPort && trimmedDatabaseName) {
        const sslMode = connectionTlsEnabled ? "require" : "disable";
        connectionFields.push(buildField(
          "jdbcUrl",
          "JDBC URL",
          `jdbc:postgresql://${hostPort}/${encodePathSegment(trimmedDatabaseName)}?sslmode=${sslMode}`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }

    case "mysql": {
      primaryFields.push(
        buildField("database", "Database", trimmedDatabaseName, { tone: "database" }),
      );
      secondaryFields.push(
        buildField(
          "sslMode",
          "SSL mode",
          connectionTlsEnabled ? "REQUIRED" : "DISABLED",
          { tone: "security" },
        ),
      );

      if (hostPort && trimmedDatabaseName) {
        connectionFields.push(buildField(
          "jdbcUrl",
          "JDBC URL",
          `jdbc:mysql://${hostPort}/${encodePathSegment(trimmedDatabaseName)}?sslMode=${
            connectionTlsEnabled ? "REQUIRED" : "DISABLED"
          }`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }

    case "sqlserver": {
      primaryFields.push(
        buildField("database", "Database", trimmedDatabaseName, { tone: "database" }),
      );
      secondaryFields.push(
        buildField(
          "authentication",
          "Authentication",
          "SQL Server Authentication",
          { tone: "security" },
        ),
      );
      secondaryFields.push(
        buildField("encrypt", "Encrypt", connectionTlsEnabled ? "true" : "false", {
          tone: "security",
        }),
      );

      if (hostPort && trimmedDatabaseName) {
        connectionFields.push(buildField(
          "jdbcUrl",
          "JDBC URL",
          `jdbc:sqlserver://${hostPort};databaseName=${trimmedDatabaseName};encrypt=${
            connectionTlsEnabled ? "true" : "false"
          };trustServerCertificate=true`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }

    case "redis": {
      primaryFields.push(
        buildField("databaseIndex", "Database index", trimmedDatabaseName, {
          tone: "database",
        }),
      );
      secondaryFields.push(
        buildField("aclUser", "ACL user", trimmedUsername || "default", {
          tone: "security",
        }),
      );
      secondaryFields.push(
        buildField("protocol", "Protocol", connectionTlsEnabled ? "rediss" : "redis", {
          tone: "security",
        }),
      );

      if (hostPort && trimmedDatabaseName) {
        connectionFields.push(buildField(
          "redisUri",
          "Redis URI",
          `${connectionTlsEnabled ? "rediss" : "redis"}://${hostPort}/${trimmedDatabaseName}`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }

      const redisClusterHostPorts = buildHostPorts(
        buildRedisClusterHosts(connectionHosts),
        servicePort ?? null,
      );
      if (redisClusterHostPorts.length > 0) {
        connectionFields.push(buildField(
          "redisClusterUri",
          "DataGrip Cluster URI",
          `jdbc:redis:cluster://${redisClusterHostPorts.join(",")}`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }

    case "oracle": {
      primaryFields.push(
        buildField("serviceName", "Service name", trimmedServiceName || trimmedDatabaseName, {
          tone: "database",
        }),
      );
      secondaryFields.push(
        buildField("connectionType", "Connection type", "Service name", {
          tone: "security",
        }),
      );
      secondaryFields.push(
        buildField("authentication", "Authentication", "User & Password", {
          tone: "security",
        }),
      );

      if (hostPort && (trimmedServiceName || trimmedDatabaseName)) {
        connectionFields.push(buildField(
          "jdbcUrl",
          "JDBC URL",
          `jdbc:oracle:thin:@//${hostPort}/${encodePathSegment(
            trimmedServiceName || trimmedDatabaseName || "",
          )}`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }

    case "cassandra": {
      primaryFields.push(
        buildField("keyspace", "Keyspace", trimmedDatabaseName, { tone: "database" }),
      );
      secondaryFields.push(
        buildField("authentication", "Authentication", "Username & Password", {
          tone: "security",
        }),
      );
      secondaryFields.push(
        buildField("tls", "TLS", connectionTlsEnabled ? "on" : "off", {
          tone: "security",
        }),
      );

      if (hostPort && trimmedDatabaseName) {
        connectionFields.push(buildField(
          "jdbcUrl",
          "JDBC URL",
          `jdbc:cassandra://${hostPort}/${encodePathSegment(trimmedDatabaseName)}${
            connectionTlsEnabled ? "?sslenabled=true&verifyservercertificate=true" : ""
          }`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }

      if (trimmedHost && servicePort != null) {
        const cqlshParts = [
          "cqlsh",
          trimmedHost,
          String(servicePort),
          connectionTlsEnabled ? "--ssl" : null,
          trimmedUsername ? `-u ${trimmedUsername}` : null,
          trimmedDatabaseName ? `-k ${trimmedDatabaseName}` : null,
        ].filter(Boolean);

        connectionFields.push(buildField(
          "cqlshCommand",
          "cqlsh command",
          cqlshParts.join(" "),
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }

    case "mongodb": {
      primaryFields.push(
        buildField("database", "Database", trimmedDatabaseName, { tone: "database" }),
      );
      secondaryFields.push(
        buildField("authDatabase", "Auth database", trimmedDatabaseName, {
          tone: "security",
        }),
      );
      secondaryFields.push(
        buildField("tls", "TLS", connectionTlsEnabled ? "true" : "false", {
          tone: "security",
        }),
      );

      if (hostPorts.length > 0 && trimmedDatabaseName) {
        connectionFields.push(buildField(
          "mongoUri",
          "Mongo URI",
          `mongodb://${hostPorts.join(",")}/${encodePathSegment(trimmedDatabaseName)}?authSource=${encodePathSegment(
            trimmedDatabaseName,
          )}&tls=${connectionTlsEnabled ? "true" : "false"}${
            connectionTlsEnabled ? "&tlsAllowInvalidCertificates=true" : ""
          }`,
          { fullWidth: true, monospace: true, tone: "connection" },
        ));
      }
      break;
    }
  }

  const normalizedConnectionFields = connectionFields.filter(
    (field): field is DatabaseConnectionProfileField => field !== null,
  );

  return {
    primaryField: primaryFields.find(Boolean) || null,
    secondaryFields: secondaryFields.filter(
      (field): field is DatabaseConnectionProfileField => field !== null,
    ),
    connectionFields: normalizedConnectionFields,
    connectionField: normalizedConnectionFields[0] || null,
  };
}

export type { DatabaseConnectionProfile, DatabaseConnectionProfileField };
