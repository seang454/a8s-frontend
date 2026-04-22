import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { callBackendProfileAccountStatus } from "@/lib/profile-api";
import type { AccountLifecycleStatus } from "@/types/profile";

export function createSignInRedirectPath(redirectTo = "/dashboard") {
  const params = new URLSearchParams({
    redirectTo,
  });

  return `/sign-in?${params.toString()}`;
}

export function createAccountRecoveryRedirectPath(redirectTo = "/dashboard") {
  const params = new URLSearchParams({
    redirectTo: redirectTo.startsWith("/") ? redirectTo : "/dashboard",
  });

  return `/account-recovery?${params.toString()}`;
}

export async function getServerSession() {
  try {
    return await getAuth().api.getSession({
      headers: await headers(),
    });
  } catch (error) {
    console.error("Failed to resolve server auth session", error);
    return null;
  }
}

async function resolveAccountLifecycleFromHeaders(
  requestHeaders: Headers,
  userId?: string | null,
) {
  let keycloakAccessToken: string | null = null;

  try {
    keycloakAccessToken = await resolveFreshKeycloakBearerToken(
      requestHeaders,
      userId,
    );
  } catch (error) {
    console.error("Failed to resolve Keycloak bearer token for account lifecycle", error);
    return null;
  }

  if (!keycloakAccessToken) {
    return null;
  }

  let backendResult;

  try {
    backendResult = await callBackendProfileAccountStatus(keycloakAccessToken);
  } catch (error) {
    console.error("Failed to load backend account lifecycle", error);
    return null;
  }

  if (!backendResult.response.ok || !backendResult.payload) {
    return null;
  }

  const payload = backendResult.payload as Partial<AccountLifecycleStatus>;

  return {
    deactivated: Boolean(payload.deactivated),
    deactivatedAt:
      typeof payload.deactivatedAt === "string" && payload.deactivatedAt.trim().length > 0
        ? payload.deactivatedAt.trim()
        : null,
    scheduledDeletionAt:
      typeof payload.scheduledDeletionAt === "string" && payload.scheduledDeletionAt.trim().length > 0
        ? payload.scheduledDeletionAt.trim()
        : null,
    daysUntilDeletion:
      typeof payload.daysUntilDeletion === "number" && Number.isFinite(payload.daysUntilDeletion)
        ? payload.daysUntilDeletion
        : 0,
  } satisfies AccountLifecycleStatus;
}

export async function getServerAccountLifecycle() {
  const requestHeaders = new Headers(await headers());
  const session = await getServerSession();

  if (!session?.user?.id) {
    return null;
  }

  return resolveAccountLifecycleFromHeaders(
    requestHeaders,
    session.user.id,
  );
}

export async function requireSession(
  redirectTo = "/dashboard",
  options?: {
    allowDeactivated?: boolean;
  },
) {
  const requestHeaders = new Headers(await headers());
  const session = await getServerSession();

  if (!session) {
    redirect(createSignInRedirectPath(redirectTo));
  }

  if (!options?.allowDeactivated) {
    const accountLifecycle = await resolveAccountLifecycleFromHeaders(
      requestHeaders,
      session.user.id,
    );

    if (accountLifecycle?.deactivated) {
      redirect(createAccountRecoveryRedirectPath(redirectTo));
    }
  }

  return session;
}

export async function requireDeactivatedSession(redirectTo = "/dashboard") {
  const requestHeaders = new Headers(await headers());
  const session = await getServerSession();

  if (!session) {
    redirect(createSignInRedirectPath(createAccountRecoveryRedirectPath(redirectTo)));
  }

  const accountLifecycle = await resolveAccountLifecycleFromHeaders(
    requestHeaders,
    session.user.id,
  );

  if (!accountLifecycle?.deactivated) {
    redirect(redirectTo);
  }

  return {
    session,
    accountLifecycle,
  };
}
