function uniqueSources(sources: Array<string | null | undefined>) {
  return [...new Set(sources.filter(Boolean))].join(" ");
}

function readConfiguredBackendOrigin() {
  const value =
    process.env.NEXT_PUBLIC_BACKEND_API_BASE_URL?.trim()
    || process.env.BACKEND_API_BASE_URL?.trim()
    || process.env.NEXT_PUBLIC_API_URL?.trim()
    || process.env.API_URL?.trim();

  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function buildContentSecurityPolicy() {
  const isDevelopment = process.env.NODE_ENV !== "production";
  const backendOrigin = readConfiguredBackendOrigin();

  const scriptSrc = uniqueSources([
    "'self'",
    "'unsafe-inline'",
    isDevelopment ? "'unsafe-eval'" : null,
  ]);

  const scriptSrcElem = uniqueSources([
    "'self'",
    "'unsafe-inline'",
  ]);

  const connectSrc = uniqueSources([
    "'self'",
    backendOrigin,
    isDevelopment ? "ws:" : null,
    isDevelopment ? "wss:" : null,
  ]);

  const styleSrc = uniqueSources([
    "'self'",
    "'unsafe-inline'",
  ]);

  const fontSrc = uniqueSources([
    "'self'",
    "data:",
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
