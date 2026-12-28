import { parseEnv } from "node:util";

type EnvFileVariable = { name: string; value: string; secret: boolean };

/** The settings of a .env file. Everything the browser would not see anyway is marked as secret. */
export function readEnvFile(content: string): EnvFileVariable[] {
  // Windows editors may start the file with a byte order mark, which would become part of the first name.
  return Object.entries(parseEnv(content.replace(/^\uFEFF/, ""))).flatMap(([name, value]) =>
    /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)
      ? [{ name, value: value ?? "", secret: Boolean(value) && !name.startsWith("NEXT_PUBLIC_") }]
      : [],
  );
}
