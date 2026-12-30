import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import { DATABASE_ENGINE_OPTIONS } from "@/lib/database-engine-catalog";
import { normalizeDatabaseDeploymentRecord } from "@/lib/database-deployment-normalize";
import {
  canBePublicDatabase,
  getPublicConnection,
  licenseNote,
  publicPasswordProblem,
} from "@/lib/single-database";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

const read = (raw: Record<string, unknown>) =>
  normalizeDatabaseDeploymentRecord({ id: "1", name: "shop", ...raw }) as DatabaseDeploymentRecord;

const publicDatabase = (engine: string, databaseName = "shop") =>
  getPublicConnection(
    read({
      engine,
      databaseName,
      username: "shop_user",
      publicHostnames: ["shop-db.example.test"],
      publicPort: 443,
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
    expect(engines.filter((engine) => canBePublicDatabase(engine))).toEqual(["postgresql", "mongodb", "redis"]);
    expect(engines.filter((engine) => canBePublicDatabase(engine, true))).toEqual(["postgresql"]);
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
});
