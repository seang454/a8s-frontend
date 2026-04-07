type SupportedGitProvider = "github" | "gitlab";

type BackendCallResult = {
  response: Response;
  payload: unknown;
  message: string;
};

const SUPPORTED_GIT_PROVIDERS = ["github", "gitlab"] as const;

export function isSupportedGitProvider(
  value: string,
): value is SupportedGitProvider {
  return (
    SUPPORTED_GIT_PROVIDERS as readonly string[]
  ).includes(value.trim().toLowerCase());
}

export function normalizeGitProvider(value: string): SupportedGitProvider {
  const normalizedValue = value.trim().toLowerCase();

  if (!isSupportedGitProvider(normalizedValue)) {
    throw new Error("Unsupported Git provider.");
  }

  return normalizedValue;
}

export function getGitProviderLabel(provider: SupportedGitProvider) {
  return provider === "gitlab" ? "GitLab" : "GitHub";
}

export function buildGitConnectRequiredMessage(provider: SupportedGitProvider) {
  return `Connect ${getGitProviderLabel(provider)} to load repositories for this workspace.`;
}

export function getBackendApiBaseUrl() {
  const configuredBaseUrl = process.env.BACKEND_API_BASE_URL?.trim();
  const appBaseUrl = process.env.BETTER_AUTH_URL?.trim();
  const fallbackBaseUrl =
    appBaseUrl && appBaseUrl.startsWith("https://")
      ? appBaseUrl
      : "http://localhost:8080";

  return (configuredBaseUrl || fallbackBaseUrl).replace(/\/+$/, "");
}

export function buildBackendGitIntegrationUrl(
  provider: SupportedGitProvider,
  suffix = "",
) {
  return `${getBackendApiBaseUrl()}/api/v1/git-integrations/${provider}${suffix}`;
}

export function extractGitProviderErrorMessage(
  payload: unknown,
  fallback: string,
) {
  if (
    payload
    && typeof payload === "object"
    && "details" in payload
    && typeof payload.details === "string"
    && payload.details.trim().length > 0
  ) {
    return payload.details.trim();
  }

  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

export async function parseGitProviderPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

export function isGitProviderConnectionMissing(
  status: number,
  message: string,
) {
  if (status !== 404) {
    return false;
  }

  return /not connected|connect .*first/i.test(message);
}

export async function callBackendGitProviderConnect(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
  providerAccessToken: string,
): Promise<BackendCallResult> {
  const response = await fetch(buildBackendGitIntegrationUrl(provider, "/connect"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      accessToken: providerAccessToken,
    }),
    cache: "no-store",
  });
  const payload = await parseGitProviderPayload(response);

  return {
    response,
    payload,
    message: extractGitProviderErrorMessage(
      payload,
      `Failed to connect ${getGitProviderLabel(provider)}.`,
    ),
  };
}

export async function callBackendGitRepositories(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
): Promise<BackendCallResult> {
  const response = await fetch(buildBackendGitIntegrationUrl(provider, "/repos"), {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });
  const payload = await parseGitProviderPayload(response);

  return {
    response,
    payload,
    message: extractGitProviderErrorMessage(
      payload,
      `Failed to load ${getGitProviderLabel(provider)} repositories.`,
    ),
  };
}

export type { BackendCallResult, SupportedGitProvider };
