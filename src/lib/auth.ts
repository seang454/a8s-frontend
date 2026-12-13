import { NextResponse } from "next/server";
import {
  getFrontBffServerUrl,
  mapFrontBffProfileToSession,
  type FrontBffProfile,
  type FrontBffSessionData,
} from "@/lib/front-bff";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export type AppSession = FrontBffSessionData;
export type LinkedGitProvider = "github" | "gitlab";

export type AuthAccountRecord = {
  id: string;
  providerId: string;
  accountId: string;
  scope?: string | null;
  accessToken?: string | null;
  refreshToken?: string | null;
  updatedAt?: Date | string | null;
};

function extractCookieHeader(requestHeaders?: HeadersInit | null): string {
  if (!requestHeaders) {
    return "";
  }
  return new Headers(requestHeaders).get("cookie") || "";
}

async function fetchFrontBffSessionFromHeaders(
  requestHeaders?: HeadersInit | null,
): Promise<AppSession | null> {
  const cookie = extractCookieHeader(requestHeaders);
  if (!cookie) {
    return null;
  }

  try {
    const bffUrl = getFrontBffServerUrl();
    const statusRes = await fetch(`${bffUrl}/auth/is-authenticated`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!statusRes.ok) {
      return null;
    }
    const statusJson = (await statusRes.json().catch(() => null)) as {
      isAuthenticated?: boolean;
    } | null;
    if (!statusJson?.isAuthenticated) {
      return null;
    }

    const meRes = await fetch(`${bffUrl}/auth/me`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!meRes.ok) {
      return null;
    }
    const profile = (await meRes.json().catch(() => null)) as FrontBffProfile | null;
    return mapFrontBffProfileToSession(profile);
  } catch {
    return null;
  }
}

export function getAuth() {
  return {
    $context: Promise.resolve({
      internalAdapter: {
        async findAccounts(_userId: string): Promise<AuthAccountRecord[]> {
          return [];
        },
        async deleteAccount(_accountId: string): Promise<void> {},
        async deleteSessions(_userId: string): Promise<void> {},
      },
    }),
    api: {
      async getSession({ headers }: { headers?: HeadersInit | null }) {
        return fetchFrontBffSessionFromHeaders(headers);
      },
      async linkSocialAccount(_input: unknown): Promise<Response> {
        return NextResponse.json(
          { message: "Git provider linking is managed by the backend git-integration service." },
          { status: 501 },
        );
      },
    },
  };
}

export async function resolveFreshKeycloakBearerToken(
  requestHeaders?: HeadersInit | null,
  _userId?: string | null,
): Promise<string | null> {
  const cookie = extractCookieHeader(requestHeaders);
  if (!cookie) {
    return null;
  }

  try {
    const tokenRes = await fetch(`${getFrontBffServerUrl()}/auth/token`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!tokenRes.ok) {
      return null;
    }
    const tokenJson = (await tokenRes.json().catch(() => null)) as {
      accessToken?: string;
    } | null;
    return tokenJson?.accessToken?.trim() || null;
  } catch {
    return null;
  }
}

export const resolveFreshIamBearerToken = resolveFreshKeycloakBearerToken;

export async function resolveLinkedGitProvidersForKeycloakAccessToken(
  accessToken: string,
): Promise<LinkedGitProvider[]> {
  if (!accessToken) {
    return [];
  }

  try {
    const res = await fetch(`${getBackendApiBaseUrl()}/api/v1/git-integrations`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return [];
    }
    const payload = (await res.json().catch(() => null)) as
      | Array<{ provider?: string }>
      | { data?: Array<{ provider?: string }> }
      | null;
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
    return list
      .map((item) => item?.provider?.toLowerCase().trim())
      .filter((p): p is LinkedGitProvider => p === "github" || p === "gitlab");
  } catch {
    return [];
  }
}

export async function resolveLinkedGitProvidersForSession(
  requestHeaders?: HeadersInit | null,
  userId?: string | null,
): Promise<LinkedGitProvider[]> {
  const accessToken = await resolveFreshKeycloakBearerToken(requestHeaders, userId);
  if (!accessToken) {
    return [];
  }
  return resolveLinkedGitProvidersForKeycloakAccessToken(accessToken);
}

export async function resolveBrokeredProviderFromSession(
  requestHeaders?: HeadersInit | null,
  userId?: string | null,
): Promise<LinkedGitProvider | null> {
  const linked = await resolveLinkedGitProvidersForSession(requestHeaders, userId);
  if (linked.includes("github")) return "github";
  if (linked.includes("gitlab")) return "gitlab";
  return null;
}

export async function resolveFreshOAuthAccessToken(
  requestHeaders?: HeadersInit | null,
  providerId?: string | null,
  userId?: string | null,
): Promise<{ accessToken: string | null }> {
  if (!providerId || providerId === "keycloak" || providerId === "iam") {
    const accessToken = await resolveFreshKeycloakBearerToken(requestHeaders, userId);
    return { accessToken };
  }
  return { accessToken: null };
}

export async function findFreshestProviderAccountId(
  _userId: string,
  _providerId: string,
): Promise<string | null> {
  return null;
}

export async function upsertBrokeredGitProviderAccountFromKeycloak(
  _requestHeaders?: HeadersInit | null,
  _providerId?: string,
  _userId?: string,
): Promise<{ status: "ready" | "error"; provider: LinkedGitProvider; message?: string }> {
  return {
    status: "error",
    provider: _providerId === "gitlab" ? "gitlab" : "github",
    message: "Git provider linking is managed by the backend git-integration service.",
  };
}

export async function connectBetterAuthGitProviderToBackend(
  _requestHeaders?: HeadersInit | null,
  _provider?: string,
): Promise<{ status: "ready" | "error"; message?: string }> {
  return {
    status: "error",
    message: "Git provider linking is managed by the backend git-integration service.",
  };
}

export async function ensureBackendWorkspaceBootstrap(
  _accessToken: string,
  _user?: unknown,
): Promise<void> {
  // Handled by backend workspace bootstrap / front-bff session flow
}
