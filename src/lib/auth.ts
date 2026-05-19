import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { betterAuth } from "better-auth";
import { decryptOAuthToken } from "better-auth/oauth2";
import { setTokenUtil } from "better-auth/oauth2";
import { nextCookies } from "better-auth/next-js";
import { validateAuthorizationCode } from "better-auth/oauth2";
import { genericOAuth, keycloak, oAuthProxy } from "better-auth/plugins";
import { getAuthEnv } from "@/lib/auth-env";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  callBackendBrokeredGitProviderAccount,
  callBackendLinkedGitProviders,
  callBackendGitProviderKeycloakSync,
  callBackendGitProviderConnect,
  type BrokeredGitProviderAccountPayload,
  extractLinkedGitProviders,
  extractGitProviderErrorMessage,
  getGitProviderLabel,
  isGitProviderConnectionMissing,
  parseGitProviderPayload,
  type SupportedGitProvider,
} from "@/lib/git-provider-sync";
import { extractKeycloakOnboardingErrorMessage } from "@/lib/keycloak-onboarding-sync";

type AuthHookContext = {
  headers?: Headers;
};

type BetterAuthTokenResponse = {
  accessToken?: string;
};

type ResolvedOAuthAccessTokenResult = {
  accessToken: string | null;
  payload: BetterAuthTokenResponse | KeycloakRefreshTokenResponse | string | null;
  status: number;
};

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";
const keycloakIdpHintCookieName = "a8s_keycloak_idp_hint";
const inFlightOAuthRefreshes = new Map<
  string,
  Promise<ResolvedOAuthAccessTokenResult>
>();

type AccountRecord = {
  id?: string | null;
  accountId?: string | null;
  providerId?: string | null;
  userId?: string | null;
  accessToken?: string | null;
  refreshToken?: string | null;
  idToken?: string | null;
  accessTokenExpiresAt?: Date | string | null;
  refreshTokenExpiresAt?: Date | string | null;
  scope?: string | null;
  updatedAt?: Date | string | null;
};

type KeycloakRefreshTokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_expires_in?: number;
  id_token?: string;
  scope?: string;
  error?: string;
  error_description?: string;
};

function isSupportedAccountProvider(
  providerId: string | null | undefined,
): providerId is SupportedGitProvider {
  return providerId === "github" || providerId === "gitlab";
}

function isKeycloakAccountProvider(providerId: string | null | undefined) {
  return providerId === "keycloak";
}

function resolveGitProviderAccessLevelFromScopes(
  provider: SupportedGitProvider,
  scope: string | null | undefined,
): "public" | "private" {
  const scopes = scope?.toLowerCase() ?? "";

  if (provider === "github") {
    return scopes.split(/[\s,]+/).includes("repo") ? "private" : "public";
  }

  return scopes.includes("api") || scopes.includes("read_repository")
    ? "private"
    : "public";
}

function createGithubProvider(authEnv: ReturnType<typeof getAuthEnv>) {
  if (!(authEnv.githubClientId && authEnv.githubClientSecret)) {
    return null;
  }

  if (authEnv.githubUseAppUserTokens) {
    return {
      clientId: authEnv.githubClientId,
      clientSecret: authEnv.githubClientSecret,
      // GitHub App user tokens are permission-based, so we should not request
      // OAuth scopes in the authorize URL when this mode is enabled.
      disableDefaultScope: true,
    };
  }

  return {
    clientId: authEnv.githubClientId,
    clientSecret: authEnv.githubClientSecret,
    scope: ["read:user", "user:email", "read:installations"],
  };
}

function createSocialProviders(authEnv: ReturnType<typeof getAuthEnv>) {
  const github = createGithubProvider(authEnv);

  return {
    ...(github ? { github } : {}),
    ...(authEnv.gitlabClientId && authEnv.gitlabClientSecret
      ? {
        gitlab: {
          clientId: authEnv.gitlabClientId,
          clientSecret: authEnv.gitlabClientSecret,
          issuer: authEnv.gitlabOAuthBaseUrl,
          scope: ["read_user"],
        },
      }
      : {}),
  };
}

function ensureBetterAuthSqliteSchema(database: Database.Database) {
  // Better Auth expects these base tables for the direct SQLite adapter.
  database.exec(`
    CREATE TABLE IF NOT EXISTS "user" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL UNIQUE,
      "emailVerified" INTEGER NOT NULL,
      "image" TEXT,
      "createdAt" DATE NOT NULL,
      "updatedAt" DATE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "session" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "expiresAt" DATE NOT NULL,
      "token" TEXT NOT NULL UNIQUE,
      "createdAt" DATE NOT NULL,
      "updatedAt" DATE NOT NULL,
      "ipAddress" TEXT,
      "userAgent" TEXT,
      "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS "account" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "accountId" TEXT NOT NULL,
      "providerId" TEXT NOT NULL,
      "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      "accessToken" TEXT,
      "refreshToken" TEXT,
      "idToken" TEXT,
      "accessTokenExpiresAt" DATE,
      "refreshTokenExpiresAt" DATE,
      "scope" TEXT,
      "password" TEXT,
      "createdAt" DATE NOT NULL,
      "updatedAt" DATE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "verification" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "identifier" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "expiresAt" DATE NOT NULL,
      "createdAt" DATE NOT NULL,
      "updatedAt" DATE NOT NULL
    );

    CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "session" ("userId");
    CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "account" ("userId");
    CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification" ("identifier");
  `);
}

function normalizeDate(value: Date | string | null | undefined) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value : new Date(value);
}

function readCookieValue(cookieHeader: string | null | undefined, name: string) {
  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const [rawName, ...rawValue] = cookie.split("=");

    if (rawName?.trim() === name) {
      return rawValue.join("=").trim() || null;
    }
  }

  return null;
}

function resolveKeycloakAuthorizationUrlParams(context: { request?: Request | null }) {
  const params: Record<string, string> = {};
  const forceFreshLogin = readCookieValue(
    context.request?.headers.get("cookie"),
    forceFreshKeycloakLoginCookieName,
  );
  const providerHint = readCookieValue(
    context.request?.headers.get("cookie"),
    keycloakIdpHintCookieName,
  );
  const authEnv = getAuthEnv();

  if (!forceFreshLogin) {
    if (providerHint === "github") {
      params.kc_idp_hint = authEnv.githubIdentityProviderAlias;
    } else if (providerHint === "gitlab") {
      params.kc_idp_hint = authEnv.gitlabIdentityProviderAlias;
    }

    return params;
  }

  params.max_age = "0";
  params.prompt = "login";

  if (providerHint === "github") {
    params.kc_idp_hint = authEnv.githubIdentityProviderAlias;
  } else if (providerHint === "gitlab") {
    params.kc_idp_hint = authEnv.gitlabIdentityProviderAlias;
  }

  return params;
}

function parseJwtPayload(token: string) {
  const parts = token.split(".");
  if (parts.length < 2) {
    return null;
  }

  try {
    const payload = Buffer.from(parts[1], "base64url").toString("utf8");
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isJwtExpired(token: string, clockSkewSeconds = 15) {
  const payload = parseJwtPayload(token);
  if (!payload) {
    return false;
  }

  const exp = payload.exp;
  if (typeof exp !== "number" || !Number.isFinite(exp)) {
    return false;
  }

  const expiresAtMs = exp * 1000;
  return expiresAtMs <= Date.now() + clockSkewSeconds * 1000;
}

function isStoredAccessTokenStillValid(
  providerId: string,
  accessToken: string,
  expiresAt: Date | null,
) {
  if (!accessToken) {
    return false;
  }

  if (expiresAt && expiresAt.getTime() <= Date.now()) {
    return false;
  }

  if (providerId === "keycloak" && isJwtExpired(accessToken)) {
    return false;
  }

  return true;
}

function resolveBrokeredProviderFromKeycloakToken(token: string) {
  const payload = parseJwtPayload(token);
  if (!payload) {
    return null;
  }

  const authEnv = getAuthEnv();
  const rawProvider =
    typeof payload.identity_provider === "string"
      ? payload.identity_provider
      : typeof payload.idp === "string"
        ? payload.idp
        : null;

  if (!rawProvider) {
    return null;
  }

  const normalizedProvider = rawProvider.trim().toLowerCase();
  if (normalizedProvider === authEnv.githubIdentityProviderAlias.toLowerCase()) {
    return "github" satisfies SupportedGitProvider;
  }

  if (normalizedProvider === authEnv.gitlabIdentityProviderAlias.toLowerCase()) {
    return "gitlab" satisfies SupportedGitProvider;
  }

  return null;
}

async function findFreshestProviderAccount(
  userId: string | null | undefined,
  providerId: string,
) {
  if (!userId) {
    return null;
  }

  const auth = getAuth();
  const authContext = await auth.$context;
  const matchingAccounts = (await authContext.internalAdapter.findAccounts(userId))
    .filter((account) => account.providerId === providerId)
    .sort((left, right) => {
      const leftUpdatedAt = normalizeDate(left.updatedAt)?.getTime() ?? 0;
      const rightUpdatedAt = normalizeDate(right.updatedAt)?.getTime() ?? 0;

      return rightUpdatedAt - leftUpdatedAt;
    });

  return matchingAccounts[0] ?? null;
}

export async function findFreshestProviderAccountId(
  userId: string | null | undefined,
  providerId: string,
) {
  const account = await findFreshestProviderAccount(userId, providerId);
  return account?.accountId ?? null;
}

async function decryptStoredAccountToken(
  encryptedToken: string | null | undefined,
  context: Parameters<typeof decryptOAuthToken>[1],
  options: { allowPlaintextFallback?: boolean } = {},
) {
  if (!encryptedToken) {
    return "";
  }

  try {
    return await decryptOAuthToken(
      encryptedToken,
      context,
    );
  } catch {
    const fallbackToken = encryptedToken.trim();
    const looksLikeJwt = fallbackToken.split(".").length === 3;
    return options.allowPlaintextFallback || looksLikeJwt ? fallbackToken : "";
  }
}

function createOAuthRefreshKey(
  providerId: string,
  userId: string | null | undefined,
  account: Pick<AccountRecord, "id" | "accountId"> | null | undefined,
) {
  return [
    providerId,
    userId?.trim() || "anonymous",
    account?.id?.trim() || account?.accountId?.trim() || "unknown-account",
  ].join(":");
}

async function runSingleFlightOAuthRefresh(
  key: string,
  refresh: () => Promise<ResolvedOAuthAccessTokenResult>,
) {
  const existingRefresh = inFlightOAuthRefreshes.get(key);

  if (existingRefresh) {
    return existingRefresh;
  }

  const refreshPromise = refresh().finally(() => {
    inFlightOAuthRefreshes.delete(key);
  });

  inFlightOAuthRefreshes.set(key, refreshPromise);
  return refreshPromise;
}

function logKeycloakRefreshFailure(
  label: string,
  payload: KeycloakRefreshTokenResponse | null,
  status: number,
) {
  const errorCode = payload?.error?.trim() || "unknown_error";
  const errorDescription = payload?.error_description?.trim() || "No details provided.";

  console.warn(
    `[A8S auth] ${label} failed (${status}): ${errorCode} - ${errorDescription}`,
  );
}

export async function resolveBrokeredProviderFromSession(
  headers: Headers,
  userId?: string | null,
) {
  const auth = getAuth();
  let resolvedUserId = userId ?? null;

  if (!resolvedUserId) {
    const session = await auth.api.getSession({
      headers,
    });

    resolvedUserId = session?.user?.id ?? null;
  }

  if (!resolvedUserId) {
    return null;
  }

  // 1. Try Keycloak Brokering (Identity Broker flow)
  const keycloakAccount = await findFreshestProviderAccount(
    resolvedUserId,
    "keycloak",
  );

  if (keycloakAccount) {
    const authContext = await auth.$context;
    const decryptedAccessToken = await decryptStoredAccountToken(
      keycloakAccount.accessToken,
      authContext as unknown as Parameters<typeof decryptOAuthToken>[1],
    );

    if (decryptedAccessToken) {
      const resolvedProvider = resolveBrokeredProviderFromKeycloakToken(
        decryptedAccessToken,
      );

      if (resolvedProvider) {
        return resolvedProvider;
      }
    }

    const decryptedIdToken = await decryptStoredAccountToken(
      keycloakAccount.idToken,
      authContext as unknown as Parameters<typeof decryptOAuthToken>[1],
    );

    if (decryptedIdToken) {
      const resolvedProvider = resolveBrokeredProviderFromKeycloakToken(
        decryptedIdToken,
      );

      if (resolvedProvider) {
        return resolvedProvider;
      }
    }
  }

  // 2. Try Direct Provider Accounts (Social Login flow)
  // Check for direct GitHub or GitLab accounts
  for (const provider of ["github", "gitlab"] as const) {
    const account = await findFreshestProviderAccount(resolvedUserId, provider);
    if (account) {
      return provider;
    }
  }

  return null;
}

export async function resolveFreshOAuthAccessToken(
  headers: Headers,
  providerId: string,
  userId?: string | null,
): Promise<ResolvedOAuthAccessTokenResult> {
  const auth = getAuth();
  let resolvedUserId = userId ?? null;

  if (!resolvedUserId) {
    const session = await auth.api.getSession({
      headers,
    });

    resolvedUserId = session?.user?.id ?? null;
  }

  const freshestAccountId = await findFreshestProviderAccountId(
    resolvedUserId,
    providerId,
  );

  const response = await auth.api.getAccessToken({
    body: freshestAccountId
      ? {
        providerId,
        accountId: freshestAccountId,
        userId: resolvedUserId ?? undefined,
      }
      : resolvedUserId
        ? {
          providerId,
          userId: resolvedUserId,
        }
        : {
          providerId,
        },
    headers,
    asResponse: true,
  });
  const payload = await parseGitProviderPayload(response);
  const rawAccessToken =
    payload
    && typeof payload === "object"
    && "accessToken" in payload
    && typeof payload.accessToken === "string"
      ? payload.accessToken.trim()
      : "";

  const accessToken =
    providerId === "keycloak" && rawAccessToken && isJwtExpired(rawAccessToken)
      ? ""
      : rawAccessToken;

  if (accessToken) {
    return {
      accessToken,
      payload: payload as BetterAuthTokenResponse | string | null,
      status: response.status,
    };
  }

  const authContext = await auth.$context;
  const matchingAccounts = resolvedUserId
    ? (await authContext.internalAdapter.findAccounts(resolvedUserId))
      .filter((account) => account.providerId === providerId)
      .sort((left, right) => {
        const leftUpdatedAt = normalizeDate(left.updatedAt)?.getTime() ?? 0;
        const rightUpdatedAt = normalizeDate(right.updatedAt)?.getTime() ?? 0;

        return rightUpdatedAt - leftUpdatedAt;
      })
    : [];

  const fallbackAccount = freshestAccountId
    ? matchingAccounts.find((account) => account.accountId === freshestAccountId)
    : matchingAccounts[0];
  const fallbackAccessToken =
    fallbackAccount?.accessToken
      ? await decryptStoredAccountToken(
        fallbackAccount.accessToken,
        authContext as unknown as Parameters<typeof decryptOAuthToken>[1],
        { allowPlaintextFallback: providerId !== "keycloak" },
      )
      : "";
  const fallbackAccessTokenExpiresAt = normalizeDate(
    fallbackAccount?.accessTokenExpiresAt ?? null,
  );
  const fallbackTokenStillValid =
    isStoredAccessTokenStillValid(
      providerId,
      fallbackAccessToken,
      fallbackAccessTokenExpiresAt,
    );

  if (
    providerId === "keycloak"
    && fallbackAccount?.refreshToken
    && !fallbackTokenStillValid
  ) {
    const refreshKey = createOAuthRefreshKey(
      providerId,
      resolvedUserId,
      fallbackAccount,
    );

    return runSingleFlightOAuthRefresh(refreshKey, async () => {
      const refreshResponse = await auth.api.refreshToken({
        body: fallbackAccount.accountId
          ? {
            providerId,
            accountId: fallbackAccount.accountId,
            userId: resolvedUserId ?? undefined,
          }
          : resolvedUserId
            ? {
              providerId,
              userId: resolvedUserId,
            }
            : {
              providerId,
            },
        headers,
        asResponse: true,
      });
      const refreshPayload = await parseGitProviderPayload(refreshResponse);
      const refreshedAccessToken =
        refreshPayload
        && typeof refreshPayload === "object"
        && "accessToken" in refreshPayload
        && typeof refreshPayload.accessToken === "string"
          ? refreshPayload.accessToken.trim()
          : "";

      if (refreshResponse.ok && refreshedAccessToken) {
        return {
          accessToken: refreshedAccessToken,
          payload: refreshPayload as BetterAuthTokenResponse | string | null,
          status: refreshResponse.status,
        };
      }

      if (!fallbackAccount.id) {
        return {
          accessToken: null,
          payload: refreshPayload as BetterAuthTokenResponse | string | null,
          status: refreshResponse.status,
        };
      }

      const decryptedRefreshToken = await decryptStoredAccountToken(
        fallbackAccount.refreshToken!,
        authContext as unknown as Parameters<typeof decryptOAuthToken>[1],
        { allowPlaintextFallback: true },
      );

      if (!decryptedRefreshToken) {
        return {
          accessToken: null,
          payload: refreshPayload as BetterAuthTokenResponse | string | null,
          status: refreshResponse.status,
        };
      }

      const authEnv = getAuthEnv();
      const keycloakRefreshResponse = await fetch(
        `${authEnv.keycloakIssuer}/protocol/openid-connect/token`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            grant_type: "refresh_token",
            client_id: authEnv.keycloakClientId,
            client_secret: authEnv.keycloakClientSecret,
            refresh_token: decryptedRefreshToken,
          }),
          cache: "no-store",
        },
      );
      const keycloakRefreshPayload = (await keycloakRefreshResponse.json().catch(() => null)) as KeycloakRefreshTokenResponse | null;
      const directRefreshedAccessToken = keycloakRefreshPayload?.access_token?.trim() || "";

      if (keycloakRefreshResponse.ok && directRefreshedAccessToken) {
        const refreshedRefreshToken = keycloakRefreshPayload?.refresh_token?.trim() || decryptedRefreshToken;
        const refreshedAccessTokenExpiresAt =
          typeof keycloakRefreshPayload?.expires_in === "number" && Number.isFinite(keycloakRefreshPayload.expires_in)
            ? new Date(Date.now() + keycloakRefreshPayload.expires_in * 1000)
            : undefined;
        const refreshedRefreshTokenExpiresAt =
          typeof keycloakRefreshPayload?.refresh_expires_in === "number" && Number.isFinite(keycloakRefreshPayload.refresh_expires_in)
            ? new Date(Date.now() + keycloakRefreshPayload.refresh_expires_in * 1000)
            : undefined;

        await authContext.internalAdapter.updateAccount(fallbackAccount.id, {
          accessToken: await setTokenUtil(
            directRefreshedAccessToken,
            authContext as unknown as Parameters<typeof setTokenUtil>[1],
          ),
          refreshToken: await setTokenUtil(
            refreshedRefreshToken,
            authContext as unknown as Parameters<typeof setTokenUtil>[1],
          ),
          accessTokenExpiresAt: refreshedAccessTokenExpiresAt,
          refreshTokenExpiresAt: refreshedRefreshTokenExpiresAt,
          idToken: keycloakRefreshPayload?.id_token?.trim()
            ? await setTokenUtil(
              keycloakRefreshPayload.id_token.trim(),
              authContext as unknown as Parameters<typeof setTokenUtil>[1],
            )
            : fallbackAccount.idToken || undefined,
          scope: keycloakRefreshPayload?.scope?.trim() || fallbackAccount.scope || undefined,
        });

        return {
          accessToken: directRefreshedAccessToken,
          payload: keycloakRefreshPayload,
          status: keycloakRefreshResponse.status,
        };
      }

      logKeycloakRefreshFailure(
        "Better Auth token refresh",
        null,
        refreshResponse.status,
      );
      logKeycloakRefreshFailure(
        "Direct Keycloak refresh",
        keycloakRefreshPayload,
        keycloakRefreshResponse.status,
      );

      return {
        accessToken: null,
        payload: keycloakRefreshPayload,
        status: keycloakRefreshResponse.status,
      };
    });
  }

  return {
    accessToken: fallbackTokenStillValid ? fallbackAccessToken : null,
    payload: payload as BetterAuthTokenResponse | string | null,
    status: response.status,
  };
}

export async function resolveFreshKeycloakBearerToken(
  headers: Headers,
  userId?: string | null,
) {
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    headers,
    "keycloak",
    userId,
  );

  if (keycloakTokenResult.accessToken) {
    return keycloakTokenResult.accessToken;
  }
  return null;
}

async function resolveBetterAuthAccessToken(
  headers: Headers,
  providerId: string,
  userId?: string | null,
) {
  return resolveFreshOAuthAccessToken(
    headers,
    providerId,
    userId,
  );
}

export async function resolveLinkedGitProvidersForKeycloakAccessToken(
  keycloakAccessToken: string,
) {
  try {
    const linkedProvidersResult = await callBackendLinkedGitProviders(keycloakAccessToken);

    if (!linkedProvidersResult.response.ok) {
      return [] satisfies SupportedGitProvider[];
    }

    return extractLinkedGitProviders(linkedProvidersResult.payload);
  } catch {
    return [] satisfies SupportedGitProvider[];
  }
}

export async function resolveLinkedGitProvidersForSession(
  headers: Headers,
  userId?: string | null,
) {
  const auth = getAuth();
  let resolvedUserId = userId ?? null;

  if (!resolvedUserId) {
    const session = await auth.api.getSession({
      headers,
    });

    resolvedUserId = session?.user?.id ?? null;
  }

  if (!resolvedUserId) {
    return [] satisfies SupportedGitProvider[];
  }

  const authContext = await auth.$context;
  const linkedProviders = (await authContext.internalAdapter.findAccounts(resolvedUserId))
    .map((account) => account.providerId?.trim().toLowerCase() ?? "")
    .filter(isSupportedAccountProvider);

  return [...new Set(linkedProviders)].sort() as SupportedGitProvider[];
}

export async function upsertBrokeredGitProviderAccountFromKeycloak(
  headers: Headers,
  provider: SupportedGitProvider,
  userId?: string | null,
): Promise<KeycloakPostLoginSyncResult> {
  const auth = getAuth();
  let resolvedUserId = userId ?? null;

  if (!resolvedUserId) {
    const session = await auth.api.getSession({
      headers,
    });

    resolvedUserId = session?.user?.id ?? null;
  }

  if (!resolvedUserId) {
    return {
      status: "skipped",
      provider,
      message: "An authenticated session is required to resolve the brokered provider account.",
    };
  }

  const keycloakTokenResult = await resolveBetterAuthAccessToken(
    headers,
    "keycloak",
    resolvedUserId,
  );

  if (!keycloakTokenResult.accessToken) {
    return {
      status: "skipped",
      provider,
      message: "A Keycloak access token is not available for this session.",
    };
  }

  const brokeredAccountResult = await callBackendBrokeredGitProviderAccount(
    provider,
    keycloakTokenResult.accessToken,
  );

  if (!brokeredAccountResult.response.ok) {
    return {
      status: "error",
      provider,
      message: brokeredAccountResult.message,
    };
  }

  const brokeredAccountPayload = brokeredAccountResult.payload as BrokeredGitProviderAccountPayload | null;
  const accountId = brokeredAccountPayload?.accountId?.trim() || "";
  const accessToken = brokeredAccountPayload?.accessToken?.trim() || "";

  if (!accountId || !accessToken) {
    return {
      status: "error",
      provider,
      message: `The brokered ${getGitProviderLabel(provider)} account payload was incomplete.`,
    };
  }

  const authContext = await auth.$context;
  const providerAccounts = (await authContext.internalAdapter.findAccounts(resolvedUserId))
    .filter((account) => account.providerId === provider)
    .sort((left, right) => {
      const leftUpdatedAt = normalizeDate(left.updatedAt)?.getTime() ?? 0;
      const rightUpdatedAt = normalizeDate(right.updatedAt)?.getTime() ?? 0;

      return rightUpdatedAt - leftUpdatedAt;
    });
  const encryptedAccessToken = await setTokenUtil(
    accessToken,
    authContext as unknown as Parameters<typeof setTokenUtil>[1],
  );
  const primaryProviderAccount = providerAccounts[0] ?? null;
  const accountData = {
    providerId: provider,
    accountId,
    accessToken: encryptedAccessToken,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
    refreshTokenExpiresAt: null,
    scope: null,
  };

  if (primaryProviderAccount?.id) {
    await authContext.internalAdapter.updateAccount(
      primaryProviderAccount.id,
      accountData,
    );
  } else {
    await authContext.internalAdapter.createAccount({
      userId: resolvedUserId,
      ...accountData,
    });
  }

  for (const staleAccount of providerAccounts.slice(1)) {
    if (staleAccount.id) {
      await authContext.internalAdapter.deleteAccount(staleAccount.id);
    }
  }

  return {
    status: "ready",
    provider,
    message: null,
  };
}

async function syncGitProviderAccountToBackend(
  account: AccountRecord,
  context: AuthHookContext | null,
) {
  if (!isSupportedAccountProvider(account.providerId)) {
    return;
  }

  if (!(context?.headers instanceof Headers)) {
    return;
  }

  try {
    const keycloakTokenResult = await resolveBetterAuthAccessToken(
      context.headers,
      "keycloak",
      account.userId,
    );

    if (!keycloakTokenResult.accessToken) {
      return;
    }

    const providerTokenResult = await resolveBetterAuthAccessToken(
      context.headers,
      account.providerId,
      account.userId,
    );

    if (!providerTokenResult.accessToken) {
      return;
    }

    const accessLevel = resolveGitProviderAccessLevelFromScopes(
      account.providerId,
      account.scope,
    );
    const connectResult = await callBackendGitProviderConnect(
      account.providerId,
      keycloakTokenResult.accessToken,
      providerTokenResult.accessToken,
      accessLevel,
      account.scope || null,
    );

    if (!connectResult.response.ok) {
      console.warn(
        `Failed to sync ${getGitProviderLabel(account.providerId)} token into the backend Git integration store: ${extractGitProviderErrorMessage(
          connectResult.payload,
          `Failed to connect ${getGitProviderLabel(account.providerId)}.`,
        )}`,
      );
    }
  } catch (error) {
    const providerLabel = getGitProviderLabel(account.providerId);

    console.warn(
      `Failed to sync ${providerLabel} token into the backend Git integration store.`,
      error,
    );
  }
}

async function syncKeycloakAccountOnboarding(
  account: AccountRecord,
  context: AuthHookContext | null,
  method: "GET" | "POST",
) {
  if (!isKeycloakAccountProvider(account.providerId)) {
    return;
  }

  if (!(context?.headers instanceof Headers) || !account.userId) {
    return;
  }

  try {
    const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
      context.headers,
      account.userId,
    );

    if (!keycloakAccessToken) {
      return;
    }

    const onboardingResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/workspaces/bootstrap`,
      {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );
    const payload = await onboardingResponse.json().catch(() => null);
    const message = extractKeycloakOnboardingErrorMessage(
      payload,
      method === "POST"
        ? "Failed to trigger backend workspace bootstrap."
        : "Failed to load backend workspace bootstrap status.",
    );

    if (!onboardingResponse.ok) {
      console.warn(
        `Failed to ${method === "POST" ? "trigger" : "refresh"} backend workspace bootstrap for user '${account.userId}': ${message}`,
      );
    }
  } catch (error) {
    console.warn(
      `Failed to ${method === "POST" ? "trigger" : "refresh"} backend workspace bootstrap for user '${account.userId}'.`,
      error,
    );
  }
}

export async function ensureBackendWorkspaceBootstrap(
  headers: Headers,
  userId?: string | null,
  method: "GET" | "POST" = "POST",
) {
  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    headers,
    userId,
  );

  if (!keycloakAccessToken) {
    return {
      ok: false,
      status: 401,
      message: "A Keycloak access token is required before workspace bootstrap.",
      payload: null as unknown,
    };
  }

  const onboardingResponse = await fetch(
    `${getBackendApiBaseUrl()}/api/v1/workspaces/bootstrap`,
    {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    },
  );
  const payload = await onboardingResponse.json().catch(() => null);
  const message = extractKeycloakOnboardingErrorMessage(
    payload,
    method === "POST"
      ? "Failed to trigger backend workspace bootstrap."
      : "Failed to load backend workspace bootstrap status.",
  );

  return {
    ok: onboardingResponse.ok,
    status: onboardingResponse.status,
    message,
    payload,
  };
}

async function syncBrokeredKeycloakGitProviderToBackend(
  account: AccountRecord,
  context: AuthHookContext | null,
) {
  if (!isKeycloakAccountProvider(account.providerId)) {
    return;
  }

  if (!(context?.headers instanceof Headers)) {
    return;
  }

  try {
    const keycloakTokenResult = await resolveBetterAuthAccessToken(
      context.headers,
      "keycloak",
      account.userId,
    );

    if (!keycloakTokenResult.accessToken) {
      return;
    }

    const brokeredProvider = resolveBrokeredProviderFromKeycloakToken(
      keycloakTokenResult.accessToken,
    );

    if (!brokeredProvider) {
      return;
    }

    const providersToTry: SupportedGitProvider[] = [brokeredProvider];

    for (const provider of providersToTry) {
      const syncResult = await callBackendGitProviderKeycloakSync(
        provider,
        keycloakTokenResult.accessToken,
      );

      if (syncResult.response.ok) {
        return;
      }

      if (isGitProviderConnectionMissing(syncResult.response.status, syncResult.message)) {
        continue;
      }

      console.warn(
        `Failed to sync ${getGitProviderLabel(provider)} repo access after Keycloak social login: ${syncResult.message}`,
      );
      return;
    }
  } catch (error) {
    console.warn(
      "Failed to sync brokered Keycloak Git provider into the backend Git integration store.",
      error,
    );
  }
}

async function syncBrokeredKeycloakProviderAccount(
  account: AccountRecord,
  context: AuthHookContext | null,
) {
  if (!isKeycloakAccountProvider(account.providerId)) {
    return;
  }

  if (!(context?.headers instanceof Headers)) {
    return;
  }

  if (!account.userId) {
    return;
  }

  try {
    const keycloakTokenResult = await resolveBetterAuthAccessToken(
      context.headers,
      "keycloak",
      account.userId,
    );

    if (!keycloakTokenResult.accessToken) {
      return;
    }

    const brokeredProvider = resolveBrokeredProviderFromKeycloakToken(
      keycloakTokenResult.accessToken,
    );

    if (!brokeredProvider) {
      return;
    }

    const upsertResult = await upsertBrokeredGitProviderAccountFromKeycloak(
      context.headers,
      brokeredProvider,
      account.userId,
    );

    if (upsertResult.status === "error") {
      console.warn(
        `Failed to upsert brokered ${getGitProviderLabel(brokeredProvider)} account after Keycloak sign-in: ${upsertResult.message ?? "unknown error"}`,
      );
    }
  } catch (error) {
    console.warn(
      "Failed to upsert the brokered Git provider account after Keycloak sign-in.",
      error,
    );
  }
}

function scheduleAccountBackendSync(
  account: AccountRecord,
  context: AuthHookContext | null,
  mode: "create" | "update",
) {
  queueMicrotask(() => {
    if (isKeycloakAccountProvider(account.providerId)) {
      void syncKeycloakAccountOnboarding(
        account,
        context,
        mode === "create" ? "POST" : "GET",
      );
      void syncBrokeredKeycloakProviderAccount(account, context);
      void syncBrokeredKeycloakGitProviderToBackend(account, context);
    }

    void syncGitProviderAccountToBackend(account, context);
  });
}

type KeycloakPostLoginSyncResult = {
  status: "ready" | "skipped" | "error";
  provider: SupportedGitProvider | null;
  message: string | null;
};

export async function connectBetterAuthGitProviderToBackend(
  headers: Headers,
  provider: SupportedGitProvider,
  userId?: string | null,
): Promise<KeycloakPostLoginSyncResult> {
  const auth = getAuth();
  let resolvedUserId = userId ?? null;
  if (!resolvedUserId) {
    const session = await auth.api.getSession({ headers });
    resolvedUserId = session?.user?.id ?? null;
  }

  const providerTokenResult = await resolveBetterAuthAccessToken(
    headers,
    provider,
    resolvedUserId,
  );

  if (!providerTokenResult.accessToken) {
    return {
      status: "skipped",
      provider,
      message: `A ${getGitProviderLabel(provider)} access token is not available for this session.`,
    };
  }

  const keycloakTokenResult = await resolveBetterAuthAccessToken(
    headers,
    "keycloak",
    resolvedUserId,
  );

  const authToken = keycloakTokenResult.accessToken || providerTokenResult.accessToken;

  const providerAccount = resolvedUserId
    ? await findFreshestProviderAccount(resolvedUserId, provider)
    : null;
  const accessLevel = resolveGitProviderAccessLevelFromScopes(
    provider,
    providerAccount?.scope,
  );

  const connectResult = await callBackendGitProviderConnect(
    provider,
    authToken,
    providerTokenResult.accessToken,
    accessLevel,
    providerAccount?.scope || null,
  );

  if (connectResult.response.ok) {
    return {
      status: "ready",
      provider,
      message: null,
    };
  }

  return {
    status: "error",
    provider,
    message: connectResult.message,
  };
}

export async function completeKeycloakPostLoginSync(
  headers: Headers,
  userId?: string | null,
): Promise<KeycloakPostLoginSyncResult> {
  const keycloakTokenResult = await resolveBetterAuthAccessToken(
    headers,
    "keycloak",
    userId,
  );

  if (!keycloakTokenResult.accessToken) {
    return {
      status: "skipped",
      provider: null,
      message: "A Keycloak access token is not available for this session.",
    };
  }

  const brokeredProvider = resolveBrokeredProviderFromKeycloakToken(
    keycloakTokenResult.accessToken,
  );
  const providersToTry: SupportedGitProvider[] = brokeredProvider
    ? [brokeredProvider]
    : [];

  let firstHardFailure: {
    provider: SupportedGitProvider;
    message: string;
  } | null = null;

  for (const provider of providersToTry) {
    const syncResult = await callBackendGitProviderKeycloakSync(
      provider,
      keycloakTokenResult.accessToken,
    );

    if (syncResult.response.ok) {
      return {
        status: "ready",
        provider,
        message: null,
      };
    }

    if (isGitProviderConnectionMissing(syncResult.response.status, syncResult.message)) {
      continue;
    }

    firstHardFailure ??= {
      provider,
      message: syncResult.message,
    };
  }

  if (firstHardFailure) {
    return {
      status: "error",
      provider: firstHardFailure.provider,
      message: firstHardFailure.message,
    };
  }

  return {
    status: "skipped",
    provider: null,
    message: null,
  };
}

let authDbInstance: Database.Database | undefined;

export function getAuthDatabase(): Database.Database {
  if (authDbInstance) {
    return authDbInstance;
  }
  getAuth();
  return authDbInstance!;
}

function createAuth() {
  const authEnv = getAuthEnv();
  const databaseFilePath = join(
    /* turbopackIgnore: true */ process.cwd(),
    authEnv.databasePath,
  );

  mkdirSync(dirname(databaseFilePath), { recursive: true });

  const database = new Database(databaseFilePath);
  authDbInstance = database;
  ensureBetterAuthSqliteSchema(database);
  database.pragma("journal_mode = WAL");

  return betterAuth({
    appName: "Autonomous A8S",
    baseURL: authEnv.betterAuthUrl,
    secret: authEnv.betterAuthSecret,
    trustedOrigins: authEnv.betterAuthTrustedOrigins,
    database,
    session: {
      expiresIn: authEnv.sessionExpiresInSeconds,
      updateAge: 60 * 5, // 5 minutes
      cookieCache: {
        enabled: true,
        maxAge: 60,
        strategy: "jwe",
      },
    },
      account: {
        encryptOAuthTokens: true,
        accountLinking: {
          enabled: true,
          allowDifferentEmails: true,
          trustedProviders: ["github", "gitlab"],
        },
      },
    databaseHooks: {
      account: {
        create: {
          async before(account, context) {
            if (account.accountId && account.providerId) {
              try {
                // Delete any existing account mapping for the same provider account ID
                // to prevent "account_already_linked_to_different_user" conflicts when user IDs change.
                database
                  .prepare(
                    'DELETE FROM "account" WHERE "accountId" = ? AND "providerId" = ?'
                  )
                  .run(account.accountId, account.providerId);
              } catch (e) {
                console.error("Failed to clear conflicting account mapping:", e);
              }
            }
          },
          async after(account, context) {
            scheduleAccountBackendSync(
              account as AccountRecord,
              context as AuthHookContext,
              "create",
            );
          },
        },
        update: {
          async after(account, context) {
            scheduleAccountBackendSync(
              account as AccountRecord,
              context as AuthHookContext,
              "update",
            );
          },
        },
      },
    },
    socialProviders: createSocialProviders(authEnv),
    plugins: [
      ...(authEnv.betterAuthProxyProductionUrl
        ? [
          oAuthProxy({
            productionURL: authEnv.betterAuthProxyProductionUrl,
            maxAge: 60,
            providers: ["github", "gitlab"],
          }),
        ]
        : []),
      genericOAuth({
        config: [
          {
            ...keycloak({
              clientId: authEnv.keycloakClientId,
              clientSecret: authEnv.keycloakClientSecret,
              issuer: authEnv.keycloakIssuer,
              redirectURI: authEnv.keycloakRedirectUri,
              pkce: true,
              overrideUserInfo: true,
            }),
            authorizationUrlParams: resolveKeycloakAuthorizationUrlParams,
            issuer: authEnv.keycloakIssuer,
            requireIssuerValidation: true,
            async getToken({ code, codeVerifier }) {
              return validateAuthorizationCode({
                code,
                codeVerifier,
                redirectURI: authEnv.keycloakRedirectUri,
                options: {
                  clientId: authEnv.keycloakClientId,
                  clientSecret: authEnv.keycloakClientSecret,
                  redirectURI: authEnv.keycloakRedirectUri,
                },
                tokenEndpoint: `${authEnv.keycloakIssuer}/protocol/openid-connect/token`,
              });
            },
          },
        ],
      }),
      nextCookies(),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | undefined;

export function getAuth(): AuthInstance {
  if (authInstance) {
    return authInstance;
  }

  authInstance = createAuth();
  return authInstance;
}

export type AppSession = AuthInstance["$Infer"]["Session"];
