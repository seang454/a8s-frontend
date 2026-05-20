import { NextResponse } from "next/server";
import { getAuth, getAuthDatabase } from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";
import { hasOAuthProxyStatePackage } from "@/lib/auth-oauth-proxy";

function findSessionToken(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";");
  for (const cookie of cookies) {
    const [rawName, ...rawValue] = cookie.split("=");
    const name = rawName?.trim();
    if (name && (name === "better-auth.session_token" || name.endsWith(".session_token"))) {
      return rawValue.join("=").trim() || null;
    }
  }
  return null;
}

const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";
const keycloakIdpHintCookieName = "a8s_keycloak_idp_hint";

type RouteContext = {
  params: Promise<{
    providerId: string;
  }>;
};

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildLoadingRedirectResponse(
  location: string,
  sourceHeaders?: Headers,
) {
  const headers = new Headers(sourceHeaders);
  const safeLocationAttribute = escapeHtmlAttribute(location);
  const safeLocationScript = JSON.stringify(location);

  headers.delete("location");
  headers.delete("content-length");
  headers.set("Content-Type", "text/html; charset=utf-8");

  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Connecting Repository...</title>
  <meta http-equiv="refresh" content="0;url=${safeLocationAttribute}">
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0b0f19;
      color: #f8fafc;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .panel {
      display: grid;
      justify-items: center;
      gap: 16px;
      padding: 36px 42px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 18px;
      background: rgba(15, 23, 42, 0.86);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.32);
      text-align: center;
    }
    .spinner {
      width: 42px;
      height: 42px;
      border: 3px solid rgba(255, 255, 255, 0.16);
      border-top-color: #ff6a18;
      border-radius: 999px;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    h1 {
      margin: 0;
      font-size: 18px;
      line-height: 1.2;
    }
    p {
      margin: 0;
      max-width: 300px;
      color: #94a3b8;
      font-size: 13px;
      line-height: 1.5;
    }
    a {
      color: #ff9a4d;
      font-size: 13px;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <main class="panel">
    <div class="spinner" aria-hidden="true"></div>
    <h1>Finishing repository connection</h1>
    <p>Hang tight while we complete the secure handshake and refresh your repositories.</p>
    <a href="${safeLocationAttribute}">Continue now</a>
  </main>
  <script>
    window.location.replace(${safeLocationScript});
  </script>
</body>
</html>`, {
    status: 200,
    headers,
  });
}

async function withLoadingRedirect(response: Response) {
  const location = response.headers.get("location");

  if (location && response.status >= 300 && response.status < 400) {
    return buildLoadingRedirectResponse(location, response.headers);
  }

  if (
    response.status === 200 &&
    response.headers.get("content-type")?.includes("text/html")
  ) {
    const clonedResponse = response.clone();
    const body = await clonedResponse.text().catch(() => "");
    const fallbackLocation = (
      body.match(/href=["']([^"']+)["']/i)?.[1] ||
      body.match(/url=([^"'>\s]+)/i)?.[1] ||
      ""
    ).replace(/&amp;/g, "&");

    if (fallbackLocation) {
      return buildLoadingRedirectResponse(fallbackLocation, response.headers);
    }
  }

  return response;
}

async function withDirectRedirect(response: Response) {
  const redirectResponse = (location: string) => {
    const headers = new Headers(response.headers);

    headers.set("location", location);
    headers.delete("content-type");
    headers.delete("content-length");

    return new Response(null, {
      status: 302,
      headers,
    });
  };

  const location = response.headers.get("location");

  if (location && response.status >= 300 && response.status < 400) {
    return redirectResponse(location);
  }

  if (response.status === 200) {
    const clonedResponse = response.clone();
    const body = await clonedResponse.text().catch(() => "");
    const fallbackLocation = (
      body.match(/href=["']([^"']+)["']/i)?.[1] ||
      body.match(/url=([^"'>\s]+)/i)?.[1] ||
      ""
    ).replace(/&amp;/g, "&");

    if (fallbackLocation) {
      return redirectResponse(fallbackLocation);
    }
  }

  return response;
}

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
    const cookieHeader = request.headers.get("cookie");
    const sessionToken = findSessionToken(cookieHeader);

    if (sessionToken) {
      try {
        const db = getAuthDatabase();
        const sessionRecord = db
          .prepare('SELECT "userId" FROM "session" WHERE "token" = ?')
          .get(sessionToken) as { userId: string } | undefined;

        if (sessionRecord?.userId) {
          db.prepare(
            'DELETE FROM "account" WHERE "providerId" = ? AND "userId" != ?'
          ).run(providerId, sessionRecord.userId);
        }
      } catch (e) {
        console.error("[CONFLICT RESOLVER ERROR in callback]:", e);
      }
    }
    return withDirectRedirect(await getAuth().handler(request));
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

    return withClearedKeycloakCookies(await withLoadingRedirect(response), isSecure);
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

    return buildLoadingRedirectResponse(retryUrl.toString());
  }

  const rewrittenUrl = new URL(
    `/api/auth/oauth2/callback/${providerId}${requestUrl.search}`,
    authEnv.betterAuthUrl,
  );

  return withClearedKeycloakCookies(
    buildLoadingRedirectResponse(rewrittenUrl.toString()),
    rewrittenUrl.protocol === "https:",
  );
}
