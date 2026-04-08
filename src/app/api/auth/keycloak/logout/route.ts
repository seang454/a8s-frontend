import { NextResponse } from "next/server";
import { decryptOAuthToken } from "better-auth/oauth2";
import { getAuthEnv } from "@/lib/auth-env";
import { getAuth } from "@/lib/auth";

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";

type StoredAccountRecord = {
  providerId?: string | null;
  idToken?: string | null;
  updatedAt?: Date | string | null;
};

function normalizeDate(value: Date | string | null | undefined) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value : new Date(value);
}

function resolvePostLogoutRedirectUrl(request: Request) {
  const authEnv = getAuthEnv();
  const requestUrl = new URL(request.url);
  const redirectTo = requestUrl.searchParams.get("redirectTo")?.trim() || "/home";

  try {
    const resolvedUrl = new URL(redirectTo, authEnv.betterAuthUrl);
    const appOrigin = new URL(authEnv.betterAuthUrl).origin;

    if (resolvedUrl.origin !== appOrigin) {
      return new URL("/home", authEnv.betterAuthUrl);
    }

    return resolvedUrl;
  } catch {
    return new URL("/home", authEnv.betterAuthUrl);
  }
}

async function resolveKeycloakIdToken(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return null;
  }

  const authContext = await auth.$context;
  const keycloakAccount = (
    await authContext.internalAdapter.findAccounts(session.user.id)
  )
    .filter((account) => account.providerId === "keycloak")
    .sort((left, right) => {
      const leftUpdatedAt = normalizeDate(left.updatedAt)?.getTime() ?? 0;
      const rightUpdatedAt = normalizeDate(right.updatedAt)?.getTime() ?? 0;

      return rightUpdatedAt - leftUpdatedAt;
    })[0] as StoredAccountRecord | undefined;

  if (!(keycloakAccount?.idToken && typeof keycloakAccount.idToken === "string")) {
    return null;
  }

  try {
    return await decryptOAuthToken(
      keycloakAccount.idToken,
      authContext as unknown as Parameters<typeof decryptOAuthToken>[1],
    );
  } catch {
    return null;
  }
}

async function buildKeycloakLogoutUrl(request: Request) {
  const authEnv = getAuthEnv();
  const issuer = authEnv.keycloakIssuer.replace(/\/+$/, "");
  const logoutUrl = new URL(`${issuer}/protocol/openid-connect/logout`);
  const postLogoutRedirectUrl = resolvePostLogoutRedirectUrl(request);
  const idTokenHint = await resolveKeycloakIdToken(request);

  logoutUrl.searchParams.set("client_id", authEnv.keycloakClientId);
  logoutUrl.searchParams.set(
    "post_logout_redirect_uri",
    postLogoutRedirectUrl.toString(),
  );

  if (idTokenHint) {
    logoutUrl.searchParams.set("id_token_hint", idTokenHint);
  }

  return {
    logoutUrl,
    postLogoutRedirectUrl,
  };
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const mode = requestUrl.searchParams.get("mode")?.trim().toLowerCase();
  const { logoutUrl, postLogoutRedirectUrl } = await buildKeycloakLogoutUrl(request);
  const response =
    mode === "prepare"
      ? NextResponse.json({
        logoutUrl: logoutUrl.toString(),
      })
      : NextResponse.redirect(logoutUrl);

  response.cookies.set(forceFreshKeycloakLoginCookieName, "1", {
    httpOnly: true,
    maxAge: 60 * 10,
    path: "/",
    sameSite: "lax",
    secure: postLogoutRedirectUrl.protocol === "https:",
  });

  return response;
}
