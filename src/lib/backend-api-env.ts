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
  const values = [
    process.env.BACKEND_API_BASE_URL,
    process.env.API_URL,
  ];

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

  return "http://localhost:8080";
}
