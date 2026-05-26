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
type KeycloakBrokerProviderHint = "github" | "gitlab";
const authStoragePrefixes = [
  "better-auth",
  `${repoProviderPreferenceStorageKey}:auto-connect:`,
  `${repoProviderPreferenceStorageKey}:monolith-auto-connect:`,
  "a8s.namespacePods:",
  "a8s.cache.projects",
];
const authStorageKeys = [
  repoProviderPreferenceStorageKey,
  repositoryPanelCacheStorageKey,
  monolithImportCacheStorageKey,
  "a8s.workspaceNamespace",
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

function buildKeycloakLoginProxyUrl(
  redirectTo: string,
  providerHint?: KeycloakBrokerProviderHint | null,
) {
  const loginUrl = new URL("/api/auth/keycloak/login", window.location.origin);
  loginUrl.searchParams.set("redirectTo", redirectTo);

  if (providerHint) {
    loginUrl.searchParams.set("providerHint", providerHint);
  }

  return loginUrl;
}

function buildKeycloakLogoutProxyUrl(redirectTo: string) {
  const logoutUrl = new URL("/api/auth/keycloak/logout", window.location.origin);
  logoutUrl.searchParams.set("redirectTo", redirectTo);
  return logoutUrl;
}

export async function prepareKeycloakLogoutProxy(redirectTo: string) {
  if (typeof window === "undefined") {
    return "/api/auth/keycloak/logout";
  }

  const logoutUrl = buildKeycloakLogoutProxyUrl(redirectTo);
  const prepareLogoutUrl = new URL(logoutUrl.toString());
  prepareLogoutUrl.searchParams.set("mode", "prepare");

  try {
    await fetch(prepareLogoutUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      credentials: "include",
    });
  } catch {
    // Fall back to the same-origin logout route even when the prepare step fails.
  }

  return logoutUrl.toString();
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

export async function signInWithKeycloak(
  callbackURL = "/dashboard",
  providerHint?: KeycloakBrokerProviderHint | null,
) {
  const safeRedirectPath = resolveSignInRedirectPath(callbackURL);

  if (typeof window === "undefined") {
    return;
  }

  const loginUrl = buildKeycloakLoginProxyUrl(
    safeRedirectPath,
    providerHint,
  );

  window.location.assign(loginUrl.toString());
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

    const logoutTarget = await prepareKeycloakLogoutProxy(safeRedirectPath);

    try {
      await authClient.signOut();
    } catch (error) {
      console.error("Failed to clear Better Auth session during sign out", error);
    }

    window.location.replace(logoutTarget);
  }
}
