function getRequiredEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getBooleanEnv(name: string) {
  const value = process.env[name]?.trim().toLowerCase();

  if (!value) {
    return false;
  }

  return ["1", "true", "yes", "on"].includes(value);
}

function getPositiveIntegerEnv(name: string, fallback: number) {
  const value = process.env[name]?.trim();

  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

function getOptionalUrlEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    return null;
  }

  return value.replace(/\/+$/, "");
}

function getStringListEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    return [];
  }

  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function resolveOrigin(url: string) {
  return new URL(url).origin;
}

export function getAuthEnv() {
  const betterAuthUrl =
    getOptionalUrlEnv("BETTER_AUTH_URL") || "http://localhost:3000";
  const betterAuthProxyProductionUrl =
    getOptionalUrlEnv("BETTER_AUTH_PROXY_PRODUCTION_URL");
  const betterAuthTrustedOrigins = Array.from(
    new Set([
      resolveOrigin(betterAuthUrl),
      ...(betterAuthProxyProductionUrl
        ? [resolveOrigin(betterAuthProxyProductionUrl)]
        : []),
      ...getStringListEnv("BETTER_AUTH_TRUSTED_ORIGINS"),
    ]),
  );
  const githubClientId = process.env.GITHUB_CLIENT_ID?.trim() || null;
  const githubClientSecret = process.env.GITHUB_CLIENT_SECRET?.trim() || null;
  const gitlabClientId = process.env.GITLAB_CLIENT_ID?.trim() || null;
  const gitlabClientSecret = process.env.GITLAB_CLIENT_SECRET?.trim() || null;
  const keycloakUrl = getRequiredEnv("KEYCLOAK_URL").replace(/\/+$/, "");
  const keycloakRealm = getRequiredEnv("KEYCLOAK_REALM");
  const keycloakCallbackBaseUrl =
    betterAuthProxyProductionUrl || betterAuthUrl;

  return {
    betterAuthUrl,
    betterAuthProxyProductionUrl,
    betterAuthTrustedOrigins,
    betterAuthSecret: getRequiredEnv("BETTER_AUTH_SECRET"),
    databasePath:
      process.env.AUTH_DATABASE_PATH?.trim() || ".local/auth.db",
    sessionExpiresInSeconds: getPositiveIntegerEnv(
      "AUTH_SESSION_EXPIRES_IN_SECONDS",
      60 * 60 * 24 * 30,
    ),
    githubClientId,
    githubClientSecret,
    githubUseAppUserTokens: getBooleanEnv("GITHUB_USE_APP_USER_TOKENS"),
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
    keycloakRedirectUri: `${keycloakCallbackBaseUrl}/api/auth/callback/keycloak`,
  } as const;
}

export type AuthEnv = ReturnType<typeof getAuthEnv>;
