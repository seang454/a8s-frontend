import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";

type RouteContext = {
  params: Promise<{
    providerId: string;
  }>;
};

function buildRetryUrl(
  request: Request,
  reason: "keycloak_unreachable" | "oauth_callback_failed",
) {
  const requestUrl = new URL(request.url);
  const authEnv = getAuthEnv();
  const retryUrl = new URL("/sign-in", authEnv.betterAuthUrl);
  const redirectTo = requestUrl.searchParams.get("redirectTo")?.trim() || "/dashboard";

  retryUrl.searchParams.set("error", "oauth");
  retryUrl.searchParams.set("reason", reason);
  retryUrl.searchParams.set("redirectTo", redirectTo);

  return retryUrl;
}

function extractErrorCode(error: unknown) {
  if (
    error
    && typeof error === "object"
    && "cause" in error
    && error.cause
    && typeof error.cause === "object"
    && "code" in error.cause
    && typeof error.cause.code === "string"
  ) {
    return error.cause.code.trim();
  }

  return null;
}

export async function GET(
  request: Request,
  context: RouteContext,
) {
  const { providerId } = await context.params;

  if (providerId !== "keycloak") {
    return getAuth().handler(request);
  }

  try {
    return await getAuth().handler(request);
  } catch (error) {
    console.error("Keycloak OAuth callback failed", error);

    const reason = extractErrorCode(error) === "UND_ERR_CONNECT_TIMEOUT"
      ? "keycloak_unreachable"
      : "oauth_callback_failed";

    return NextResponse.redirect(buildRetryUrl(request, reason));
  }
}
