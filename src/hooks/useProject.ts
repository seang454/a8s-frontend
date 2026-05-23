import useSWR from "swr";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { loadDatabaseDeployments } from "@/store/slices/database-deployments-slice";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";
import { useAppSelector } from "@/hooks/useAppSelector";
import { selectDatabaseDeployments } from "@/store/selectors/database-deployments-selectors";
import { selectClusterDeployments } from "@/store/selectors/cluster-deployments-selectors";
import { resolveWorkspaceNamespace } from "@/lib/workspace-namespace-client";

type UseProjectOptions = {
  loadApplicationDetail?: boolean;
};

export function useProject(projectId: string, options: UseProjectOptions = {}) {
  const loadApplicationDetail = options.loadApplicationDetail ?? true;
  const dispatch = useAppDispatch();
  const databaseDeployments = useAppSelector(selectDatabaseDeployments);
  const clusterDeployments = useAppSelector(selectClusterDeployments);

  // Fetch application project detail via SWR
  const { 
    data: applicationDetail, 
    error: applicationError, 
    isLoading: applicationLoading,
    mutate: mutateApplication
  } = useSWR(
    projectId && loadApplicationDetail
      ? [`/api/live-project/detail`, projectId]
      : null,
    async ([, id]) => {
      const result = await fetchLiveApplicationProjectDetail(id as string);
      if (!result.ok) throw new Error(result.message || "Failed to fetch project detail");
      return result.data;
    },
    {
      refreshInterval: 15000, // 15s standard refresh
      revalidateOnFocus: true,
      dedupingInterval: 5000,
    }
  );

  // For database and cluster deployments, we still use Redux because they are global.
  // However, we can use SWR to trigger their refresh logic efficiently.
  const { 
    mutate: mutateDeployments 
  } = useSWR(
    "deployments-sync",
    async () => {
      const namespace = await resolveWorkspaceNamespace("default");

      await Promise.all([
        dispatch(loadDatabaseDeployments(true)),
        dispatch(loadClusterDeployments(true, namespace))
      ]);
      return true;
    },
    {
      refreshInterval: (databaseDeployments.some(d => d.status !== "READY") || clusterDeployments.some(c => c.status !== "READY")) 
        ? 3000 
        : 30000,
      revalidateOnFocus: true
    }
  );

  return {
    applicationDetail,
    applicationError: applicationError?.message || null,
    applicationLoading,
    mutate: () => {
      mutateApplication();
      mutateDeployments();
    }
  };
}
