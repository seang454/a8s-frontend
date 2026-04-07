import { NextResponse } from "next/server";
import { getAuthEnv } from "@/lib/auth-env";

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";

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

export async function GET(request: Request) {
  const authEnv = getAuthEnv();
  const issuer = authEnv.keycloakIssuer.replace(/\/+$/, "");
  const logoutUrl = new URL(`${issuer}/protocol/openid-connect/logout`);
  const postLogoutRedirectUrl = resolvePostLogoutRedirectUrl(request);

  logoutUrl.searchParams.set("client_id", authEnv.keycloakClientId);
  logoutUrl.searchParams.set(
    "post_logout_redirect_uri",
    postLogoutRedirectUrl.toString(),
  );

  const response = NextResponse.redirect(logoutUrl);

  response.cookies.set(forceFreshKeycloakLoginCookieName, "1", {
    httpOnly: true,
    maxAge: 60 * 10,
    path: "/",
    sameSite: "lax",
    secure: postLogoutRedirectUrl.protocol === "https:",
  });

  return response;
}
