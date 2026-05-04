"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";

import { RouteLoader } from "@/components/loading/RouteLoader";
import { DatabaseProjectDetailView } from "@/components/projects/LiveProjectDetail/DatabaseProjectDetailView";
import { ClusterProjectDetailView } from "@/components/projects/LiveProjectDetail/ClusterProjectDetailView";
import { ApplicationProjectDetailView } from "@/components/projects/LiveProjectDetail/ApplicationProjectDetailView";

import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import { groupDeploymentsByProject, toProjectSlug } from "@/lib/database-deployment-ui";
import { 
  selectDatabaseDeployments, 
  selectDatabaseDeploymentsLoading 
} from "@/store/selectors/database-deployments-selectors";
import { 
  selectClusterDeployments, 
  selectClusterDeploymentsLoading 
} from "@/store/selectors/cluster-deployments-selectors";
import { loadDatabaseDeployments } from "@/store/slices/database-deployments-slice";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";

import type { LiveApplicationProjectDetailRecord } from "@/types/live-project";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  
  const deployments = useAppSelector(selectDatabaseDeployments);
  const dbLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const clusterDeployments = useAppSelector(selectClusterDeployments);
  const clusterLoading = useAppSelector(selectClusterDeploymentsLoading);

  const [appDetail, setAppDetail] = useState<LiveApplicationProjectDetailRecord | null>(null);
  const [appLoading, setAppLoading] = useState(false);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments(false));
    void dispatch(loadClusterDeployments(false));
  }, [dispatch]);

  useEffect(() => {
    if (uuidPattern.test(projectId)) {
      setAppLoading(true);
      fetchLiveApplicationProjectDetail(projectId).then(res => {
        if (res.ok && res.data) {
          setAppDetail(res.data);
        }
        setAppLoading(false);
      });
    }
  }, [projectId]);

  const databaseProject = useMemo(
    () => groupDeploymentsByProject(deployments).find(d => d.id === projectId || toProjectSlug(d.projectName) === projectId),
    [deployments, projectId]
  );

  const clusterProject = useMemo(
    () => clusterDeployments.find(c => c.clusterId === projectId || toProjectSlug(c.name) === projectId),
    [clusterDeployments, projectId]
  );

  const isLoading = dbLoading || clusterLoading || appLoading;

  if (isLoading && !databaseProject && !clusterProject && !appDetail) {
    return <RouteLoader />;
  }

  if (databaseProject) {
    return <DatabaseProjectDetailView project={databaseProject} projectId={projectId} />;
  }

  if (clusterProject) {
    return <ClusterProjectDetailView project={clusterProject} projectId={projectId} />;
  }

  if (appDetail) {
    const releases = appDetail.kind === "monolith" ? appDetail.releases : appDetail.project.services;
    
    return (
      <ApplicationProjectDetailView 
        project={appDetail.project} 
        releases={releases} 
        kind={appDetail.kind as any} 
        projectId={projectId} 
      />
    );
  }


  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center px-4">
      <h2 className="text-xl font-semibold mb-2">Project not found</h2>
      <p className="text-muted-foreground mb-6">We couldn't find the project you're looking for. It might have been deleted or you may not have access.</p>
      <button 
        onClick={() => router.push("/dashboard")}
        className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
      >
        Back to Dashboard
      </button>
    </div>
  );
}
