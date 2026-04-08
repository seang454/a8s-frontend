"use client";

import { createAuthClient } from "better-auth/react";
import { genericOAuthClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [genericOAuthClient()],
});

const repoProviderPreferenceStorageKey = "a8s-preferred-repo-provider";
const repositoryPanelCacheStorageKey = "a8s-repository-panel-cache";
const monolithImportCacheStorageKey = "a8s-monolith-import-cache";
const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";
const authStoragePrefixes = [
  "better-auth",
  `${repoProviderPreferenceStorageKey}:auto-connect:`,
  `${repoProviderPreferenceStorageKey}:monolith-auto-connect:`,
];
const authStorageKeys = [
  repoProviderPreferenceStorageKey,
  repositoryPanelCacheStorageKey,
  monolithImportCacheStorageKey,
];

function clearMatchingStorageEntries(storage: Storage | undefined) {
  if (!storage) {
    return;
  }

  for (const key of [...authStorageKeys]) {
    storage.removeItem(key);
  }

  const keysToRemove: string[] = [];

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);

    if (
      key
      && authStoragePrefixes.some((prefix) => key.startsWith(prefix))
    ) {
      keysToRemove.push(key);
    }
  }

  for (const key of keysToRemove) {
    storage.removeItem(key);
  }
}

function clearClientAuthArtifacts() {
  if (typeof window === "undefined") {
    return;
  }

  clearMatchingStorageEntries(window.localStorage);
  clearMatchingStorageEntries(window.sessionStorage);
}

function resolveLogoutRedirectPath(redirectTo: string) {
  if (!redirectTo.startsWith("/")) {
    return "/home";
  }

  return redirectTo;
}

function resolveSignInRedirectPath(redirectTo: string) {
  if (!redirectTo.startsWith("/")) {
    return "/dashboard";
  }

  return redirectTo;
}

function buildPostLoginSyncCallbackUrl(redirectTo: string) {
  const params = new URLSearchParams({
    redirectTo,
  });

  return `/api/auth/post-login-sync?${params.toString()}`;
}

function markNextKeycloakLoginAsFresh() {
  if (typeof document === "undefined") {
    return;
  }

  const isSecure = window.location.protocol === "https:";
  const cookieParts = [
    `${forceFreshKeycloakLoginCookieName}=1`,
    "Path=/",
    "Max-Age=600",
    "SameSite=Lax",
  ];

  if (isSecure) {
    cookieParts.push("Secure");
  }

  document.cookie = cookieParts.join("; ");
}

export async function signInWithKeycloak(callbackURL = "/dashboard") {
  const safeRedirectPath = resolveSignInRedirectPath(callbackURL);

  return authClient.signIn.oauth2({
    providerId: "keycloak",
    callbackURL: buildPostLoginSyncCallbackUrl(safeRedirectPath),
    errorCallbackURL: `/sign-in?error=oauth&redirectTo=${encodeURIComponent(
      safeRedirectPath,
    )}`,
  });
}

export async function signOutCompletely(redirectTo = "/home") {
  const safeRedirectPath = resolveLogoutRedirectPath(redirectTo);

  try {
    if (typeof window !== "undefined") {
      try {
        await fetch("/api/auth/provider-cleanup", {
          method: "POST",
          credentials: "include",
        });
      } catch (error) {
        console.error("Failed to clear linked provider accounts during sign out", error);
      }
    }
  } finally {
    clearClientAuthArtifacts();
    markNextKeycloakLoginAsFresh();

    if (typeof window !== "undefined") {
      const nextUrl = new URL("/sign-out", window.location.origin);
      nextUrl.searchParams.set("redirectTo", safeRedirectPath);
      window.location.replace(nextUrl.toString());
    }
  }
}
