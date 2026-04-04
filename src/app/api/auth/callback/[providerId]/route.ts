import { NextResponse } from "next/server";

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
  const rewrittenUrl = new URL(
    `/api/auth/oauth2/callback/${providerId}${requestUrl.search}`,
    requestUrl.origin,
  );

  return NextResponse.redirect(rewrittenUrl);
}
