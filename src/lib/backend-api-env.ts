const backendApiEnvKeys = [
  "BACKEND_API_BASE_URL",
  "BACKEND_API_URL",
  "API_URL",
  "NEXT_PUBLIC_BACKEND_API_BASE_URL",
  "NEXT_PUBLIC_BACKEND_API_URL",
  "NEXT_PUBLIC_API_URL",
] as const;

function readEnvValue(name: (typeof backendApiEnvKeys)[number]) {
  return process.env[name];
}

function normalizeBackendApiBaseUrl(value: string | undefined) {
  const trimmedValue = value?.trim();

  if (
    !trimmedValue
    || trimmedValue.includes("REPLACE_WITH_PROD_BACKEND_ORIGIN")
  ) {
    return null;
  }

  return trimmedValue.replace(/\/+$/, "");
}

function readConfiguredBackendApiBaseUrl() {
  const values = backendApiEnvKeys.map((key) => readEnvValue(key));

  for (const value of values) {
    const normalizedValue = normalizeBackendApiBaseUrl(value);

    if (normalizedValue) {
      return normalizedValue;
    }
  }

  return null;
}

export function getBackendApiBaseUrl() {
  if (typeof window !== "undefined") {
    throw new Error(
      "The backend API base URL must only be resolved on the server.",
    );
  }

  const configuredBaseUrl = readConfiguredBackendApiBaseUrl();

  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "BACKEND_API_BASE_URL, BACKEND_API_URL, or API_URL must be configured in production.",
    );
  }

  return (
    process.env.FRONT_BFF_URL?.trim()
    || process.env.NEXT_PUBLIC_SITE_URL?.trim()
    || "http://localhost:9990"
  ).replace(/\/+$/, "");
}
