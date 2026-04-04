function getRequiredEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const keycloakUrl = getRequiredEnv("KEYCLOAK_URL").replace(/\/+$/, "");
const keycloakRealm = getRequiredEnv("KEYCLOAK_REALM");

export const authEnv = {
  betterAuthUrl:
    process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000",
  betterAuthSecret: getRequiredEnv("BETTER_AUTH_SECRET"),
  databasePath:
    process.env.AUTH_DATABASE_PATH?.trim() || ".local/auth.db",
  keycloakClientId: getRequiredEnv("KEYCLOAK_CLIENT_ID"),
  keycloakClientSecret: getRequiredEnv("KEYCLOAK_CLIENT_SECRET"),
  keycloakIssuer: `${keycloakUrl}/realms/${keycloakRealm}`,
  keycloakRedirectUri: `${
    process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000"
  }/api/auth/callback/keycloak`,
} as const;
