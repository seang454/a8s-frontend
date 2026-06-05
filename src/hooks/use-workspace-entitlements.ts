"use client";

import useSWR from "swr";
import {
  fetchWorkspaceEntitlements,
  type WorkspaceEntitlements,
} from "@/lib/workspace-entitlements-client";

export function useWorkspaceEntitlements() {
  const { data, error, isLoading, mutate } = useSWR<WorkspaceEntitlements>(
    "/api/workspaces/entitlements",
    fetchWorkspaceEntitlements,
    {
      revalidateOnFocus: false,
    },
  );

  return {
    data: data ?? null,
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    refresh: mutate,
  };
}
