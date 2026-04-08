import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { validateAuthorizationCode } from "better-auth/oauth2";
import { genericOAuth, keycloak } from "better-auth/plugins";

function getRequiredEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const betterAuthUrl =
  process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";
const keycloakUrl = getRequiredEnv("KEYCLOAK_URL").replace(/\/+$/, "");
const keycloakRealm = getRequiredEnv("KEYCLOAK_REALM");
const keycloakIssuer = `${keycloakUrl}/realms/${keycloakRealm}`;
const keycloakRedirectUri = `${betterAuthUrl}/api/auth/callback/keycloak`;
const databasePath = join(
  process.cwd(),
  process.env.AUTH_DATABASE_PATH?.trim() || ".local/auth.db",
);

mkdirSync(dirname(databasePath), { recursive: true });

const database = new Database(databasePath);
database.pragma("journal_mode = WAL");

export const auth = betterAuth({
  appName: "Autonomous A8S",
  baseURL: betterAuthUrl,
  secret: getRequiredEnv("BETTER_AUTH_SECRET"),
  database,
  session: {
    expiresIn: 60 * 60 * 4,
    updateAge: 60 * 5,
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
            clientId: getRequiredEnv("KEYCLOAK_CLIENT_ID"),
            clientSecret: getRequiredEnv("KEYCLOAK_CLIENT_SECRET"),
            issuer: keycloakIssuer,
            redirectURI: keycloakRedirectUri,
            pkce: true,
            overrideUserInfo: true,
          }),
          issuer: keycloakIssuer,
          requireIssuerValidation: true,
          async getToken({ code, codeVerifier }) {
            return validateAuthorizationCode({
              code,
              codeVerifier,
              redirectURI: keycloakRedirectUri,
              options: {
                clientId: getRequiredEnv("KEYCLOAK_CLIENT_ID"),
                clientSecret: getRequiredEnv("KEYCLOAK_CLIENT_SECRET"),
                redirectURI: keycloakRedirectUri,
              },
              tokenEndpoint: `${keycloakIssuer}/protocol/openid-connect/token`,
            });
          },
        },
      ],
    }),
    nextCookies(),
  ],
});
