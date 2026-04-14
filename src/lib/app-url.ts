import { getAuthEnv } from "@/lib/auth-env";

function normalizeFirstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || "";
}

function normalizeProtocol(value: string | null, fallback: string) {
  const normalized = normalizeFirstHeaderValue(value).toLowerCase();

  if (normalized === "http" || normalized === "https") {
    return normalized;
  }

  return fallback;
}

function getAllowedHosts() {
  const authEnv = getAuthEnv();
  const configuredHost = new URL(authEnv.betterAuthUrl).host;

  return new Set([
    configuredHost,
    "localhost:3000",
    "127.0.0.1:3000",
  ]);
}

export function resolveAppBaseUrl(request?: Request) {
  const authEnv = getAuthEnv();
  const fallbackUrl = new URL(authEnv.betterAuthUrl);

  if (!request) {
    return fallbackUrl;
  }

  const forwardedHost = normalizeFirstHeaderValue(
    request.headers.get("x-forwarded-host"),
  );
  const host = forwardedHost || normalizeFirstHeaderValue(request.headers.get("host"));
  const allowedHosts = getAllowedHosts();

  if (!host || !allowedHosts.has(host)) {
    return fallbackUrl;
  }

  const protocol = normalizeProtocol(
    request.headers.get("x-forwarded-proto"),
    fallbackUrl.protocol.replace(":", ""),
  );

  return new URL(`${protocol}://${host}`);
}

export function buildAppUrl(pathname: string, request?: Request) {
  return new URL(pathname, resolveAppBaseUrl(request));
}

export function isSameAppOrigin(request: Request, candidateUrl: URL) {
  return candidateUrl.origin === resolveAppBaseUrl(request).origin;
}
