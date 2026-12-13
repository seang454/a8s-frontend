import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  buildContentSecurityPolicy,
} from "@/lib/csp";
import { buildAppUrl } from "@/lib/app-url";

const FRONT_BFF_SESSION_COOKIE = "A8S_BFF_SESSION";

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

function hasValidBffSecret(request: NextRequest) {
  const expectedSecret = process.env.UI_INTERNAL_SECRET?.trim();
  if (!expectedSecret) {
    return true;
  }
  const providedSecret = request.headers.get("x-bff-secret")?.trim();
  return Boolean(providedSecret && providedSecret === expectedSecret);
}

export function proxy(request: NextRequest) {
  if (!hasValidBffSecret(request)) {
    return NextResponse.json(
      { message: "Direct access is forbidden. Use the front-bff entry point." },
      { status: 403 },
    );
  }

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const csp = buildContentSecurityPolicy();

  if (isProtectedPath(request.nextUrl.pathname) && !request.cookies.has(FRONT_BFF_SESSION_COOKIE)) {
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
    "/api/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.[^/]+$).*)",
  ],
};
