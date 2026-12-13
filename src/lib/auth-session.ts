import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getFrontBffServerUrl,
  mapFrontBffProfileToSession,
  type FrontBffProfile,
} from "@/lib/front-bff";
import { callBackendProfileAccountStatus } from "@/lib/profile-api";
import type { AccountLifecycleStatus } from "@/types/profile";

const DEFAULT_ACCOUNT_LIFECYCLE_TIMEOUT_MS = 1800;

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
    const requestHeaders = await headers();
    const cookie = requestHeaders.get("cookie") || "";
    if (!cookie) {
      return null;
    }

    const bffUrl = getFrontBffServerUrl();
    const statusRes = await fetch(`${bffUrl}/auth/is-authenticated`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!statusRes.ok) {
      return null;
    }
    const statusJson = (await statusRes.json().catch(() => null)) as {
      isAuthenticated?: boolean;
    } | null;
    if (!statusJson?.isAuthenticated) {
      return null;
    }

    const meRes = await fetch(`${bffUrl}/auth/me`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!meRes.ok) {
      return null;
    }
    const profile = (await meRes.json().catch(() => null)) as FrontBffProfile | null;
    return mapFrontBffProfileToSession(profile);
  } catch (error) {
    console.error("Failed to resolve front-bff server session", error);
    return null;
  }
}

async function resolveAccountLifecycleFromHeaders(
  requestHeaders: Headers,
  _userId?: string | null,
  timeoutMs = DEFAULT_ACCOUNT_LIFECYCLE_TIMEOUT_MS,
) {
  let keycloakAccessToken: string | null = null;

  try {
    const cookie = requestHeaders.get("cookie") || "";
    if (!cookie) {
      return null;
    }
    const tokenRes = await fetch(`${getFrontBffServerUrl()}/auth/token`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (tokenRes.ok) {
      const tokenJson = (await tokenRes.json().catch(() => null)) as {
        accessToken?: string;
      } | null;
      keycloakAccessToken = tokenJson?.accessToken ?? null;
    }
  } catch (error) {
    console.error("Failed to resolve access token from front-bff for account lifecycle", error);
    return null;
  }

  if (!keycloakAccessToken) {
    return null;
  }

  let backendResult;
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), timeoutMs);

  try {
    backendResult = await callBackendProfileAccountStatus(
      keycloakAccessToken,
      { signal: abortController.signal },
    );
  } catch (error) {
    if (abortController.signal.aborted) {
      console.warn(
        `Skipped backend account lifecycle check after ${timeoutMs}ms timeout.`,
      );
      return null;
    }
    console.error("Failed to load backend account lifecycle", error);
    return null;
  } finally {
    clearTimeout(timeout);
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
    accountLifecycleTimeoutMs?: number;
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
      options?.accountLifecycleTimeoutMs,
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
