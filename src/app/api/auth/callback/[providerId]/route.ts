import { NextResponse } from "next/server";
import { getAuthEnv } from "@/lib/auth-env";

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
  const requestUrl = new URL(request.url);
  const authEnv = getAuthEnv();
  const rewrittenUrl = new URL(
    `/api/auth/oauth2/callback/${providerId}${requestUrl.search}`,
    authEnv.betterAuthUrl,
  );

  return NextResponse.redirect(rewrittenUrl);
}
