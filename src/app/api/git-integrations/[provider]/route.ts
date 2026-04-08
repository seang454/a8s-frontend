import { NextResponse } from "next/server";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";
import {
  buildGitConnectRequiredMessage,
  buildGitProviderNotConfiguredMessage,
  callBackendGitProviderConnect,
  callBackendGitRepositories,
  extractGitProviderErrorMessage,
  getGitProviderLabel,
  isGitProviderConnectionMissing,
  isSupportedGitProvider,
  normalizeGitProvider,
  type SupportedGitProvider,
} from "@/lib/git-provider-sync";

type RouteContext = {
  params: Promise<{
    provider: string;
  }>;
};

type RepositoryListStateResponse = {
  status: "ready" | "connect-required" | "auto-connect" | "error";
  repositories: unknown[];
  message?: string;
  redirectUrl?: string;
  totalCount?: number;
  hasMore?: boolean;
};

type BetterAuthAccessTokenResult = {
  accessToken: string | null;
  message: string;
  status: number;
};

function invalidProviderResponse() {
  return NextResponse.json(
    {
      message: "provider must be either github or gitlab",
    },
    { status: 400 },
  );
}

function listStateResponse(payload: RepositoryListStateResponse) {
  return NextResponse.json(payload);
}

function parseRepositoryLimit(request: Request) {
  const requestUrl = new URL(request.url);
  const rawLimit = requestUrl.searchParams.get("limit")?.trim();

  if (!rawLimit) {
    return null;
  }

  const parsedLimit = Number.parseInt(rawLimit, 10);
  if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
    return null;
  }

  return Math.min(parsedLimit, 100);
}

function parseRepositoryQuery(request: Request) {
  const requestUrl = new URL(request.url);
  const query = requestUrl.searchParams.get("query")?.trim() || "";

  return query.toLowerCase();
}

function filterRepositories(repositories: unknown[], query: string) {
  if (!query) {
    return repositories;
  }

  return repositories.filter((repository) => {
    if (!repository || typeof repository !== "object") {
      return false;
    }

    const candidate = repository as {
      name?: string | null;
      fullName?: string | null;
    };
    const haystacks = [candidate.fullName, candidate.name]
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.toLowerCase());

    return haystacks.some((value) => value.includes(query));
  });
}

function shapeReadyRepositoriesResponse(
  repositories: unknown[],
  limit: number | null,
  query: string,
): RepositoryListStateResponse {
  const filteredRepositories = filterRepositories(repositories, query);
  const limitedRepositories = limit === null
    ? filteredRepositories
    : filteredRepositories.slice(0, limit);

  return {
    status: "ready",
    repositories: limitedRepositories,
    totalCount: filteredRepositories.length,
    hasMore: limit !== null && filteredRepositories.length > limitedRepositories.length,
  };
}

function parseJwtPayload(token: string) {
  const parts = token.split(".");
  if (parts.length < 2) {
    return null;
  }

  try {
    const payload = Buffer.from(parts[1], "base64url").toString("utf8");
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function resolveBrokeredProviderFromKeycloakToken(token: string) {
  const payload = parseJwtPayload(token);
  if (!payload) {
    return null;
  }

  const authEnv = getAuthEnv();
  const rawProvider =
    typeof payload.identity_provider === "string"
      ? payload.identity_provider
      : typeof payload.idp === "string"
        ? payload.idp
        : null;

  if (!rawProvider) {
    return null;
  }

  const normalizedProvider = rawProvider.trim().toLowerCase();
  if (normalizedProvider === authEnv.githubIdentityProviderAlias.toLowerCase()) {
    return "github" satisfies SupportedGitProvider;
  }

  if (normalizedProvider === authEnv.gitlabIdentityProviderAlias.toLowerCase()) {
    return "gitlab" satisfies SupportedGitProvider;
  }

  return null;
}

function cleanRedirectUrl(value: string) {
  const url = new URL(value);

  for (const key of [
    "code",
    "state",
    "session_state",
    "iss",
    "error",
    "error_description",
  ]) {
    url.searchParams.delete(key);
  }

  return url.toString();
}

function resolveProviderLinkRedirectUrl(request: Request) {
  const requestUrl = new URL(request.url);
  const referer = request.headers.get("referer");

  if (referer) {
    try {
      const refererUrl = new URL(referer);

      if (refererUrl.origin === requestUrl.origin) {
        return cleanRedirectUrl(refererUrl.toString());
      }
    } catch {
      // Ignore malformed referers and fall back to the dashboard.
    }
  }

  return cleanRedirectUrl(new URL("/dashboard", requestUrl).toString());
}

function providerIsConfigured(provider: SupportedGitProvider) {
  const authEnv = getAuthEnv();

  if (provider === "gitlab") {
    return Boolean(authEnv.gitlabClientId && authEnv.gitlabClientSecret);
  }

  return Boolean(authEnv.githubClientId && authEnv.githubClientSecret);
}

async function createProviderLinkResponse(
  request: Request,
  provider: SupportedGitProvider,
) {
  const auth = getAuth();

  return auth.api.linkSocialAccount({
    body: {
      provider,
      callbackURL: resolveProviderLinkRedirectUrl(request),
      errorCallbackURL: resolveProviderLinkRedirectUrl(request),
      disableRedirect: true,
    },
    headers: request.headers,
    asResponse: true,
  });
}

async function resolveBetterAuthAccessToken(
  headers: Headers,
  providerId: string,
  fallbackMessage: string,
) {
  const result = await resolveFreshOAuthAccessToken(
    headers,
    providerId,
  );

  return {
    accessToken: result.accessToken,
    message: extractGitProviderErrorMessage(result.payload, fallbackMessage),
    status: result.status,
  } satisfies BetterAuthAccessTokenResult;
}

function resolveProviderAccessTokenErrorState(
  provider: SupportedGitProvider,
  tokenResult: BetterAuthAccessTokenResult,
): RepositoryListStateResponse {
  if (tokenResult.status === 400 || tokenResult.status === 404) {
    if (!providerIsConfigured(provider)) {
      return {
        status: "error",
        repositories: [],
        message: buildGitProviderNotConfiguredMessage(provider),
      };
    }

    return {
      status: "connect-required",
      repositories: [],
      message: buildGitConnectRequiredMessage(provider),
    };
  }

  return {
    status: "error",
    repositories: [],
    message: tokenResult.message,
  };
}

function shouldAttemptDirectProviderSync(
  status: number,
  message: string,
) {
  return (
    isGitProviderConnectionMissing(status, message)
    || /keycloak denied access to the stored .* token|broker\.read-token|no provider access token was available|token is invalid or does not have enough access/i.test(message)
  );
}

export async function GET(
  request: Request,
  context: RouteContext,
) {
  const { provider } = await context.params;

  if (!isSupportedGitProvider(provider)) {
    return invalidProviderResponse();
  }

  const normalizedProvider = normalizeGitProvider(provider);
  const limit = parseRepositoryLimit(request);
  const query = parseRepositoryQuery(request);
  const keycloakTokenResult = await resolveBetterAuthAccessToken(
    request.headers,
    "keycloak",
    "A Keycloak access token is not available for this session, so the backend Git integration endpoint cannot be called yet.",
  );

  if (!keycloakTokenResult.accessToken) {
    return listStateResponse({
      status: "error",
      repositories: [],
      message: keycloakTokenResult.message,
    });
  }

  const brokeredProvider = resolveBrokeredProviderFromKeycloakToken(
    keycloakTokenResult.accessToken,
  );

  try {
    const repositoriesResult = await callBackendGitRepositories(
      normalizedProvider,
      keycloakTokenResult.accessToken,
    );

    if (repositoriesResult.response.ok) {
      return listStateResponse(
        shapeReadyRepositoriesResponse(
          Array.isArray(repositoriesResult.payload)
            ? repositoriesResult.payload
            : [],
          limit,
          query,
        ),
      );
    }

    if (
      !shouldAttemptDirectProviderSync(
        repositoriesResult.response.status,
        repositoriesResult.message,
      )
    ) {
      return listStateResponse({
        status: "error",
        repositories: [],
        message: repositoriesResult.message,
      });
    }

    const providerTokenResult = await resolveBetterAuthAccessToken(
      request.headers,
      normalizedProvider,
      buildGitConnectRequiredMessage(normalizedProvider),
    );

    if (!providerTokenResult.accessToken) {
      if (
        brokeredProvider === normalizedProvider
        && providerIsConfigured(normalizedProvider)
      ) {
        const linkResponse = await createProviderLinkResponse(
          request,
          normalizedProvider,
        );
        const payload = await linkResponse.json().catch(() => null);
        const redirectUrl =
          payload
          && typeof payload === "object"
          && "url" in payload
          && typeof payload.url === "string"
            ? payload.url.trim()
            : "";

        if (linkResponse.ok && redirectUrl) {
          return listStateResponse({
            status: "auto-connect",
            repositories: [],
            message: `Connecting ${getGitProviderLabel(normalizedProvider)} automatically for this Keycloak social login.`,
            redirectUrl,
          });
        }
      }

      return listStateResponse(
        resolveProviderAccessTokenErrorState(
          normalizedProvider,
          providerTokenResult,
        ),
      );
    }

    const connectResult = await callBackendGitProviderConnect(
      normalizedProvider,
      keycloakTokenResult.accessToken,
      providerTokenResult.accessToken,
    );

    if (!connectResult.response.ok) {
      return listStateResponse({
        status: "error",
        repositories: [],
        message: connectResult.message,
      });
    }

    const retryRepositoriesResult = await callBackendGitRepositories(
      normalizedProvider,
      keycloakTokenResult.accessToken,
    );

    if (retryRepositoriesResult.response.ok) {
      return listStateResponse(
        shapeReadyRepositoriesResponse(
          Array.isArray(retryRepositoriesResult.payload)
            ? retryRepositoriesResult.payload
            : [],
          limit,
          query,
        ),
      );
    }

    if (
      shouldAttemptDirectProviderSync(
        retryRepositoriesResult.response.status,
        retryRepositoriesResult.message,
      )
    ) {
      return listStateResponse({
        status: "connect-required",
        repositories: [],
        message: buildGitConnectRequiredMessage(normalizedProvider),
      });
    }

    return listStateResponse({
      status: "error",
      repositories: [],
      message: retryRepositoriesResult.message,
    });
  } catch {
    return listStateResponse({
      status: "error",
      repositories: [],
      message: "Could not reach the backend Git integration endpoint right now.",
    });
  }
}

export async function POST(
  request: Request,
  context: RouteContext,
) {
  const { provider } = await context.params;

  if (!isSupportedGitProvider(provider)) {
    return invalidProviderResponse();
  }

  const normalizedProvider = normalizeGitProvider(provider);

  if (!providerIsConfigured(normalizedProvider)) {
    return NextResponse.json(
      {
        message: buildGitProviderNotConfiguredMessage(normalizedProvider),
      },
      { status: 409 },
    );
  }

  return createProviderLinkResponse(request, normalizedProvider);
}
