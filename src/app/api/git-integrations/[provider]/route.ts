import { NextResponse } from "next/server";
import {
  getAuth,
  resolveFreshOAuthAccessToken,
  resolveLinkedGitProvidersForSession,
} from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";
import {
  buildGitProviderNotConfiguredMessage,
  callBackendGitRepositoryState,
  extractGitProviderErrorMessage,
  getGitProviderLabel,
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

async function resolveAutoConnectState(
  request: Request,
  provider: SupportedGitProvider,
): Promise<RepositoryListStateResponse> {
  if (!providerIsConfigured(provider)) {
    return {
      status: "error",
      repositories: [],
      message: buildGitProviderNotConfiguredMessage(provider),
    };
  }

  const linkResponse = await createProviderLinkResponse(request, provider);
  const payload = await linkResponse.json().catch(() => null);

  if (!linkResponse.ok) {
    return {
      status: "error",
      repositories: [],
      message: extractGitProviderErrorMessage(
        payload,
        `Failed to connect ${getGitProviderLabel(provider)}.`,
      ),
    };
  }

  const redirectUrl =
    payload
    && typeof payload === "object"
    && "url" in payload
    && typeof payload.url === "string"
      ? payload.url.trim()
      : "";

  if (!redirectUrl) {
    return {
      status: "error",
      repositories: [],
      message: `A ${getGitProviderLabel(provider)} redirect URL was not returned.`,
    };
  }

  return {
    status: "auto-connect",
    repositories: [],
    message: `Connecting ${getGitProviderLabel(provider)}...`,
    redirectUrl,
  };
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
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
  );

  if (!keycloakTokenResult.accessToken) {
    return listStateResponse({
      status: "error",
      repositories: [],
      message: extractGitProviderErrorMessage(
        keycloakTokenResult.payload,
        "A Keycloak access token is not available for this session, so the backend Git integration endpoint cannot be called yet.",
      ),
    });
  }

  try {
    const repositoriesResult = await callBackendGitRepositoryState(
      normalizedProvider,
      keycloakTokenResult.accessToken,
    );

    if (
      repositoriesResult.response.ok
      && repositoriesResult.payload
      && typeof repositoriesResult.payload === "object"
      && "status" in repositoriesResult.payload
      && "repositories" in repositoriesResult.payload
      && Array.isArray(repositoriesResult.payload.repositories)
    ) {
      const repositoryState = repositoriesResult.payload as RepositoryListStateResponse;

      if (repositoryState.status === "ready") {
        return listStateResponse(
          shapeReadyRepositoriesResponse(
            repositoryState.repositories,
            limit,
            query,
          ),
        );
      }

      if (repositoryState.status === "auto-connect") {
        return listStateResponse(
          await resolveAutoConnectState(request, normalizedProvider),
        );
      }

      if (repositoryState.status === "connect-required") {
        const linkedProviders = await resolveLinkedGitProvidersForSession(
          request.headers,
        );

        if (linkedProviders.includes(normalizedProvider)) {
          return listStateResponse(
            await resolveAutoConnectState(request, normalizedProvider),
          );
        }
      }

      return listStateResponse(
        repositoryState,
      );
    }

    return listStateResponse({
      status: "error",
      repositories: [],
      message: repositoriesResult.message,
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
