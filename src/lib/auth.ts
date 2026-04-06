import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { validateAuthorizationCode } from "better-auth/oauth2";
import { genericOAuth, keycloak } from "better-auth/plugins";
import { getAuthEnv } from "@/lib/auth-env";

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
    },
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
            prompt: "login",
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
