import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { buildAppUrl } from "@/lib/app-url";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

const keycloakIdpHintCookieName = "a8s_keycloak_idp_hint";

type KeycloakProviderHint = "github" | "gitlab";

function resolveRedirectTo(value: string | null | undefined) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/dashboard";
}

function resolveProviderHint(
  value: string | null | undefined,
): KeycloakProviderHint | null {
  return value === "github" || value === "gitlab"
    ? value
    : null;
}

function buildPostLoginSyncCallbackUrl(
  request: Request,
  redirectTo: string,
  providerHint: KeycloakProviderHint | null,
) {
  const url = buildAppUrl("/api/auth/post-login-sync", request);
  url.searchParams.set("redirectTo", redirectTo);

  if (providerHint) {
    url.searchParams.set("providerHint", providerHint);
  }

  return url.toString();
}

function buildErrorCallbackUrl(
  request: Request,
  redirectTo: string,
  providerHint: KeycloakProviderHint | null,
  reason = "oauth_start_failed",
) {
  const url = buildAppUrl("/sign-in", request);
  url.searchParams.set("error", "oauth");
  url.searchParams.set("reason", reason);
  url.searchParams.set("redirectTo", redirectTo);

  if (providerHint) {
    url.searchParams.set("providerHint", providerHint);
  }

  return url.toString();
}

function buildHintCookieHeader(
  cookieHeader: string | null | undefined,
  providerHint: KeycloakProviderHint | null,
) {
  const cookies = new Map<string, string>();

  for (const entry of (cookieHeader || "").split(";")) {
    const [rawName, ...rawValue] = entry.split("=");
    const name = rawName?.trim();

    if (!name) {
      continue;
    }

    cookies.set(name, rawValue.join("=").trim());
  }

  if (providerHint) {
    cookies.set(keycloakIdpHintCookieName, providerHint);
  } else {
    cookies.delete(keycloakIdpHintCookieName);
  }

  return [...cookies.entries()]
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function appendSetCookieHeaders(source: Headers, target: Headers) {
  const sourceWithGetSetCookie = source as Headers & {
    getSetCookie?: () => string[];
  };

  if (typeof sourceWithGetSetCookie.getSetCookie === "function") {
    for (const cookieValue of sourceWithGetSetCookie.getSetCookie()) {
      target.append("set-cookie", cookieValue);
    }
    return;
  }

  const cookieValue = source.get("set-cookie");
  if (cookieValue) {
    target.append("set-cookie", cookieValue);
  }
}

export async function GET(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const requestUrl = new URL(request.url);
  const redirectTo = resolveRedirectTo(requestUrl.searchParams.get("redirectTo"));
  const providerHint = resolveProviderHint(requestUrl.searchParams.get("providerHint"));
  const forwardedHeaders = new Headers(request.headers);
  const hintedCookieHeader = buildHintCookieHeader(
    request.headers.get("cookie"),
    providerHint,
  );

  if (hintedCookieHeader) {
    forwardedHeaders.set("cookie", hintedCookieHeader);
  } else {
    forwardedHeaders.delete("cookie");
  }

  const auth = getAuth();

  try {
    const signInResponse = await auth.api.signInWithOAuth2({
      body: {
        providerId: "keycloak",
        callbackURL: buildPostLoginSyncCallbackUrl(
          request,
          redirectTo,
          providerHint,
        ),
        errorCallbackURL: buildErrorCallbackUrl(
          request,
          redirectTo,
          providerHint,
        ),
        disableRedirect: true,
      },
      headers: forwardedHeaders,
      asResponse: true,
    });
    const payload = await signInResponse.json().catch(() => null) as
      | { url?: string | null }
      | null;

    if (
      !signInResponse.ok
      || !payload
      || typeof payload.url !== "string"
      || payload.url.trim().length === 0
    ) {
      return NextResponse.redirect(
        buildErrorCallbackUrl(request, redirectTo, providerHint),
      );
    }

    const response = NextResponse.redirect(payload.url.trim());
    const isSecure = buildAppUrl("/", request).protocol === "https:";

    appendSetCookieHeaders(signInResponse.headers, response.headers);

    if (providerHint) {
      response.cookies.set(keycloakIdpHintCookieName, providerHint, {
        httpOnly: true,
        maxAge: 60 * 10,
        path: "/",
        sameSite: "lax",
        secure: isSecure,
      });
    } else {
      response.cookies.set(keycloakIdpHintCookieName, "", {
        httpOnly: true,
        maxAge: 0,
        path: "/",
        sameSite: "lax",
        secure: isSecure,
      });
    }

    return response;
  } catch (error) {
    console.error("Keycloak sign-in proxy failed", error);

    return NextResponse.redirect(
      buildErrorCallbackUrl(request, redirectTo, providerHint),
    );
  }
}
