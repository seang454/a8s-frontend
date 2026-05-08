import useSWR, { mutate } from "swr";
import { fetchLiveProjects } from "@/lib/live-project-client";
import type { LiveProjectListItemRecord } from "@/types/live-project";
import { useState } from "react";

const PROJECTS_CACHE_KEY = "a8s.cache.projects";

/**
 * Fetcher for SWR that uses our existing client library
 */
const projectsFetcher = async () => {
  const result = await fetchLiveProjects();
  if (!result.ok || !result.data) {
    throw new Error(result.message || "Failed to fetch projects");
  }
  
  // Persist to localStorage for "instant" subsequent loads
  if (typeof window !== "undefined") {
    localStorage.setItem(PROJECTS_CACHE_KEY, JSON.stringify(result.data));
  }
  
  return result.data;
};

const TRANSITIONAL_STATUSES = [
  "DEPLOYING",
  "PENDING",
  "INITIALIZING",
  "STARTING",
  "BUILDING",
  "PROVISIONING"
];

export function useProjects() {
  const [initialData] = useState<LiveProjectListItemRecord[] | undefined>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(PROJECTS_CACHE_KEY);
        return cached ? JSON.parse(cached) : undefined;
      } catch {
        return undefined;
      }
    }
    return undefined;
  });

  const { data, error, isLoading, isValidating, mutate: swrMutate } = useSWR<LiveProjectListItemRecord[]>(
    "/api/projects/live",
    projectsFetcher,
    {
      fallbackData: initialData,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 5000,
      // Smart Polling: Refresh every 5s ONLY if something is in a transitional state
      refreshInterval: (data) => {
        const hasTransitional = data?.some(p => 
          TRANSITIONAL_STATUSES.includes((p.status || "").toUpperCase())
        );
        return hasTransitional ? 5000 : 0;
      }
    }
  );

  return {
    projects: data || [],
    isLoading: isLoading && !data, // Only true if we have no data (cached or fresh)
    isRefreshing: isValidating,    // True when fetching in the background
    error: error?.message || null,
    mutate: swrMutate,
  };
}

/**
 * Preloads the projects data into the SWR cache.
 * Call this when a user is likely to navigate to the dashboard soon.
 */
export function preloadProjects() {
  mutate("/api/projects/live", projectsFetcher());
}
