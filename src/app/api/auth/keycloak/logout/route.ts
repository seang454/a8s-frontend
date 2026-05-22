import { NextResponse } from "next/server";
import { decryptOAuthToken } from "better-auth/oauth2";
import { getAuthEnv } from "@/lib/auth-env";
import { getAuth } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";
const preparedKeycloakLogoutHintCookieName = "a8s_keycloak_logout_hint";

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
    const fallbackToken = keycloakAccount.idToken.trim();
    const looksLikeJwt = fallbackToken.split(".").length === 3;
    return looksLikeJwt ? fallbackToken : null;
  }
}

function resolvePreparedKeycloakIdTokenHint(request: Request) {
  return readCookieValue(
    request.headers.get("cookie"),
    preparedKeycloakLogoutHintCookieName,
  );
}

async function buildKeycloakLogoutUrl(
  request: Request,
  idTokenHint?: string | null,
) {
  const authEnv = getAuthEnv();
  const issuer = authEnv.keycloakIssuer.replace(/\/+$/, "");
  const logoutUrl = new URL(`${issuer}/protocol/openid-connect/logout`);
  const postLogoutRedirectUrl = resolvePostLogoutRedirectUrl(request);
  const resolvedIdTokenHint =
    idTokenHint?.trim()
    || resolvePreparedKeycloakIdTokenHint(request)
    || await resolveKeycloakIdToken(request);

  logoutUrl.searchParams.set("client_id", authEnv.keycloakClientId);
  logoutUrl.searchParams.set(
    "post_logout_redirect_uri",
    postLogoutRedirectUrl.toString(),
  );

  if (resolvedIdTokenHint) {
    logoutUrl.searchParams.set("id_token_hint", resolvedIdTokenHint);
  }

  return {
    logoutUrl,
    postLogoutRedirectUrl,
  };
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const mode = requestUrl.searchParams.get("mode")?.trim().toLowerCase();

  if (mode === "prepare") {
    const trustedRequestError = requireTrustedMutationRequest(request);
    if (trustedRequestError) {
      return trustedRequestError;
    }
  }

  const keycloakIdTokenHint = await resolveKeycloakIdToken(request);
  const { logoutUrl, postLogoutRedirectUrl } = await buildKeycloakLogoutUrl(
    request,
    keycloakIdTokenHint,
  );
  const response =
    mode === "prepare"
      ? NextResponse.json({
        ready: true,
      })
      : NextResponse.redirect(logoutUrl);

  if (mode === "prepare" && keycloakIdTokenHint) {
    response.cookies.set(preparedKeycloakLogoutHintCookieName, keycloakIdTokenHint, {
      httpOnly: true,
      maxAge: 60,
      path: "/api/auth/keycloak/logout",
      sameSite: "lax",
      secure: postLogoutRedirectUrl.protocol === "https:",
    });
  } else {
    response.cookies.set(preparedKeycloakLogoutHintCookieName, "", {
      httpOnly: true,
      maxAge: 0,
      path: "/api/auth/keycloak/logout",
      sameSite: "lax",
      secure: postLogoutRedirectUrl.protocol === "https:",
    });
  }

  response.cookies.set(forceFreshKeycloakLoginCookieName, "1", {
    httpOnly: true,
    maxAge: 60 * 10,
    path: "/",
    sameSite: "lax",
    secure: postLogoutRedirectUrl.protocol === "https:",
  });

  return response;
}
