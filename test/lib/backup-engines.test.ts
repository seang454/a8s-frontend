import { canBackUp } from "@/lib/single-database";

it("offers backups only for databases that have them", () => {
  for (const engine of ["postgresql", "MYSQL", "mongodb", "redis"]) expect(canBackUp(engine)).toBe(true);
  for (const engine of ["oracle", "sqlserver", "cassandra", "", null, undefined]) expect(canBackUp(engine)).toBe(false);
});
