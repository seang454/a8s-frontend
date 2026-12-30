import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import { DATABASE_ENGINE_OPTIONS } from "@/lib/database-engine-catalog";
import { normalizeDatabaseDeploymentRecord } from "@/lib/database-deployment-normalize";
import {
  getPublicConnection,
  licenseNote,
  needsOwnPort,
  publicPasswordProblem,
} from "@/lib/single-database";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

const read = (raw: Record<string, unknown>) =>
  normalizeDatabaseDeploymentRecord({ id: "1", name: "shop", ...raw }) as DatabaseDeploymentRecord;

const publicDatabase = (engine: string, databaseName = "shop", fields: Partial<DatabaseDeploymentRecord> = {}) =>
  getPublicConnection(
    read({
      engine,
      databaseName,
      username: "shop_user",
      publicHostnames: ["shop-db.example.test"],
      publicPort: 443,
      ...fields,
    }),
  )?.fields.map((field) => field.value);

describe("single databases", () => {
  it("does not invent what the backend does not know", () => {
    const record = read({ engine: "POSTGRESQL" });
    expect(record.status).toBe("UNKNOWN");
    expect(record.username).toBe("");
    expect(record.databaseName).toBe("");
    expect(record.serviceHost).toBeNull();
    expect(record.statusMessage).toBeNull();
    expect(record.createdAt).toBe("");
    expect(getPublicConnection(record)).toBeNull();
  });

  it("offers only engines the backend can create", () => {
    expect(DATABASE_ENGINE_OPTIONS.map((option) => option.id).sort()).toEqual([
      "cassandra",
      "mongodb",
      "mysql",
      "oracle",
      "postgresql",
      "redis",
      "sqlserver",
    ]);
    const engines = ["postgresql", "mongodb", "redis", "mysql", "cassandra", "sqlserver", "oracle"];
    expect(engines.filter(needsOwnPort)).toEqual(["mysql", "cassandra", "sqlserver", "oracle"]);
  });

  it("tells how to connect to SQL Server and Oracle", () => {
    const url = (engine: string) => {
      const record = read({ engine, databaseName: "shop", username: "shop_user", serviceHost: "x.ws.svc" });
      return buildDatabaseConnectionProfile({ ...record, serviceHosts: undefined }).connectionField?.value;
    };
    expect(url("SQLSERVER")).toBe(
      "jdbc:sqlserver://x.ws.svc:1433;databaseName=shop;encrypt=false;trustServerCertificate=true",
    );
    // the service name is the database, not the project
    expect(url("ORACLE")).toBe("jdbc:oracle:thin:@//x.ws.svc:1521/shop");
    expect(licenseNote("sqlserver")).toContain("not for production");
    expect(licenseNote("oracle")).toContain("12 GB");
    expect(licenseNote("postgresql")).toBeNull();
  });

  it("asks for a strong password on the internet", () => {
    for (const weak of ["Short1A", "alllowercase123", "NoNumbersInHere", "Shop_User12345"]) {
      expect(publicPasswordProblem(weak, "shop_user")).not.toBeNull();
    }
    expect(publicPasswordProblem("Long-Enough-2026", "shop_user")).toBeNull();
  });

  it("shows encrypted connections on port 443 without the password", () => {
    expect(publicDatabase("postgresql")).toEqual([
      "shop-db.example.test",
      "443",
      "postgresql://shop_user:<password>@shop-db.example.test:443/shop?sslmode=require",
      "jdbc:postgresql://shop-db.example.test:443/shop?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory",
    ]);
    expect(publicDatabase("mongodb")?.at(-1)).toBe(
      "mongodb://shop_user:<password>@shop-db.example.test:443/shop?authSource=shop&tls=true",
    );
    expect(publicDatabase("redis", "3")?.at(-1)).toBe(
      "rediss://shop_user:<password>@shop-db.example.test:443/3",
    );
  });

  it("tells how to connect to databases with a port of their own", () => {
    const last = (engine: string, fields = {}) =>
      publicDatabase(engine, "shop", { publicPort: 31004, ...fields })?.at(-1);
    expect(last("mysql")).toBe("jdbc:mysql://shop-db.example.test:31004/shop?sslMode=VERIFY_IDENTITY");
    expect(last("sqlserver")).toBe("jdbc:sqlserver://shop-db.example.test:31004;databaseName=shop;encrypt=true");
    expect(last("oracle")).toBe("jdbc:oracle:thin:@tcps://shop-db.example.test:31004/shop");
    expect(last("cassandra")).toBe("cqlsh shop-db.example.test 31004 --ssl -u shop_user -k shop");
  });

  it("tells how to connect to clusters", () => {
    const cluster = (engine: string, publicPort: number) =>
      publicDatabase(engine, "shop", { publicPort, deploymentMode: "cluster" });
    expect(cluster("mongodb", 443)?.at(-1)).toBe(
      "mongodb://shop_user:<password>@shop-db.example.test:443/shop?authSource=admin&tls=true&directConnection=true",
    );
    expect(cluster("redis", 443)?.at(-1)).toBe("rediss://shop_user:<password>@shop-db.example.test:443/0");
    // these two start without a database of their own
    expect(cluster("mysql", 31000)?.at(-1)).toBe("jdbc:mysql://shop-db.example.test:31000/?sslMode=VERIFY_IDENTITY");
    expect(cluster("cassandra", 31001)?.at(-1)).toBe("cqlsh shop-db.example.test 31001 --ssl -u shop_user");
  });
});
