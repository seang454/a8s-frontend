"use client";

import { createAuthClient } from "better-auth/react";
import { genericOAuthClient } from "better-auth/client/plugins";
import { announceAppTransition } from "@/lib/app-transition-events";

export const authClient = createAuthClient({
  plugins: [genericOAuthClient()],
});

const repoProviderPreferenceStorageKey = "a8s-preferred-repo-provider";
const repositoryPanelCacheStorageKey = "a8s-repository-panel-cache";
const monolithImportCacheStorageKey = "a8s-monolith-import-cache";
const forceFreshKeycloakLoginCookieName = "a8s_force_keycloak_login";
const keycloakIdpHintCookieName = "a8s_keycloak_idp_hint";
type KeycloakBrokerProviderHint = "github" | "gitlab";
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

export function clearClientAuthArtifacts() {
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

function buildPostLoginSyncCallbackUrl(
  redirectTo: string,
  providerHint?: KeycloakBrokerProviderHint | null,
) {
  const params = new URLSearchParams({
    redirectTo,
  });

  if (providerHint) {
    params.set("providerHint", providerHint);
  }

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

function setKeycloakProviderHint(providerHint?: KeycloakBrokerProviderHint | null) {
  if (typeof document === "undefined") {
    return;
  }

  const isSecure = window.location.protocol === "https:";
  const cookieParts = [
    `${keycloakIdpHintCookieName}=${providerHint ?? ""}`,
    "Path=/",
    providerHint ? "Max-Age=600" : "Max-Age=0",
    "SameSite=Lax",
  ];

  if (isSecure) {
    cookieParts.push("Secure");
  }

  document.cookie = cookieParts.join("; ");
}

export async function signInWithKeycloak(
  callbackURL = "/dashboard",
  providerHint?: KeycloakBrokerProviderHint | null,
) {
  const safeRedirectPath = resolveSignInRedirectPath(callbackURL);
  setKeycloakProviderHint(providerHint);

  return authClient.signIn.oauth2({
    providerId: "keycloak",
    callbackURL: buildPostLoginSyncCallbackUrl(safeRedirectPath, providerHint),
    errorCallbackURL: `/sign-in?error=oauth&redirectTo=${encodeURIComponent(
      safeRedirectPath,
    )}`,
  });
}

export async function signOutCompletely(redirectTo = "/home") {
  const safeRedirectPath = resolveLogoutRedirectPath(redirectTo);

  announceAppTransition("sign-out");
  clearClientAuthArtifacts();
  markNextKeycloakLoginAsFresh();

  if (typeof window !== "undefined") {
    try {
      await fetch("/api/auth/provider-cleanup", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Failed to clear linked provider accounts during sign out", error);
    }

    const fallbackLogoutUrl = new URL("/api/auth/keycloak/logout", window.location.origin);
    fallbackLogoutUrl.searchParams.set("redirectTo", safeRedirectPath);

    let logoutTarget = fallbackLogoutUrl.toString();

    try {
      const prepareLogoutUrl = new URL("/api/auth/keycloak/logout", window.location.origin);
      prepareLogoutUrl.searchParams.set("redirectTo", safeRedirectPath);
      prepareLogoutUrl.searchParams.set("mode", "prepare");

      const response = await fetch(prepareLogoutUrl.toString(), {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const payload = await response.json().catch(() => null);

        if (
          payload
          && typeof payload === "object"
          && "logoutUrl" in payload
          && typeof payload.logoutUrl === "string"
          && payload.logoutUrl.trim().length > 0
        ) {
          logoutTarget = payload.logoutUrl.trim();
        }
      }
    } catch {
      logoutTarget = fallbackLogoutUrl.toString();
    }

    try {
      await authClient.signOut();
    } catch (error) {
      console.error("Failed to clear Better Auth session during sign out", error);
    }

    window.location.replace(logoutTarget);
  }
}
