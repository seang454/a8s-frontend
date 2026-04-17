import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import {
  buildContentSecurityPolicy,
} from "@/lib/csp";
import { buildAppUrl } from "@/lib/app-url";

const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/project",
  "/deployments",
  "/profile",
  "/settings",
  "/account-recovery",
] as const;

function isProtectedPath(pathname: string) {
  return PROTECTED_PATH_PREFIXES.some((prefix) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function proxy(request: NextRequest) {
  const csp = buildContentSecurityPolicy();

  if (isProtectedPath(request.nextUrl.pathname) && !getSessionCookie(request)) {
    const signInUrl = buildAppUrl("/sign-in", request);
    signInUrl.searchParams.set(
      "redirectTo",
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );

    const response = NextResponse.redirect(signInUrl);
    response.headers.set("Content-Security-Policy", csp);

    return response;
  }

  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.[^/]+$).*)",
  ],
};
