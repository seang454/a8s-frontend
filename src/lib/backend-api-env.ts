function readConfiguredBackendApiBaseUrl() {
  const value =
    process.env.NEXT_PUBLIC_BACKEND_API_BASE_URL?.trim()
    || process.env.BACKEND_API_BASE_URL?.trim()
    || process.env.NEXT_PUBLIC_API_URL?.trim()
    || process.env.API_URL?.trim();

  return value ? value.replace(/\/+$/, "") : null;
}

export function getBackendApiBaseUrl() {
  const configuredBaseUrl = readConfiguredBackendApiBaseUrl();

  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  return "http://localhost:8080";
}
