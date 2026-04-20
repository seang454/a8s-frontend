import { NextResponse } from "next/server";
import { resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { callBackendProfileReactivate } from "@/lib/profile-api";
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

  const backendResult = await callBackendProfileReactivate(keycloakAccessToken);

  if (!backendResult.response.ok) {
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  return NextResponse.json({
    success: true,
    ...(backendResult.payload && typeof backendResult.payload === "object"
      ? backendResult.payload
      : {}),
  });
}
