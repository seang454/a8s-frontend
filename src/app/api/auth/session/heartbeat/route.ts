import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";

const sessionExpiredMessage =
  "Your session expired. Sign in again to continue.";

export async function GET(request: Request) {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          message: sessionExpiredMessage,
        },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
      request.headers,
      session.user.id,
    );

    if (!keycloakAccessToken) {
      return NextResponse.json(
        {
          message: sessionExpiredMessage,
        },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    return NextResponse.json(
      {
        active: true,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        message: "Failed to verify the current session.",
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
