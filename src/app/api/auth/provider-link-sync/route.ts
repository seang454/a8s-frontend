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

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function popupRedirectResponse(redirectUrl: URL) {
  const location = redirectUrl.toString();
  const safeLocationAttribute = escapeHtmlAttribute(location);
  const safeLocationScript = JSON.stringify(location);

  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Finishing Git provider connection</title>
  <meta http-equiv="refresh" content="1;url=${safeLocationAttribute}">
</head>
<body>
  <script>
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({
        type: "a8s:git-provider-oauth-complete",
        redirectUrl: ${safeLocationScript}
      }, window.location.origin);
      window.close();
    } else {
      window.location.replace(${safeLocationScript});
    }
  </script>
</body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const rawProvider = requestUrl.searchParams.get("provider");
  const redirectTo = resolveRedirectPath(requestUrl.searchParams.get("redirectTo"));
  const usePopup = requestUrl.searchParams.get("popup") === "1";
  const errorCode = requestUrl.searchParams.get("error")?.trim() || "";
  const errorDescription = requestUrl.searchParams.get("error_description")?.trim() || "";

  if (!rawProvider || !isSupportedGitProvider(rawProvider)) {
    const redirectUrl = buildRedirectUrl(request, redirectTo, {
        error: "provider_sync_failed",
        error_description: "A supported Git provider was not supplied for the callback.",
      });

    return usePopup ? popupRedirectResponse(redirectUrl) : NextResponse.redirect(redirectUrl);
  }

  const provider = normalizeGitProvider(rawProvider);

  if (errorCode) {
    const redirectUrl = buildRedirectUrl(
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
      );

    return usePopup ? popupRedirectResponse(redirectUrl) : NextResponse.redirect(redirectUrl);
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
      const redirectUrl = buildRedirectUrl(request, redirectTo, {
          error: "provider_sync_failed",
          error_description: syncResult.message,
        });

      return usePopup ? popupRedirectResponse(redirectUrl) : NextResponse.redirect(redirectUrl);
    }
  } catch (error) {
    console.error(`Provider link sync failed for ${provider}`, error);

    const redirectUrl = buildRedirectUrl(request, redirectTo, {
        error: "provider_sync_failed",
        error_description: `Failed to finish syncing ${getGitProviderLabel(provider)} access.`,
      });

    return usePopup ? popupRedirectResponse(redirectUrl) : NextResponse.redirect(redirectUrl);
  }

  const redirectUrl = buildRedirectUrl(request, redirectTo, {
      provider_synced: "true",
      refresh: "true",
    });

  if (provider === "github" && requestUrl.searchParams.get("access") === "private") {
    const slug = process.env.GITHUB_APP_SLUG || process.env.NEXT_PUBLIC_GITHUB_APP_SLUG || "a8s-repo-access";
    const installUrl = new URL(`https://github.com/apps/${slug}/installations/new`);
    return usePopup ? popupRedirectResponse(installUrl) : NextResponse.redirect(installUrl);
  }

  return usePopup ? popupRedirectResponse(redirectUrl) : NextResponse.redirect(redirectUrl);
}
