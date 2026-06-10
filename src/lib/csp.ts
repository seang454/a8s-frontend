function uniqueSources(sources: Array<string | null | undefined>) {
  return [...new Set(sources.filter(Boolean))].join(" ");
}

function readConfiguredBackendOrigin() {
  const values = [
    process.env.BACKEND_API_BASE_URL,
    process.env.BACKEND_API_URL,
    process.env.API_URL,
    process.env.NEXT_PUBLIC_BACKEND_API_BASE_URL,
    process.env.NEXT_PUBLIC_BACKEND_API_URL,
    process.env.NEXT_PUBLIC_API_URL,
  ];

  for (const value of values) {
    const trimmedValue = value?.trim();

    if (
      !trimmedValue
      || trimmedValue.includes("REPLACE_WITH_PROD_BACKEND_ORIGIN")
    ) {
      continue;
    }

    try {
      return new URL(trimmedValue).origin;
    } catch {
      continue;
    }
  }

  return null;
}

function resolveBackendWebSocketOrigin(backendOrigin: string | null) {
  if (!backendOrigin) {
    return null;
  }

  try {
    const url = new URL(backendOrigin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    return url.origin;
  } catch {
    return null;
  }
}

export function buildContentSecurityPolicy() {
  const isDevelopment = process.env.NODE_ENV !== "production";
  const backendOrigin = readConfiguredBackendOrigin();
  const backendWebSocketOrigin = resolveBackendWebSocketOrigin(backendOrigin);

  const scriptSrc = uniqueSources([
    "'self'",
    "'unsafe-inline'",
    isDevelopment ? "'unsafe-eval'" : null,
  ]);

  const scriptSrcElem = uniqueSources([
    "'self'",
    "'unsafe-inline'",
    "https://static.cloudflareinsights.com",
  ]);

  const connectSrc = uniqueSources([
    "'self'",
    backendOrigin,
    backendWebSocketOrigin,
    isDevelopment ? "ws:" : null,
    isDevelopment ? "wss:" : null,
  ]);

  const styleSrc = uniqueSources([
    "'self'",
    "'unsafe-inline'",
    "https://fonts.googleapis.com",
  ]);

  const fontSrc = uniqueSources([
    "'self'",
    "data:",
    "https://fonts.gstatic.com",
  ]);

  const imgSrc = uniqueSources([
    "'self'",
    "data:",
    "blob:",
    "https:",
  ]);

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "object-src 'none'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
    "script-src-attr 'none'",
    `script-src ${scriptSrc}`,
    `script-src-elem ${scriptSrcElem}`,
    `connect-src ${connectSrc}`,
    `style-src ${styleSrc}`,
    `font-src ${fontSrc}`,
    `img-src ${imgSrc}`,
    "upgrade-insecure-requests",
  ].join("; ");
}
