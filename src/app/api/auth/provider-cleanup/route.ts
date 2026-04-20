import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { type SupportedGitProvider } from "@/lib/git-provider-sync";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

const providers: SupportedGitProvider[] = ["github", "gitlab"];

type CleanupResult = {
  provider: SupportedGitProvider;
  unlinkedAccounts: number;
};

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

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

  const results: CleanupResult[] = [];

  for (const provider of providers) {
    const providerAccounts = linkedAccounts.filter(
      (account) => account.providerId === provider,
    );

    for (const account of providerAccounts) {
      await authContext.internalAdapter.deleteAccount(account.id);
    }

    results.push({
      provider,
      unlinkedAccounts: providerAccounts.length,
    });
  }

  return NextResponse.json({
    status: "ok",
    providers: results,
  });
}
