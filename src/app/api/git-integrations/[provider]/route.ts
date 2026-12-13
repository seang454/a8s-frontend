import { NextResponse } from "next/server";
import {
  connectBetterAuthGitProviderToBackend,
  findFreshestProviderAccountId,
  getAuth,
  resolveBrokeredProviderFromSession,
  resolveFreshOAuthAccessToken,
  resolveLinkedGitProvidersForSession,
  upsertBrokeredGitProviderAccountFromKeycloak,
} from "@/lib/auth";
import { buildAppUrl, isSameAppOrigin } from "@/lib/app-url";
import {
  buildGitConnectRequiredMessage,
  callBackendGitProviderConnect,
  callBackendGitProviderDisconnect,
  callBackendGitProviderKeycloakSync,
  callBackendGitRepositoryState,
  extractGitProviderErrorMessage,
  getGitProviderLabel,
  isSupportedGitProvider,
  normalizeGitProvider,
  type SupportedGitProvider,
} from "@/lib/git-provider-sync";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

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
  accessLevel?: "public" | "private";
  privateAccessAvailable?: boolean;
};

type DirectGitHubRepository = {
  id?: number | null;
  name?: string | null;
  full_name?: string | null;
  html_url?: string | null;
  clone_url?: string | null;
  default_branch?: string | null;
  private?: boolean | null;
  updated_at?: string | null;
  pushed_at?: string | null;
  created_at?: string | null;
};

type DirectGitLabProject = {
  id?: number | null;
  name?: string | null;
  path_with_namespace?: string | null;
  web_url?: string | null;
  http_url_to_repo?: string | null;
  default_branch?: string | null;
  visibility?: string | null;
  last_activity_at?: string | null;
  created_at?: string | null;
};

const directProviderRepositoryPageSize = 100;
const maxDirectProviderRepositoryPages = 100;

function appendSetCookieHeaders(source: Headers, target: Headers) {
  const sourceWithGetSetCookie = source as Headers & {
    getSetCookie?: () => string[];
  };

  if (typeof sourceWithGetSetCookie.getSetCookie === "function") {
    for (const cookieValue of sourceWithGetSetCookie.getSetCookie()) {
      target.append("set-cookie", cookieValue);
    }
    return;
  }

  const cookieValue = source.get("set-cookie");
  if (cookieValue) {
    target.append("set-cookie", cookieValue);
  }
}

function invalidProviderResponse() {
  return NextResponse.json(
    {
      message: "provider must be either github or gitlab",
    },
    { status: 400 },
  );
}

function listStateResponse(payload: RepositoryListStateResponse, messageOverride?: string) {
  if (messageOverride) {
    return NextResponse.json({ ...payload, message: messageOverride });
  }
  return NextResponse.json(payload);
}

async function parseProviderJsonPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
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

  return parsedLimit;
}

function parseRepositoryQuery(request: Request) {
  const requestUrl = new URL(request.url);
  const query = requestUrl.searchParams.get("query")?.trim() || "";

  return query.toLowerCase();
}

function parseRequestedAccessLevel(request: Request) {
  const requestUrl = new URL(request.url);
  return requestUrl.searchParams.get("access") === "private"
    ? "private"
    : "public";
}

function parseMetadataOnly(request: Request) {
  const requestUrl = new URL(request.url);
  return requestUrl.searchParams.get("metadataOnly") === "1";
}

function hasPrivateAccessScope(provider: SupportedGitProvider, scope: string | null | undefined) {
  const scopes = scope?.toLowerCase().split(/[\s,]+/).filter(Boolean) ?? [];

  if (provider === "github") {
    return scopes.includes("repo");
  }

  return scopes.includes("api")
    || scopes.includes("read_api")
    || scopes.includes("read_repository");
}

async function resolveStoredProviderAccessLevel(
  request: Request,
  provider: SupportedGitProvider,
) {
  const auth = getAuth();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) {
    return "public" as const;
  }

  const authContext = await auth.$context;
  const accounts = await authContext.internalAdapter.findAccounts(session.user.id);
  const providerAccounts = accounts
    .filter((account) => account.providerId === provider)
    .sort((left, right) => {
      const leftTime = new Date(left.updatedAt ?? 0).getTime();
      const rightTime = new Date(right.updatedAt ?? 0).getTime();
      return rightTime - leftTime;
    });

  return providerAccounts.some((account) => hasPrivateAccessScope(provider, account.scope))
    ? "private" as const
    : "public" as const;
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
  upstreamTotalCount?: number,
  upstreamHasMore?: boolean,
  accessLevel: "public" | "private" = "public",
): RepositoryListStateResponse {
  const accessFilteredRepositories = accessLevel === "private"
    ? repositories
    : repositories.filter((repository) => {
      if (!repository || typeof repository !== "object") {
        return true;
      }

      return !(repository as { privateRepo?: boolean | null }).privateRepo;
    });
  const filteredRepositories = filterRepositories(accessFilteredRepositories, query);
  const limitedRepositories = limit === null
    ? filteredRepositories
    : filteredRepositories.slice(0, limit);
  const totalCount = query
    ? filteredRepositories.length
    : typeof upstreamTotalCount === "number" && Number.isFinite(upstreamTotalCount)
      ? upstreamTotalCount
      : filteredRepositories.length;
  const hasMore = query
    ? limit !== null && filteredRepositories.length > limitedRepositories.length
    : typeof upstreamHasMore === "boolean"
      ? upstreamHasMore || totalCount > limitedRepositories.length
      : limit !== null && totalCount > limitedRepositories.length;

  return {
    status: "ready",
    repositories: limitedRepositories,
    totalCount,
    hasMore,
    accessLevel,
    privateAccessAvailable: accessLevel === "private",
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

function resolveProviderLinkReturnPath(request: Request, explicitRedirectTo?: string | null) {
  if (explicitRedirectTo?.startsWith("/")) {
    try {
      const redirectUrl = buildAppUrl(explicitRedirectTo, request);
      if (isSameAppOrigin(request, redirectUrl)) {
        const cleanedRedirectUrl = new URL(cleanRedirectUrl(redirectUrl.toString()));
        return `${cleanedRedirectUrl.pathname}${cleanedRedirectUrl.search}`;
      }
    } catch {
      // Ignore malformed explicit redirects and fall back to the referer.
    }
  }

  const referer = request.headers.get("referer");

  if (referer) {
    try {
      const refererUrl = new URL(referer);

      if (isSameAppOrigin(request, refererUrl)) {
        const cleanedRefererUrl = new URL(cleanRedirectUrl(refererUrl.toString()));
        return `${cleanedRefererUrl.pathname}${cleanedRefererUrl.search}`;
      }
    } catch {
      // Ignore malformed referers and fall back to the dashboard.
    }
  }

  return "/dashboard";
}

function buildProviderLinkSyncUrl(
  request: Request,
  provider: SupportedGitProvider,
  accessLevel: "public" | "private",
  usePopup: boolean,
  redirectTo?: string | null,
) {
  const url = buildAppUrl("/api/auth/provider-link-sync", request);
  url.searchParams.set("provider", provider);
  url.searchParams.set("access", accessLevel);
  url.searchParams.set("redirectTo", resolveProviderLinkReturnPath(request, redirectTo));
  if (usePopup) {
    url.searchParams.set("popup", "1");
  }
  return url.toString();
}

function createDirectGithubHeaders(token: string) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function createDirectGitlabHeaders(token: string) {
  return {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function listGithubRepositoriesDirect(token: string) {
  const repositories: RepositoryListStateResponse["repositories"] = [];

  for (let page = 1; page <= maxDirectProviderRepositoryPages; page += 1) {
    const response = await fetch(
      `https://api.github.com/user/repos?per_page=${directProviderRepositoryPageSize}&page=${page}&sort=updated&direction=desc&affiliation=owner,collaborator,organization_member`,
      {
        method: "GET",
        headers: createDirectGithubHeaders(token),
        cache: "no-store",
      },
    );
    const payload = await parseProviderJsonPayload(response);

    if (!response.ok) {
      throw new Error(
        extractGitProviderErrorMessage(
          payload,
          "Failed to load GitHub repositories.",
        ),
      );
    }

    const currentPage = Array.isArray(payload)
      ? payload as DirectGitHubRepository[]
      : [];

    if (currentPage.length === 0) {
      break;
    }

    repositories.push(
      ...currentPage.map((repository) => ({
        provider: "github",
        id: repository.id == null ? null : String(repository.id),
        name: repository.name?.trim() || "Untitled repository",
        fullName: repository.full_name?.trim() || repository.name?.trim() || null,
        htmlUrl: repository.html_url?.trim() || null,
        cloneUrl: repository.clone_url?.trim() || null,
        defaultBranch: repository.default_branch?.trim() || null,
        privateRepo: Boolean(repository.private),
        updatedAt: repository.pushed_at?.trim() || repository.updated_at?.trim() || null,
        createdAt: repository.created_at?.trim() || null,
      })),
    );

    if (currentPage.length < directProviderRepositoryPageSize) {
      break;
    }
  }

  return repositories;
}

async function listGitlabRepositoriesDirect(token: string) {
  const gitlabBaseUrl = process.env.GITLAB_OAUTH_BASE_URL || "https://gitlab.com";
  const apiBaseUrl = `${gitlabBaseUrl.replace(/\/+$/, "")}/api/v4`;
  const projects: RepositoryListStateResponse["repositories"] = [];

  for (let page = 1; page <= maxDirectProviderRepositoryPages; page += 1) {
    const response = await fetch(
      `${apiBaseUrl}/projects?membership=true&simple=true&per_page=${directProviderRepositoryPageSize}&page=${page}&order_by=last_activity_at&sort=desc`,
      {
        method: "GET",
        headers: createDirectGitlabHeaders(token),
        cache: "no-store",
      },
    );
    const payload = await parseProviderJsonPayload(response);

    if (!response.ok) {
      throw new Error(
        extractGitProviderErrorMessage(
          payload,
          "Failed to load GitLab repositories.",
        ),
      );
    }

    const currentPage = Array.isArray(payload)
      ? payload as DirectGitLabProject[]
      : [];

    if (currentPage.length === 0) {
      break;
    }

    projects.push(
      ...currentPage.map((project) => ({
        provider: "gitlab",
        id: project.id == null ? null : String(project.id),
        name: project.name?.trim() || "Untitled project",
        fullName: project.path_with_namespace?.trim() || project.name?.trim() || null,
        htmlUrl: project.web_url?.trim() || null,
        cloneUrl: project.http_url_to_repo?.trim() || null,
        defaultBranch: project.default_branch?.trim() || null,
        privateRepo: !project.visibility || project.visibility.toLowerCase() !== "public",
        updatedAt: project.last_activity_at?.trim() || null,
        createdAt: project.created_at?.trim() || null,
      })),
    );

    if (currentPage.length < directProviderRepositoryPageSize) {
      break;
    }
  }

  return projects;
}

async function listRepositoriesDirectly(
  provider: SupportedGitProvider,
  providerAccessToken: string,
) {
  return provider === "gitlab"
    ? listGitlabRepositoriesDirect(providerAccessToken)
    : listGithubRepositoriesDirect(providerAccessToken);
}

async function createProviderLinkResponse(
  request: Request,
  provider: SupportedGitProvider,
  accessLevel: "public" | "private" = "public",
  options: {
    popup?: boolean;
    redirectTo?: string | null;
    installationId?: string | null;
    code?: string | null;
    redirectUri?: string | null;
  } = {},
) {
  const auth = getAuth();
  const scopes = accessLevel === "private"
    ? provider === "github"
      ? ["public_repo", "read:user", "user:email"]
      : ["read_api", "read_repository"]
    : provider === "github"
      ? ["read:user", "user:email"]
      : [];

  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "An authenticated session is required to connect this provider." },
      { status: 401 },
    );
  }

  if (provider === "github" && accessLevel === "private" && !options.installationId) {
    const configuredSlug =
      process.env.GITHUB_APP_SLUG?.trim()
      || process.env.NEXT_PUBLIC_GITHUB_APP_SLUG?.trim();
    if (configuredSlug) {
      return NextResponse.json({
        url: `https://github.com/apps/${configuredSlug}/installations/new`,
      });
    }
  }

  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  ).catch(() => ({ accessToken: null }));

  if (!keycloakTokenResult.accessToken) {
    return NextResponse.json(
      { message: "Your session has expired. Please sign in again to connect this provider." },
      { status: 401 },
    );
  }

  const connectResult = await callBackendGitProviderConnect(
    provider,
    keycloakTokenResult.accessToken,
    "",
    accessLevel,
    scopes.join(" "),
    {
      installationId: options.installationId,
      code: options.code,
      redirectUri: options.redirectUri,
    },
  );

  if (!connectResult.response.ok) {
    return NextResponse.json(
      { message: connectResult.message },
      { status: connectResult.response.status },
    );
  }

  const backendUrl =
    connectResult.payload
    && typeof connectResult.payload === "object"
    && "url" in connectResult.payload
    && typeof connectResult.payload.url === "string"
      ? connectResult.payload.url
      : null;

  return NextResponse.json({
    status: "connected",
    provider,
    url: backendUrl || resolveProviderLinkReturnPath(request, options.redirectTo),
  });
}

async function resolveAutoConnectState(
  request: Request,
  provider: SupportedGitProvider,
  accessLevel: "public" | "private" = "public",
): Promise<RepositoryListStateResponse> {
  const linkResponse = await createProviderLinkResponse(request, provider, accessLevel, {
    popup: provider === "gitlab",
  });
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

async function trySyncLinkedProviderIntoBackend(
  request: Request,
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
  limit: number | null,
  query: string,
  accessLevel: "public" | "private",
) {
  const syncResult = await connectBetterAuthGitProviderToBackend(
    request.headers,
    provider,
  ).catch(() => null);

  if (!syncResult || syncResult.status !== "ready") {
    return null;
  }

  const repositoriesResult = await callBackendGitRepositoryState(
    provider,
    keycloakAccessToken,
    limit,
    query,
  );

  if (
    repositoriesResult.response.ok
    && repositoriesResult.payload
    && typeof repositoriesResult.payload === "object"
    && "status" in repositoriesResult.payload
    && repositoriesResult.payload.status === "ready"
    && "repositories" in repositoriesResult.payload
    && Array.isArray(repositoriesResult.payload.repositories)
  ) {
    const repositoryState = repositoriesResult.payload as RepositoryListStateResponse;

    return shapeReadyRepositoriesResponse(
      repositoryState.repositories,
      limit,
      query,
      repositoryState.totalCount,
      repositoryState.hasMore,
      accessLevel,
    );
  }

  return null;
}

async function trySyncBrokeredProviderIntoBackendViaKeycloak(
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
  limit: number | null,
  query: string,
  accessLevel: "public" | "private",
) {
  const syncResult = await callBackendGitProviderKeycloakSync(
    provider,
    keycloakAccessToken,
  ).catch(() => null);

  if (!syncResult?.response.ok) {
    return null;
  }

  const repositoriesResult = await callBackendGitRepositoryState(
    provider,
    keycloakAccessToken,
    limit,
    query,
  );

  if (
    repositoriesResult.response.ok
    && repositoriesResult.payload
    && typeof repositoriesResult.payload === "object"
    && "status" in repositoriesResult.payload
    && repositoriesResult.payload.status === "ready"
    && "repositories" in repositoriesResult.payload
    && Array.isArray(repositoriesResult.payload.repositories)
  ) {
    const repositoryState = repositoriesResult.payload as RepositoryListStateResponse;

    return shapeReadyRepositoriesResponse(
      repositoryState.repositories,
      limit,
      query,
      repositoryState.totalCount,
      repositoryState.hasMore,
      accessLevel,
    );
  }

  return null;
}

async function tryRepairBrokeredProviderIntoBackend(
  request: Request,
  provider: SupportedGitProvider,
  keycloakAccessToken: string,
  limit: number | null,
  query: string,
  accessLevel: "public" | "private",
) {
  const brokeredAccountUpsertResult = await upsertBrokeredGitProviderAccountFromKeycloak(
    request.headers,
    provider,
  ).catch(() => null);

  if (!brokeredAccountUpsertResult || brokeredAccountUpsertResult.status !== "ready") {
    return null;
  }

  return trySyncLinkedProviderIntoBackend(
    request,
    provider,
    keycloakAccessToken,
    limit,
    query,
    accessLevel,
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
  const metadataOnly = parseMetadataOnly(request);
  const installationId = new URL(request.url).searchParams.get("installation_id")?.trim() || null;
  const requestedAccessLevel = parseRequestedAccessLevel(request);
  const storedAccessLevel = await resolveStoredProviderAccessLevel(request, normalizedProvider);
  const accessLevel = requestedAccessLevel === "private" || storedAccessLevel === "private" || normalizedProvider === "github"
    ? "private"
    : "public";
  const linkedProviders = await resolveLinkedGitProvidersForSession(request.headers)
    .catch((): SupportedGitProvider[] => []);

  if (metadataOnly) {
    const linked = linkedProviders.includes(normalizedProvider);

    return listStateResponse({
      status: linked ? "ready" : "connect-required",
      repositories: [],
      message: linked ? undefined : buildGitConnectRequiredMessage(normalizedProvider),
      totalCount: 0,
      hasMore: false,
      accessLevel,
      privateAccessAvailable: accessLevel === "private",
    });
  }

  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
  );
  const providerTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    normalizedProvider,
  );


  if (providerTokenResult.accessToken) {
    try {
      const repositories = await listRepositoriesDirectly(
        normalizedProvider,
        providerTokenResult.accessToken!,
      );

      return listStateResponse(
        shapeReadyRepositoriesResponse(
          repositories,
          limit,
          query,
          repositories.length,
          false,
          accessLevel,
        ),
      );
    } catch (err) {
      const caughtError = (err instanceof Error ? err : new Error(String(err))) as Error;
      console.warn(`[ROUTE DEBUG] Direct fetch failed, falling back to backend path:`, caughtError);
    }
  }


  if (!keycloakTokenResult.accessToken) {
    if (providerTokenResult.accessToken) {
      try {
        const repositoriesResult = await callBackendGitRepositoryState(
          normalizedProvider,
          providerTokenResult.accessToken,
          limit,
          query,
          installationId,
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
                repositoryState.totalCount,
                repositoryState.hasMore,
                accessLevel,
              ),
              "BRIDGE ACTIVE - FILTERING ENFORCED"
            );
          }
        }
      } catch (error) {
        console.error(`[ROUTE DEBUG] Backend bridge error:`, error);
      }
    }

    return listStateResponse({
      status: "connect-required",
      repositories: [],
      message: "BRIDGE ACTIVE - NO KEYCLOAK TOKEN - FALLBACK FAILED",
    });
  }

  try {
    // We pass the Keycloak access token to allow the backend to identify the primary user session 
    // and load the corresponding stored provider credentials from Postgres, falling back to direct token if needed.
    const effectiveToken = keycloakTokenResult.accessToken || providerTokenResult.accessToken || "";

    
    const repositoriesResult = await callBackendGitRepositoryState(
      normalizedProvider,
      effectiveToken,
      limit,
      query,
      installationId,
    );
    if (!repositoriesResult.response.ok) {
    }

    if (
      repositoriesResult.response.ok
      && repositoriesResult.payload
      && typeof repositoriesResult.payload === "object"
      && "status" in repositoriesResult.payload
      && "repositories" in repositoriesResult.payload
      && Array.isArray(repositoriesResult.payload.repositories)
    ) {
      const repositoryState = repositoriesResult.payload as RepositoryListStateResponse;
      if (repositoryState.status === "error") {
      }
      if (repositoryState.status === "ready") {
        return listStateResponse(
          shapeReadyRepositoriesResponse(
            repositoryState.repositories,
            limit,
            query,
            repositoryState.totalCount,
            repositoryState.hasMore,
            accessLevel,
          ),
        );
      }

      if (repositoryState.status === "auto-connect") {
        const storedBrokeredProvider = await resolveBrokeredProviderFromSession(
          request.headers,
        );

        if (storedBrokeredProvider === normalizedProvider) {
          const syncedBrokeredState = await trySyncBrokeredProviderIntoBackendViaKeycloak(
            normalizedProvider,
            keycloakTokenResult.accessToken,
            limit,
            query,
            accessLevel,
          );

          if (syncedBrokeredState) {
            return listStateResponse(syncedBrokeredState);
          }
        }

        const linkedProviders = await resolveLinkedGitProvidersForSession(
          request.headers,
        );

        if (linkedProviders.includes(normalizedProvider)) {
          const syncedState = await trySyncLinkedProviderIntoBackend(
            request,
            normalizedProvider,
            keycloakTokenResult.accessToken,
            limit,
            query,
            accessLevel,
          );

          if (syncedState) {
            return listStateResponse(syncedState);
          }
        }

        const repairedState = await tryRepairBrokeredProviderIntoBackend(
          request,
          normalizedProvider,
          keycloakTokenResult.accessToken,
          limit,
          query,
          accessLevel,
        );

        if (repairedState) {
          return listStateResponse(repairedState);
        }

        return listStateResponse(
          await resolveAutoConnectState(request, normalizedProvider, requestedAccessLevel),
        );
      }

      if (repositoryState.status === "connect-required") {
        const storedBrokeredProvider = await resolveBrokeredProviderFromSession(
          request.headers,
        );

        if (storedBrokeredProvider === normalizedProvider) {
          const syncedBrokeredState = await trySyncBrokeredProviderIntoBackendViaKeycloak(
            normalizedProvider,
            keycloakTokenResult.accessToken,
            limit,
            query,
            accessLevel,
          );

          if (syncedBrokeredState) {
            return listStateResponse(syncedBrokeredState);
          }

          const repairedState = await tryRepairBrokeredProviderIntoBackend(
            request,
            normalizedProvider,
            keycloakTokenResult.accessToken,
            limit,
            query,
            accessLevel,
          );

          if (repairedState) {
            return listStateResponse(repairedState);
          }

          return listStateResponse(
            await resolveAutoConnectState(request, normalizedProvider, requestedAccessLevel),
          );
        }

        const linkedProviders = await resolveLinkedGitProvidersForSession(
          request.headers,
        );

        if (linkedProviders.includes(normalizedProvider)) {
          const syncedState = await trySyncLinkedProviderIntoBackend(
            request,
            normalizedProvider,
            keycloakTokenResult.accessToken,
            limit,
            query,
            accessLevel,
          );

          if (syncedState) {
            return listStateResponse(syncedState);
          }

          return listStateResponse(
            await resolveAutoConnectState(request, normalizedProvider, requestedAccessLevel),
          );
        }
      }

      return listStateResponse(
        repositoryState,
      );
    }

    if (repositoriesResult.response.status === 404 || !repositoriesResult.response.ok) {
      return listStateResponse({
        status: "connect-required",
        repositories: [],
        message: buildGitConnectRequiredMessage(normalizedProvider),
        totalCount: 0,
        hasMore: false,
        accessLevel,
        privateAccessAvailable: accessLevel === "private",
      });
    }

    return listStateResponse({
      status: "error",
      repositories: [],
      message: repositoriesResult.message,
    });
  } catch {
    return listStateResponse({
      status: "connect-required",
      repositories: [],
      message: buildGitConnectRequiredMessage(normalizedProvider),
      totalCount: 0,
      hasMore: false,
      accessLevel,
      privateAccessAvailable: accessLevel === "private",
    });
  }
}

export async function POST(
  request: Request,
  context: RouteContext,
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { provider } = await context.params;

  if (!isSupportedGitProvider(provider)) {
    return invalidProviderResponse();
  }

  const normalizedProvider = normalizeGitProvider(provider);

  const payload = await request.json().catch(() => null);
  const accessLevel =
    payload
    && typeof payload === "object"
    && "accessLevel" in payload
    && payload.accessLevel === "private"
      ? "private"
      : "public";

  const usePopup =
    payload
    && typeof payload === "object"
    && "popup" in payload
    && payload.popup === true;
  const redirectTo =
    payload
    && typeof payload === "object"
    && "redirectTo" in payload
    && typeof payload.redirectTo === "string"
      ? payload.redirectTo
      : null;
  const installationId =
    payload
    && typeof payload === "object"
    && "installationId" in payload
    && typeof payload.installationId === "string"
      ? payload.installationId
      : null;
  const code =
    payload
    && typeof payload === "object"
    && "code" in payload
    && typeof payload.code === "string"
      ? payload.code
      : null;
  const redirectUri =
    payload
    && typeof payload === "object"
    && "redirectUri" in payload
    && typeof payload.redirectUri === "string"
      ? payload.redirectUri
      : buildAppUrl("/profile", request).toString();

  return createProviderLinkResponse(request, normalizedProvider, accessLevel, {
    popup: Boolean(usePopup && normalizedProvider === "gitlab"),
    redirectTo,
    installationId,
    code,
    redirectUri,
  });
}

export async function DELETE(
  request: Request,
  context: RouteContext,
) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const { provider } = await context.params;

  if (!isSupportedGitProvider(provider)) {
    return invalidProviderResponse();
  }

  const normalizedProvider = normalizeGitProvider(provider);
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "An authenticated session is required to disconnect this provider.",
      },
      { status: 401 },
    );
  }

  const authContext = await auth.$context;
  const linkedAccounts = await authContext.internalAdapter.findAccounts(session.user.id);
  const providerAccounts = linkedAccounts.filter(
    (account) => account.providerId === normalizedProvider,
  );
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  ).catch(() => ({
    accessToken: null,
  }));

  if (keycloakTokenResult.accessToken) {
    const disconnectResult = await callBackendGitProviderDisconnect(
      normalizedProvider,
      keycloakTokenResult.accessToken,
    );

    if (!disconnectResult.response.ok && disconnectResult.response.status !== 404) {
      return NextResponse.json(
        {
          message: disconnectResult.message,
        },
        { status: disconnectResult.response.status },
      );
    }
  }

  for (const account of providerAccounts) {
    if (account.id) {
      await authContext.internalAdapter.deleteAccount(account.id);
    }
  }

  return NextResponse.json({
    status: "ok",
    provider: normalizedProvider,
    unlinkedAccounts: providerAccounts.length,
  });
}
