import { NextResponse } from "next/server";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";

export async function POST(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active session before refreshing Keycloak tokens.",
      },
      { status: 401 },
    );
  }

  const tokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  );

  if (!tokenResult.accessToken) {
    return NextResponse.json(
      {
        message: "Your Keycloak session expired. Sign in again to continue.",
      },
      { status: 401 },
    );
  }

  return NextResponse.json({
    ok: true,
    refreshedAt: new Date().toISOString(),
  });
}
