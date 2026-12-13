import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

type SupportedGitProvider = "github" | "gitlab";

type BackendCallResult = {
  response: Response;
  payload: unknown;
  message: string;
};

type BrokeredGitProviderAccountPayload = {
  provider?: string | null;
  accountId?: string | null;
  username?: string | null;
  accessToken?: string | null;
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

export function buildGitProviderNotConfiguredMessage(
  provider: SupportedGitProvider,
) {
  const providerLabel = getGitProviderLabel(provider);

  return `${providerLabel} linking is not configured for this app yet. Add ${provider === "gitlab" ? "`GITLAB_CLIENT_ID` and `GITLAB_CLIENT_SECRET`" : "`GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`"} to enable it, then this same account can connect both GitHub and GitLab.`;
}

export function isGitProviderNotConfiguredMessage(message: string | null | undefined) {
  if (!message) {
    return false;
  }

  return /linking is not configured for this app yet/i.test(message);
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
  accessLevel: "public" | "private" = "public",
  grantedScopes?: string | null,
  extra?: { installationId?: string | null; code?: string | null; redirectUri?: string | null },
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
      accessLevel,
      grantedScopes: grantedScopes || undefined,
      installationId: extra?.installationId || undefined,
      code: extra?.code || undefined,
      redirectUri: extra?.redirectUri || undefined,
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

export async function callBackendGitRepositoryState(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
  limit?: number | null,
  query?: string,
  installationId?: string | null,
): Promise<BackendCallResult> {
  const queryParams = new URLSearchParams();
  if (typeof limit === "number" && Number.isFinite(limit) && limit > 0) {
    queryParams.set("limit", String(limit));
  }
  if (typeof query === "string" && query.trim().length > 0) {
    queryParams.set("query", query.trim());
  }

  const suffix = queryParams.size > 0 ? `/state?${queryParams.toString()}` : "/state";
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${keycloakAccessToken}`,
  };

  if (installationId) {
    headers["X-GitHub-Installation-Id"] = installationId;
  }

  const response = await fetch(buildBackendGitIntegrationUrl(provider, suffix), {
    method: "GET",
    headers,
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

export async function callBackendGitProviderDisconnect(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
): Promise<BackendCallResult> {
  const response = await fetch(buildBackendGitIntegrationUrl(provider), {
    method: "DELETE",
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
      `Failed to disconnect ${getGitProviderLabel(provider)}.`,
    ),
  };
}

export async function callBackendGitProviderKeycloakSync(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
): Promise<BackendCallResult> {
  const response = await fetch(buildBackendGitIntegrationUrl(provider, "/sync-keycloak-token"), {
    method: "POST",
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
      `Failed to sync ${getGitProviderLabel(provider)} access.`,
    ),
  };
}

export async function callBackendBrokeredGitProviderAccount(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
): Promise<BackendCallResult> {
  const response = await fetch(buildBackendGitIntegrationUrl(provider, "/brokered-account"), {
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
      `Failed to resolve the brokered ${getGitProviderLabel(provider)} account.`,
    ),
  };
}

export function extractLinkedGitProviders(payload: unknown): SupportedGitProvider[] {
  if (
    !payload
    || typeof payload !== "object"
    || !("providers" in payload)
    || !Array.isArray(payload.providers)
  ) {
    return [];
  }

  return payload.providers
    .filter((provider): provider is string => typeof provider === "string")
    .map((provider) => provider.trim().toLowerCase())
    .filter(isSupportedGitProvider);
}

export async function callBackendLinkedGitProviders(
  keycloakAccessToken: string,
): Promise<BackendCallResult> {
  const response = await fetch(`${getBackendApiBaseUrl()}/api/v1/git-integrations/linked-providers`, {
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
      "Failed to load linked Git providers from Keycloak.",
    ),
  };
}

export type {
  BackendCallResult,
  BrokeredGitProviderAccountPayload,
  SupportedGitProvider,
};
