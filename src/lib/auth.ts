import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { validateAuthorizationCode } from "better-auth/oauth2";
import { genericOAuth, keycloak } from "better-auth/plugins";
import { getAuthEnv } from "@/lib/auth-env";
import {
  callBackendGitProviderConnect,
  extractGitProviderErrorMessage,
  getGitProviderLabel,
  parseGitProviderPayload,
  type SupportedGitProvider,
} from "@/lib/git-provider-sync";
import { callBackendKeycloakOnboarding } from "@/lib/keycloak-onboarding-sync";

type AuthHookContext = {
  headers?: Headers;
};

type BetterAuthTokenResponse = {
  accessToken?: string;
};

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";

type AccountRecord = {
  accountId?: string | null;
  providerId?: string | null;
  userId?: string | null;
  updatedAt?: Date | string | null;
};

function isSupportedAccountProvider(
  providerId: string | null | undefined,
): providerId is SupportedGitProvider {
  return providerId === "github" || providerId === "gitlab";
}

function isKeycloakAccountProvider(providerId: string | null | undefined) {
  return providerId === "keycloak";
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
    scope: ["repo"],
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
          // GitLab's standard OAuth applications commonly rely on `api`.
          // Better Auth's GitLab provider already adds `read_user` by default.
          scope: ["api"],
        },
      }
      : {}),
  };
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

  if (!forceFreshLogin) {
    return params;
  }

  params.max_age = "0";
  params.prompt = "login";

  return params;
}

export async function findFreshestProviderAccountId(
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

  return matchingAccounts[0]?.accountId ?? null;
}

export async function resolveFreshOAuthAccessToken(
  headers: Headers,
  providerId: string,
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
  const accessToken =
    payload
    && typeof payload === "object"
    && "accessToken" in payload
    && typeof payload.accessToken === "string"
      ? payload.accessToken.trim()
      : "";

  return {
    accessToken: accessToken || null,
    payload: payload as BetterAuthTokenResponse | string | null,
    status: response.status,
  };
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

    const connectResult = await callBackendGitProviderConnect(
      account.providerId,
      keycloakTokenResult.accessToken,
      providerTokenResult.accessToken,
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
  method: "GET" | "POST",
) {
  if (!isKeycloakAccountProvider(account.providerId)) {
    return;
  }

  const keycloakUserId = account.accountId?.trim();
  if (!keycloakUserId) {
    return;
  }

  try {
    const onboardingResult = await callBackendKeycloakOnboarding(
      keycloakUserId,
      method,
    );

    if (!onboardingResult.response.ok) {
      console.warn(
        `Failed to ${method === "POST" ? "trigger" : "refresh"} backend onboarding for Keycloak user '${keycloakUserId}': ${onboardingResult.message}`,
      );
    }
  } catch (error) {
    console.warn(
      `Failed to ${method === "POST" ? "trigger" : "refresh"} backend onboarding for Keycloak user '${keycloakUserId}'.`,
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
        mode === "create" ? "POST" : "GET",
      );
    }

    void syncGitProviderAccountToBackend(account, context);
  });
}

function createAuth() {
  const authEnv = getAuthEnv();
  const databaseFilePath = join(
    /* turbopackIgnore: true */ process.cwd(),
    authEnv.databasePath,
  );

  mkdirSync(dirname(databaseFilePath), { recursive: true });

  const database = new Database(databaseFilePath);
  database.pragma("journal_mode = WAL");

  return betterAuth({
    appName: "Autonomous A8S",
    baseURL: authEnv.betterAuthUrl,
    secret: authEnv.betterAuthSecret,
    database,
    session: {
      expiresIn: 60 * 60 * 4, // 4 hours
      updateAge: 60 * 5, // 5 minutes
      cookieCache: {
        enabled: true,
        maxAge: 60,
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
