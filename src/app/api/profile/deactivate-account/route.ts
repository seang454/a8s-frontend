import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { callBackendProfileDeactivate } from "@/lib/profile-api";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

const profileEditSessionExpiredMessage =
  "Your profile session expired. Sign in again to continue managing this account.";

function createUnauthorizedResponse(message: string) {
  return NextResponse.json(
    {
      message,
    },
    { status: 401 },
  );
}

function expireAuthCookies(response: NextResponse) {
  for (const cookieName of [
    "better-auth.session_token",
    "better-auth.session_data",
    "better-auth.account_data",
    "better-auth.dont_remember",
    "__Secure-better-auth.session_token",
    "__Secure-better-auth.session_data",
    "__Secure-better-auth.account_data",
    "__Secure-better-auth.dont_remember",
    "__better-auth-cookie-store",
  ]) {
    response.cookies.set(cookieName, "", {
      expires: new Date(0),
      httpOnly: true,
      path: "/",
      sameSite: "lax",
    });
  }
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    request.headers,
  );

  if (!keycloakAccessToken) {
    return createUnauthorizedResponse(profileEditSessionExpiredMessage);
  }

  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return createUnauthorizedResponse(
      "An authenticated session is required to deactivate this account.",
    );
  }

  const backendResult = await callBackendProfileDeactivate(keycloakAccessToken);

  if (!backendResult.response.ok) {
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  const authContext = await auth.$context;
  const linkedAccounts = await authContext.internalAdapter.findAccounts(session.user.id);
  const providerAccounts = linkedAccounts.filter(
    (account) => account.providerId === "github" || account.providerId === "gitlab",
  );

  for (const account of providerAccounts) {
    if (account.id) {
      await authContext.internalAdapter.deleteAccount(account.id);
    }
  }

  await authContext.internalAdapter.deleteSessions(session.user.id);

  const response = NextResponse.json({
    success: true,
    ...(backendResult.payload && typeof backendResult.payload === "object"
      ? backendResult.payload
      : {}),
  });

  expireAuthCookies(response);

  return response;
}
