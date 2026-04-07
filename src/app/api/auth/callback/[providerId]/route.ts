import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";

type RouteContext = {
  params: Promise<{
    providerId: string;
  }>;
};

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
  const response = NextResponse.redirect(rewrittenUrl);

  response.cookies.set(forceFreshKeycloakLoginCookieName, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: rewrittenUrl.protocol === "https:",
  });

  return response;
}
