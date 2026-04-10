import { NextResponse } from "next/server";
import {
  completeKeycloakPostLoginSync,
  connectBetterAuthGitProviderToBackend,
  getAuth,
  resolveBrokeredProviderFromSession,
  resolveLinkedGitProvidersForSession,
} from "@/lib/auth";
import { getAuthEnv } from "@/lib/auth-env";
import { isSupportedGitProvider, type SupportedGitProvider } from "@/lib/git-provider-sync";

function resolveRedirectTo(value: string | null | undefined) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/dashboard";
}

function buildSignInUrl(request: Request, redirectTo: string) {
  const url = new URL("/sign-in", request.url);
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
  const url = new URL("/api/auth/post-login-sync", request.url);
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

    const linkedProviders = await resolveLinkedGitProvidersForSession(
      request.headers,
      session.user.id,
    );
    const brokeredProvider = await resolveBrokeredProviderFromSession(
      request.headers,
      session.user.id,
    );
    const missingBrokeredProvider = brokeredProvider && !linkedProviders.includes(brokeredProvider)
      ? brokeredProvider
      : null;

    if (!autoLinkAttempted && missingBrokeredProvider) {
      const autoLinkRedirectUrl = await buildAutoLinkRedirectUrl(
        request,
        missingBrokeredProvider,
        redirectTo,
      );

      if (autoLinkRedirectUrl) {
        return NextResponse.redirect(autoLinkRedirectUrl);
      }
    }

    if (syncResult.status === "ready") {
      return NextResponse.redirect(new URL(redirectTo, request.url));
    }

    if (syncResult.status === "error") {
      console.warn(
        `Post-login ${syncResult.provider ?? "Git"} sync failed before redirecting to '${redirectTo}': ${syncResult.message ?? "unknown error"}`,
      );
    }

    const singleLinkedProvider = linkedProviders.length === 1
      ? linkedProviders[0]
      : null;
    const providerToSyncDirectly = autoLinkProvider && linkedProviders.includes(autoLinkProvider)
      ? autoLinkProvider
      : singleLinkedProvider;

    if (providerToSyncDirectly) {
      const directSyncResult = await connectBetterAuthGitProviderToBackend(
        request.headers,
        providerToSyncDirectly,
        session.user.id,
      );

      if (directSyncResult.status === "ready") {
        return NextResponse.redirect(new URL(redirectTo, request.url));
      }

      if (directSyncResult.status === "error") {
        console.warn(
          `Post-login ${providerToSyncDirectly} direct sync failed before redirecting to '${redirectTo}': ${directSyncResult.message ?? "unknown error"}`,
        );
      }
    }

    if (!autoLinkAttempted && singleLinkedProvider) {
      const autoLinkRedirectUrl = await buildAutoLinkRedirectUrl(
        request,
        singleLinkedProvider,
        redirectTo,
      );

      if (autoLinkRedirectUrl) {
        return NextResponse.redirect(autoLinkRedirectUrl);
      }
    }
  } catch (error) {
    console.error("Post-login Keycloak sync failed before redirect", error);
  }

  return NextResponse.redirect(new URL(redirectTo, request.url));
}
