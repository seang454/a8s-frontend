function getRequiredEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getAuthEnv() {
  const betterAuthUrl =
    process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";
  const githubClientId = process.env.GITHUB_CLIENT_ID?.trim() || null;
  const githubClientSecret = process.env.GITHUB_CLIENT_SECRET?.trim() || null;
  const gitlabClientId = process.env.GITLAB_CLIENT_ID?.trim() || null;
  const gitlabClientSecret = process.env.GITLAB_CLIENT_SECRET?.trim() || null;
  const keycloakUrl = getRequiredEnv("KEYCLOAK_URL").replace(/\/+$/, "");
  const keycloakRealm = getRequiredEnv("KEYCLOAK_REALM");

  return {
    betterAuthUrl,
    betterAuthSecret: getRequiredEnv("BETTER_AUTH_SECRET"),
    databasePath:
      process.env.AUTH_DATABASE_PATH?.trim() || ".local/auth.db",
    githubClientId,
    githubClientSecret,
    githubIdentityProviderAlias:
      process.env.KEYCLOAK_GITHUB_IDENTITY_PROVIDER_ALIAS?.trim() || "github",
    gitlabClientId,
    gitlabClientSecret,
    gitlabIdentityProviderAlias:
      process.env.KEYCLOAK_GITLAB_IDENTITY_PROVIDER_ALIAS?.trim() || "gitlab",
    gitlabOAuthBaseUrl:
      process.env.GITLAB_OAUTH_BASE_URL?.trim().replace(/\/+$/, "")
      || "https://gitlab.com",
    keycloakClientId: getRequiredEnv("KEYCLOAK_CLIENT_ID"),
    keycloakClientSecret: getRequiredEnv("KEYCLOAK_CLIENT_SECRET"),
    keycloakIssuer: `${keycloakUrl}/realms/${keycloakRealm}`,
    keycloakRedirectUri: `${betterAuthUrl}/api/auth/callback/keycloak`,
  } as const;
}

export type AuthEnv = ReturnType<typeof getAuthEnv>;
