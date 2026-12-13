"use client";

import { useCallback, useEffect, useState } from "react";
import { announceAppTransition } from "@/lib/app-transition-events";
import {
  mapFrontBffProfileToSession,
  type FrontBffProfile,
  type FrontBffSessionData,
} from "@/lib/front-bff";

const repoProviderPreferenceStorageKey = "a8s-preferred-repo-provider";
const repositoryPanelCacheStorageKey = "a8s-repository-panel-cache";
const monolithImportCacheStorageKey = "a8s-monolith-import-cache";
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

async function fetchFrontBffSession(): Promise<FrontBffSessionData | null> {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const statusRes = await fetch("/auth/is-authenticated", {
      method: "GET",
      credentials: "include",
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

    const meRes = await fetch("/auth/me", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!meRes.ok) {
      return null;
    }
    const profile = (await meRes.json().catch(() => null)) as FrontBffProfile | null;
    return mapFrontBffProfileToSession(profile);
  } catch {
    return null;
  }
}

export const authClient = {
  async getSession() {
    const data = await fetchFrontBffSession();
    return { data, error: null };
  },

  async signOut() {
    clearClientAuthArtifacts();
    if (typeof window !== "undefined") {
      submitPostLogout("/logout");
    }
  },

  useSession() {
    const [data, setData] = useState<FrontBffSessionData | null>(null);
    const [isPending, setIsPending] = useState(true);

    const refetch = useCallback(async () => {
      setIsPending(true);
      const next = await fetchFrontBffSession();
      setData(next);
      setIsPending(false);
    }, []);

    useEffect(() => {
      let active = true;
      fetchFrontBffSession().then((session) => {
        if (active) {
          setData(session);
          setIsPending(false);
        }
      });
      return () => {
        active = false;
      };
    }, []);

    return {
      data,
      isPending,
      error: null,
      refetch,
    };
  },
};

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
  const loginUrl = new URL("/oauth2/authorization/itp-frontbff", window.location.origin);
  if (redirectTo) {
    loginUrl.searchParams.set("redirectTo", redirectTo);
  }
  if (providerHint) {
    loginUrl.searchParams.set("providerHint", providerHint);
  }
  return loginUrl;
}

function buildKeycloakLogoutProxyUrl(redirectTo: string) {
  const logoutUrl = new URL("/logout", window.location.origin);
  if (redirectTo) {
    logoutUrl.searchParams.set("redirectTo", redirectTo);
  }
  return logoutUrl;
}

export async function prepareKeycloakLogoutProxy(redirectTo: string) {
  if (typeof window === "undefined") {
    return "/logout";
  }
  return buildKeycloakLogoutProxyUrl(redirectTo).toString();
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

export const signInWithIam = signInWithKeycloak;
export const buildIamLoginProxyUrl = buildKeycloakLoginProxyUrl;
export const buildIamLogoutProxyUrl = buildKeycloakLogoutProxyUrl;
export const prepareIamLogoutProxy = prepareKeycloakLogoutProxy;

function submitPostLogout(actionUrl: string) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = actionUrl;
  form.style.display = "none";
  document.body.appendChild(form);
  form.submit();
}

export async function signOutCompletely(redirectTo = "/home") {
  const safeRedirectPath = resolveLogoutRedirectPath(redirectTo);

  announceAppTransition("sign-out");
  clearClientAuthArtifacts();

  if (typeof window !== "undefined") {
    const logoutTarget = await prepareKeycloakLogoutProxy(safeRedirectPath);
    submitPostLogout(logoutTarget);
  }
}
