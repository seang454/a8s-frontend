import { NextResponse } from "next/server";
import {
  completeKeycloakPostLoginSync,
  connectBetterAuthGitProviderToBackend,
  getAuth,
  resolveFreshKeycloakBearerToken,
  resolveLinkedGitProvidersForKeycloakAccessToken,
  resolveBrokeredProviderFromSession,
  resolveLinkedGitProvidersForSession,
  upsertBrokeredGitProviderAccountFromKeycloak,
} from "@/lib/auth";
import { buildAppUrl } from "@/lib/app-url";
import { getAuthEnv } from "@/lib/auth-env";
import { isSupportedGitProvider, type SupportedGitProvider } from "@/lib/git-provider-sync";

function resolveRedirectTo(value: string | null | undefined) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/dashboard";
}

function buildSignInUrl(request: Request, redirectTo: string) {
  const url = buildAppUrl("/sign-in", request);
  url.searchParams.set("redirectTo", redirectTo);
  return url;
}

function providerIsConfigured(provider: SupportedGitProvider) {
  const authEnv = getAuthEnv();

  if (provider === "gitlab") {
    return Boolean(authEnv.gitlabClientId && authEnv.gitlabClientSecret);
  }

  return Boolean(authEnv.githubClientId && authEnv.githubClientSecret);
}

function buildPostLoginSyncUrl(
  request: Request,
  redirectTo: string,
  autoLinkProvider?: SupportedGitProvider,
  autoLinkAttempted?: boolean,
) {
  const url = buildAppUrl("/api/auth/post-login-sync", request);
  url.searchParams.set("redirectTo", redirectTo);

  if (autoLinkProvider) {
    url.searchParams.set("autoLinkProvider", autoLinkProvider);
  }

  if (autoLinkAttempted) {
    url.searchParams.set("autoLinkAttempted", "1");
  }

  return url;
}

async function buildAutoLinkRedirectUrl(
  request: Request,
  provider: SupportedGitProvider,
  redirectTo: string,
) {
  if (!providerIsConfigured(provider)) {
    return null;
  }

  const auth = getAuth();
  const callbackUrl = buildPostLoginSyncUrl(
    request,
    redirectTo,
    provider,
    true,
  ).toString();

  const linkResponse = await auth.api.linkSocialAccount({
    body: {
      provider,
      callbackURL: callbackUrl,
      errorCallbackURL: callbackUrl,
      disableRedirect: true,
    },
    headers: request.headers,
    asResponse: true,
  });
  const payload = await linkResponse.json().catch(() => null);

  if (
    !linkResponse.ok
    || !payload
    || typeof payload !== "object"
    || !("url" in payload)
    || typeof payload.url !== "string"
    || payload.url.trim().length === 0
  ) {
    return null;
  }

  return payload.url.trim();
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const redirectTo = resolveRedirectTo(requestUrl.searchParams.get("redirectTo"));
  const autoLinkAttempted = requestUrl.searchParams.get("autoLinkAttempted") === "1";
  const rawAutoLinkProvider = requestUrl.searchParams.get("autoLinkProvider");
  const autoLinkProvider = rawAutoLinkProvider && isSupportedGitProvider(rawAutoLinkProvider)
    ? rawAutoLinkProvider
    : null;
  const rawProviderHint = requestUrl.searchParams.get("providerHint");
  const providerHint = rawProviderHint && isSupportedGitProvider(rawProviderHint)
    ? rawProviderHint
    : null;
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.redirect(buildSignInUrl(request, redirectTo));
  }

  try {
    const syncResult = await completeKeycloakPostLoginSync(
      request.headers,
      session.user.id,
    );
    const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
      request.headers,
      session.user.id,
    );
    const linkedProvidersFromKeycloak = keycloakAccessToken
      ? await resolveLinkedGitProvidersForKeycloakAccessToken(keycloakAccessToken)
      : [];

    let linkedProviders = await resolveLinkedGitProvidersForSession(
      request.headers,
      session.user.id,
    );
    const sessionBrokeredProvider = await resolveBrokeredProviderFromSession(
      request.headers,
      session.user.id,
    );
    const brokeredProvider = sessionBrokeredProvider ?? syncResult.provider ?? providerHint;

    const providersToRepair = [...new Set([
      ...(brokeredProvider ? [brokeredProvider] : []),
      ...linkedProvidersFromKeycloak,
    ])];

    for (const provider of providersToRepair) {
      const brokeredAccountUpsertResult = await upsertBrokeredGitProviderAccountFromKeycloak(
        request.headers,
        provider,
        session.user.id,
      );

      if (brokeredAccountUpsertResult.status === "ready") {
        linkedProviders = [...new Set([...linkedProviders, provider])];
      } else if (brokeredAccountUpsertResult.status === "error") {
        console.warn(
          `Post-login ${provider} brokered account upsert failed before redirecting to '${redirectTo}': ${brokeredAccountUpsertResult.message ?? "unknown error"}`,
        );
      }
    }

    const singleLinkedProvider = linkedProviders.length === 1
      ? linkedProviders[0]
      : null;
    const providersToSyncDirectly = [...new Set([
      ...(autoLinkProvider && linkedProviders.includes(autoLinkProvider) ? [autoLinkProvider] : []),
      ...(brokeredProvider && linkedProviders.includes(brokeredProvider) ? [brokeredProvider] : []),
      ...linkedProviders,
      ...(singleLinkedProvider ? [singleLinkedProvider] : []),
    ])];
    let directSyncSucceeded = false;

    for (const provider of providersToSyncDirectly) {
      const directSyncResult = await connectBetterAuthGitProviderToBackend(
        request.headers,
        provider,
        session.user.id,
      );

      if (directSyncResult.status === "ready") {
        directSyncSucceeded = true;
        continue;
      }

      if (directSyncResult.status === "error") {
        console.warn(
          `Post-login ${provider} direct sync failed before redirecting to '${redirectTo}': ${directSyncResult.message ?? "unknown error"}`,
        );
      }
    }

    if (directSyncSucceeded) {
      return NextResponse.redirect(buildAppUrl(redirectTo, request));
    }

    if (syncResult.status === "ready") {
      return NextResponse.redirect(buildAppUrl(redirectTo, request));
    }

    if (syncResult.status === "error") {
      console.warn(
        `Post-login ${syncResult.provider ?? "Git"} sync failed before redirecting to '${redirectTo}': ${syncResult.message ?? "unknown error"}`,
      );
    }

    const providerToAutoLink = autoLinkProvider ?? brokeredProvider ?? singleLinkedProvider;

    if (!autoLinkAttempted && providerToAutoLink) {
      const autoLinkRedirectUrl = await buildAutoLinkRedirectUrl(
        request,
        providerToAutoLink,
        redirectTo,
      );

      if (autoLinkRedirectUrl) {
        return NextResponse.redirect(autoLinkRedirectUrl);
      }
    }
  } catch (error) {
    console.error("Post-login Keycloak sync failed before redirect", error);
  }

  return NextResponse.redirect(buildAppUrl(redirectTo, request));
}
