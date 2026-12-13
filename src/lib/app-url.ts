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

function getConfiguredAppBaseUrl() {
  const configuredValue =
    process.env.NEXT_PUBLIC_SITE_URL?.trim()
    || process.env.SITE_URL?.trim()
    || process.env.FRONT_BFF_URL?.trim()
    || process.env.BETTER_AUTH_URL?.trim();

  if (configuredValue) {
    try {
      return new URL(configuredValue);
    } catch {
      // Fall back to localhost when the configured URL is malformed.
    }
  }

  return new URL("http://localhost:3000");
}

function getAllowedHosts() {
  const configuredHost = getConfiguredAppBaseUrl().host;
  const envTrustedHosts = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
    .split(",")
    .map((origin) => {
      try {
        return new URL(origin.trim()).host;
      } catch {
        return origin.trim();
      }
    })
    .filter(Boolean);

  return new Set([
    configuredHost,
    "localhost:3000",
    "127.0.0.1:3000",
    "localhost:9990",
    "127.0.0.1:9990",
    "localhost:9999",
    "127.0.0.1:9999",
    ...envTrustedHosts,
  ]);
}

function isLocalDevelopmentHost(host: string) {
  return (
    host === "localhost:3000" ||
    host === "127.0.0.1:3000" ||
    host === "localhost:9990" ||
    host === "127.0.0.1:9990" ||
    host === "localhost:9999" ||
    host === "127.0.0.1:9999"
  );
}

export function resolveAppBaseUrl(request?: Request) {
  const fallbackUrl = getConfiguredAppBaseUrl();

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

  if (isLocalDevelopmentHost(host)) {
    try {
      const requestUrl = new URL(request.url);
      return new URL(`${requestUrl.protocol}//${host}`);
    } catch {
      return new URL(`http://${host}`);
    }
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
  return (
    candidateUrl.origin === resolveAppBaseUrl(request).origin
    || candidateUrl.origin === getConfiguredAppBaseUrl().origin
  );
}
