import { NextResponse } from "next/server";
import { resolveBackendUserSession } from "@/lib/live-project-route";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

type RequireBackendApiSessionOptions = {
  requireTrustedMutation?: boolean | "auto";
};

export type BackendApiSession = {
  keycloakAccessToken: string;
  iamAccessToken?: string;
  backendUserId: string;
};

export type BackendApiSessionResult =
  | { ok: true; data: BackendApiSession }
  | { ok: false; response: NextResponse };

function shouldRequireTrustedMutation(
  request: Request,
  mode: RequireBackendApiSessionOptions["requireTrustedMutation"],
) {
  if (mode === false) {
    return false;
  }

  if (mode === true) {
    return true;
  }

  return MUTATION_METHODS.has(request.method.toUpperCase());
}

export async function requireBackendApiSession(
  request: Request,
  options: RequireBackendApiSessionOptions = {},
): Promise<BackendApiSessionResult> {
  if (shouldRequireTrustedMutation(request, options.requireTrustedMutation ?? "auto")) {
    const trustedRequestError = requireTrustedMutationRequest(request);
    if (trustedRequestError) {
      return { ok: false, response: trustedRequestError };
    }
  }

  return resolveBackendUserSession(request.headers);
}

export function backendAuthorizationHeaders(
  session: BackendApiSession,
  headers?: HeadersInit,
) {
  const token = session.iamAccessToken || session.keycloakAccessToken;
  return {
    ...Object.fromEntries(new Headers(headers).entries()),
    Authorization: `Bearer ${token}`,
  };
}
