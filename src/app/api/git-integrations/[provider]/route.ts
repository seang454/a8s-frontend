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
import { getAuthEnv } from "@/lib/auth-env";
import {
  buildGitConnectRequiredMessage,
  buildGitProviderNotConfiguredMessage,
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
};

type DirectGitLabProject = {
  id?: number | null;
  name?: string | null;
  path_with_namespace?: string | null;
  web_url?: string | null;
  http_url_to_repo?: string | null;
  default_branch?: string | null;
  visibility?: string | null;
};

const directProviderRepositoryPageSize = 100;
const maxDirectProviderRepositoryPages = 100;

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

function resolveProviderLinkReturnPath(request: Request) {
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
) {
  const url = buildAppUrl("/api/auth/provider-link-sync", request);
  url.searchParams.set("provider", provider);
  url.searchParams.set("access", accessLevel);
  url.searchParams.set("redirectTo", resolveProviderLinkReturnPath(request));
  return url.toString();
}

function providerIsConfigured(provider: SupportedGitProvider) {
  const authEnv = getAuthEnv();

  if (provider === "gitlab") {
    return Boolean(authEnv.gitlabClientId && authEnv.gitlabClientSecret);
  }

  return Boolean(authEnv.githubClientId && authEnv.githubClientSecret);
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
    "PRIVATE-TOKEN": token,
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
      })),
    );

    if (currentPage.length < directProviderRepositoryPageSize) {
      break;
    }
  }

  return repositories;
}

async function listGitlabRepositoriesDirect(token: string) {
  const authEnv = getAuthEnv();
  const apiBaseUrl = `${authEnv.gitlabOAuthBaseUrl.replace(/\/+$/, "")}/api/v4`;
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
) {
  const auth = getAuth();
  const syncCallbackUrl = buildProviderLinkSyncUrl(request, provider, accessLevel);
  const scopes = accessLevel === "private"
    ? provider === "github"
      ? ["public_repo", "read:user", "user:email"]
      : ["read_user", "read_api", "read_repository"]
    : provider === "github"
      ? ["read:user", "user:email"]
      : ["read_user"];

  if (provider === "github" && accessLevel === "private") {
    // Check if we already have a valid GitHub OAuth token with read:user scope
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    let hasValidOAuthToken = false;
    if (session?.user?.id) {
      const githubAccountId = await findFreshestProviderAccountId(
        session.user.id,
        "github",
      ).catch(() => null);

      if (githubAccountId) {
        hasValidOAuthToken = true;
      }
    }

    if (hasValidOAuthToken) {
      // For GitHub private access, we use the GitHub App Installation flow
      // to allow users to select specific repositories.
      // If already installed, GitHub will redirect to the configuration page.
      const slug = process.env.GITHUB_APP_SLUG || process.env.NEXT_PUBLIC_GITHUB_APP_SLUG || "a8s-repo-access";
      return NextResponse.json({
        url: `https://github.com/apps/${slug}/installations/new`,
      });
    }
  }

  if (provider === "gitlab" && accessLevel === "private") {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    let hasValidOAuthToken = false;
    if (session?.user?.id) {
      const gitlabAccountId = await findFreshestProviderAccountId(
        session.user.id,
        "gitlab",
      ).catch(() => null);

      if (gitlabAccountId) {
        hasValidOAuthToken = true;
      }
    }

    if (hasValidOAuthToken) {
      const authEnv = getAuthEnv();
      const slug = process.env.GITLAB_APP_SLUG || process.env.NEXT_PUBLIC_GITLAB_APP_SLUG || "a8s-repo-access";
      
      // GitLab doesn't have /apps/installations/new. 
      // Instead, we use the OAuth authorize flow with broader scopes 
      // to mimic the "Installation" experience for private access.
      const url = new URL(`${authEnv.gitlabOAuthBaseUrl}/oauth/authorize`);
      url.searchParams.set("client_id", authEnv.gitlabClientId || "");
      url.searchParams.set("redirect_uri", syncCallbackUrl);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("scope", "read_user read_api read_repository");
      url.searchParams.set("state", "private-access-flow");

      return NextResponse.json({
        url: url.toString(),
      });
    }
  }

  // Fallback to OAuth flow if no valid token exists
  return auth.api.linkSocialAccount({
    body: {
      provider,
      callbackURL: syncCallbackUrl,
      errorCallbackURL: syncCallbackUrl,
      disableRedirect: true,
      scopes,
    },
    headers: request.headers,
    asResponse: true,
  });
}

async function resolveAutoConnectState(
  request: Request,
  provider: SupportedGitProvider,
  accessLevel: "public" | "private" = "public",
): Promise<RepositoryListStateResponse> {
  if (!providerIsConfigured(provider)) {
    return {
      status: "error",
      repositories: [],
      message: buildGitProviderNotConfiguredMessage(provider),
    };
  }

  const linkResponse = await createProviderLinkResponse(request, provider, accessLevel);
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
  console.log(`[ROUTE DEBUG] GET request for provider: "${provider}"`);

  if (!isSupportedGitProvider(provider)) {
    console.log(`[ROUTE DEBUG] Unsupported provider: "${provider}"`);
    return invalidProviderResponse();
  }

  const normalizedProvider = normalizeGitProvider(provider);
  console.log(`[ROUTE DEBUG] Normalized provider: "${normalizedProvider}"`);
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

  console.log(`[ROUTE DEBUG] Keycloak Token Present: ${!!keycloakTokenResult.accessToken}`);
  console.log(`[ROUTE DEBUG] Provider Token Present: ${!!providerTokenResult.accessToken}`);

  // We now ALWAYS prioritize the backend path to benefit from 
  // backend resilience (Circuit Breakers, Retries) and to ensure
  // consistent filtering across all providers.
  // Direct fetch is only kept as a last-resort fallback if needed,
  // but for now, we force backend-mediation.
  if (false && providerTokenResult.accessToken && normalizedProvider !== "github") {
    console.log(`[ROUTE DEBUG] Taking DIRECT FETCH path for ${normalizedProvider}`);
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
      console.error(`[ROUTE DEBUG] Direct fetch failed:`, caughtError);
      return listStateResponse({
        status: "error",
        repositories: [],
        message:
          caughtError.message.trim()
            ? caughtError.message
            : `Failed to load ${getGitProviderLabel(normalizedProvider)} repositories.`,
      });
    }
  }

  console.log(`[ROUTE DEBUG] Skipping direct fetch. Proceeding to Keycloak/Backend path.`);

  if (!keycloakTokenResult.accessToken) {
    if (providerTokenResult.accessToken) {
      console.log(`[ROUTE DEBUG] BetterAuth session detected. Attempting to bridge provider token to backend.`);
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
        console.log(`[ROUTE DEBUG] Backend bridge failed or returned non-ready state. Status: ${repositoriesResult.response.status}`);
      } catch (error) {
        console.error(`[ROUTE DEBUG] Backend bridge error:`, error);
      }
    }

    console.log(`[ROUTE DEBUG] No valid bridge possible. Returning connect-required.`);
    return listStateResponse({
      status: providerIsConfigured(normalizedProvider)
        ? "connect-required"
        : "error",
      repositories: [],
      message: "BRIDGE ACTIVE - NO KEYCLOAK TOKEN - FALLBACK FAILED",
    });
  }

  const storedBrokeredProvider = await resolveBrokeredProviderFromSession(
    request.headers,
  );

  if (storedBrokeredProvider !== normalizedProvider) {
    return listStateResponse({
      status: providerIsConfigured(normalizedProvider)
        ? "connect-required"
        : "error",
      repositories: [],
      message: providerIsConfigured(normalizedProvider)
        ? buildGitConnectRequiredMessage(normalizedProvider)
        : buildGitProviderNotConfiguredMessage(normalizedProvider),
    });
  }

  try {
    // For GitHub, we prefer the direct provider token if available, as it's the 
    // "real" key to the GitHub API installations.
    const effectiveToken = (normalizedProvider === "github" && providerTokenResult.accessToken)
      ? providerTokenResult.accessToken
      : keycloakTokenResult.accessToken!;

    console.log(`[ROUTE DEBUG] Calling backend (Main Path) for ${normalizedProvider} using ${effectiveToken === providerTokenResult.accessToken ? "Provider" : "Keycloak"} token (prefix: ${effectiveToken?.substring(0, 10)}...)`);
    
    const repositoriesResult = await callBackendGitRepositoryState(
      normalizedProvider,
      effectiveToken,
      limit,
      query,
      installationId,
    );
    console.log(`[ROUTE DEBUG] Backend (Main) response status: ${repositoriesResult.response.status}`);
    if (!repositoriesResult.response.ok) {
      console.log(`[ROUTE DEBUG] Backend (Main) error payload: ${JSON.stringify(repositoriesResult.payload)}`);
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
      console.log(`[ROUTE DEBUG] Backend (Main) state status: ${repositoryState.status}`);
      if (repositoryState.status === "error") {
        console.log(`[ROUTE DEBUG] Backend (Main) full error state: ${JSON.stringify(repositoryState)}`);
      }
      console.log(`[ROUTE DEBUG] Backend (Main) repo count: ${repositoryState.repositories?.length || 0}`);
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
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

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

  const payload = await request.json().catch(() => null);
  const accessLevel =
    payload
    && typeof payload === "object"
    && "accessLevel" in payload
    && payload.accessLevel === "private"
      ? "private"
      : "public";

  return createProviderLinkResponse(request, normalizedProvider, accessLevel);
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
