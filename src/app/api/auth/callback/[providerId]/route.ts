import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";
import { hasOAuthProxyStatePackage } from "@/lib/auth-oauth-proxy";

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";
const keycloakIdpHintCookieName = "a8s_keycloak_idp_hint";

type RouteContext = {
  params: Promise<{
    providerId: string;
  }>;
};

function withClearedKeycloakCookies(response: Response, secure: boolean) {
  const nextResponse = new NextResponse(response.body, {
    headers: response.headers,
    status: response.status,
    statusText: response.statusText,
  });

  nextResponse.cookies.set(forceFreshKeycloakLoginCookieName, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure,
  });
  nextResponse.cookies.set(keycloakIdpHintCookieName, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure,
  });

  return nextResponse;
}

export async function GET(
  request: Request,
  context: RouteContext,
) {
  const { providerId } = await context.params;

  if (providerId !== "keycloak") {
    return getAuth().handler(request);
  }

  const requestUrl = new URL(request.url);
  const authEnv = getAuthEnv();
  const isSecure = requestUrl.protocol === "https:";
  const hasOAuthProxyState = await hasOAuthProxyStatePackage(
    requestUrl.searchParams.get("state"),
    authEnv.betterAuthSecret,
  );

  if (hasOAuthProxyState) {
    const response = await getAuth().handler(request);

    return withClearedKeycloakCookies(response, isSecure);
  }

  const authError = requestUrl.searchParams.get("error")?.trim() || "";
  const authErrorDescription =
    requestUrl.searchParams.get("error_description")?.trim() || "";

  if (
    authError === "temporarily_unavailable"
    && authErrorDescription === "authentication_expired"
  ) {
    const retryUrl = new URL("/sign-in", authEnv.betterAuthUrl);

    retryUrl.searchParams.set("error", "oauth");
    retryUrl.searchParams.set("reason", "authentication_expired");
    retryUrl.searchParams.set("redirectTo", "/dashboard");

    return NextResponse.redirect(retryUrl);
  }

  const rewrittenUrl = new URL(
    `/api/auth/oauth2/callback/${providerId}${requestUrl.search}`,
    authEnv.betterAuthUrl,
  );

  return withClearedKeycloakCookies(
    NextResponse.redirect(rewrittenUrl),
    rewrittenUrl.protocol === "https:",
  );
}
