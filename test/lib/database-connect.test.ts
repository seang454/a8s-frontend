import {
  clusterConnection,
  fillPassword,
  hidePassword,
  internetConnection,
  needsPassword,
} from "@/lib/database-connect";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

const database = (engine: string, fields: Partial<DatabaseDeploymentRecord> = {}) =>
  ({
    engine,
    databaseName: "shop",
    username: "shop_user",
    serviceHost: "x.ws.svc",
    servicePort: 1234,
    publicHostnames: ["shop-db.example.test"],
    publicPort: 443,
    ...fields,
  }) as DatabaseDeploymentRecord;

const command = (engine: string, from: typeof clusterConnection) =>
  from(database(engine))?.texts.find((text) => text.id === "command")?.value;

describe("how to connect to a database", () => {
  it("gives a command for each engine that has one", () => {
    expect(command("MONGODB", internetConnection)).toBe(
      'mongosh "mongodb://shop_user:<password>@shop-db.example.test:443/shop?authSource=shop&tls=true"',
    );
    // without the name, the shared port cannot tell which database is meant
    expect(command("REDIS", internetConnection)).toContain("--sni shop-db.example.test");
    expect(command("REDIS", clusterConnection)).toBe('redis-cli -u "redis://shop_user:<password>@x.ws.svc:1234/shop"');
    expect(command("POSTGRESQL", internetConnection)).toContain("sslmode=require");
    expect(command("MYSQL", internetConnection)).toContain("--ssl-mode=REQUIRED");
    expect(command("SQLSERVER", internetConnection)).toMatch(/ -N$/);
    expect(command("ORACLE", internetConnection)).toBeUndefined();
  });

  it("uses the inner address inside the cluster, and none for a private database outside", () => {
    for (const engine of ["MONGODB", "REDIS", "POSTGRESQL", "MYSQL", "SQLSERVER", "ORACLE", "CASSANDRA"]) {
      const connection = clusterConnection(database(engine));
      expect(connection?.texts[0].value).toContain("x.ws.svc");
      expect(connection?.texts.some((text) => text.value.includes("example.test"))).toBe(false);
      expect(internetConnection(database(engine, { publicHostnames: [], publicPort: null }))).toBeNull();
    }
    expect(clusterConnection(database("MONGODB", { serviceHost: null }))).toBeNull();
  });

  it("writes the password so that the address stays valid", () => {
    const uri = clusterConnection(database("MONGODB"))!.texts[0].value;
    const password = "a@b:/$&!'";
    const filled = fillPassword(uri, password);
    expect(decodeURIComponent(new URL(filled).password)).toBe(password);
    expect(filled).not.toMatch(/[!']/);
    expect(needsPassword(filled)).toBe(false);
    expect(hidePassword(uri)).not.toContain("<password>");

    const server = clusterConnection(database("SQLSERVER"))!.texts[0].value;
    expect(fillPassword(server, "Shop@123")).toContain("Password=Shop@123;");
    expect(fillPassword(server, 'a;b"c')).toContain('Password="a;b""c";');
  });
});
