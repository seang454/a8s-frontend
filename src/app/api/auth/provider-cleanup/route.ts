import { NextResponse } from "next/server";
import { getAuth, resolveFreshOAuthAccessToken } from "@/lib/auth";
import {
  callBackendGitProviderDisconnect,
  type SupportedGitProvider,
} from "@/lib/git-provider-sync";

const providers: SupportedGitProvider[] = ["github", "gitlab"];

type CleanupResult = {
  provider: SupportedGitProvider;
  backendDisconnected: boolean;
  backendDisconnectAttempted: boolean;
  unlinkedAccounts: number;
};

export async function POST(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json({
      status: "no-session",
      providers: [],
    });
  }

  const authContext = await auth.$context;
  const linkedAccounts = await authContext.internalAdapter.findAccounts(session.user.id);
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(
    request.headers,
    "keycloak",
    session.user.id,
  ).catch(() => ({
    accessToken: null,
  }));

  const results: CleanupResult[] = [];

  for (const provider of providers) {
    let backendDisconnected = false;
    let backendDisconnectAttempted = false;

    if (keycloakTokenResult.accessToken) {
      backendDisconnectAttempted = true;

      try {
        const disconnectResult = await callBackendGitProviderDisconnect(
          provider,
          keycloakTokenResult.accessToken,
        );
        backendDisconnected = disconnectResult.response.ok;
      } catch {
        backendDisconnected = false;
      }
    }

    const providerAccounts = linkedAccounts.filter(
      (account) => account.providerId === provider,
    );

    for (const account of providerAccounts) {
      await authContext.internalAdapter.deleteAccount(account.id);
    }

    results.push({
      provider,
      backendDisconnected,
      backendDisconnectAttempted,
      unlinkedAccounts: providerAccounts.length,
    });
  }

  return NextResponse.json({
    status: "ok",
    providers: results,
  });
}
