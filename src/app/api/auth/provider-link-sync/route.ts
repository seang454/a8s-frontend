import { NextResponse } from "next/server";
import {
  connectBetterAuthGitProviderToBackend,
  getAuth,
} from "@/lib/auth";
import { buildAppUrl } from "@/lib/app-url";
import {
  getGitProviderLabel,
  isSupportedGitProvider,
  normalizeGitProvider,
} from "@/lib/git-provider-sync";

function resolveRedirectPath(value: string | null | undefined) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/dashboard";
}

function buildRedirectUrl(
  request: Request,
  redirectTo: string,
  extraParams?: Record<string, string>,
) {
  const url = buildAppUrl(redirectTo, request);

  if (extraParams) {
    for (const [key, value] of Object.entries(extraParams)) {
      url.searchParams.set(key, value);
    }
  }

  return url;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const rawProvider = requestUrl.searchParams.get("provider");
  const redirectTo = resolveRedirectPath(requestUrl.searchParams.get("redirectTo"));
  const errorCode = requestUrl.searchParams.get("error")?.trim() || "";
  const errorDescription = requestUrl.searchParams.get("error_description")?.trim() || "";

  if (!rawProvider || !isSupportedGitProvider(rawProvider)) {
    return NextResponse.redirect(
      buildRedirectUrl(request, redirectTo, {
        error: "provider_sync_failed",
        error_description: "A supported Git provider was not supplied for the callback.",
      }),
    );
  }

  const provider = normalizeGitProvider(rawProvider);

  if (errorCode) {
    return NextResponse.redirect(
      buildRedirectUrl(
        request,
        redirectTo,
        errorDescription
          ? {
              error: errorCode,
              error_description: errorDescription,
            }
          : {
              error: errorCode,
            },
      ),
    );
  }

  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    const signInUrl = buildAppUrl("/sign-in", request);
    signInUrl.searchParams.set("redirectTo", redirectTo);
    return NextResponse.redirect(signInUrl);
  }

  try {
    const syncResult = await connectBetterAuthGitProviderToBackend(
      request.headers,
      provider,
      session.user.id,
    );

    if (syncResult.status === "error" && syncResult.message) {
      return NextResponse.redirect(
        buildRedirectUrl(request, redirectTo, {
          error: "provider_sync_failed",
          error_description: syncResult.message,
        }),
      );
    }
  } catch (error) {
    console.error(`Provider link sync failed for ${provider}`, error);

    return NextResponse.redirect(
      buildRedirectUrl(request, redirectTo, {
        error: "provider_sync_failed",
        error_description: `Failed to finish syncing ${getGitProviderLabel(provider)} access.`,
      }),
    );
  }

  return NextResponse.redirect(
    buildRedirectUrl(request, redirectTo, {
      provider_synced: "true",
      refresh: "true",
    }),
  );
}
