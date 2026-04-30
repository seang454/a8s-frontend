import type { RepoProvider } from "@/data/deployments/deployment-types";
import type { RepositoryProviderPreferenceResponse } from "@/types/gitIntegration";

export const repositoryProviderPreferenceStorageKey =
  "a8s-preferred-repo-provider";

export function readStoredRepositoryProviderPreference() {
  if (typeof window === "undefined") {
    return null;
  }

  const storedProvider = window.localStorage.getItem(
    repositoryProviderPreferenceStorageKey,
  );

  return storedProvider === "github" || storedProvider === "gitlab"
    ? storedProvider
    : null;
}

export function persistRepositoryProviderPreference(provider: RepoProvider) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(repositoryProviderPreferenceStorageKey, provider);
}

export async function fetchRepositoryProviderPreference() {
  const response = await fetch("/api/auth/session/repository-provider", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    return null;
  }

  const payload =
    (await response.json().catch(() => null)) as RepositoryProviderPreferenceResponse | null;

  if (!payload) {
    return null;
  }

  const preferredProvider =
    payload.preferredProvider === "github" || payload.preferredProvider === "gitlab"
      ? payload.preferredProvider
      : null;
  const brokeredProvider =
    payload.brokeredProvider === "github" || payload.brokeredProvider === "gitlab"
      ? payload.brokeredProvider
      : null;
  const linkedProviders = Array.isArray(payload.linkedProviders)
    ? payload.linkedProviders.filter(
      (provider): provider is RepoProvider =>
        provider === "github" || provider === "gitlab",
    )
    : [];

  return {
    preferredProvider,
    brokeredProvider,
    linkedProviders,
  };
}
