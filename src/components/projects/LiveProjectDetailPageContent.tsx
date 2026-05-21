"use client";

import { useRouter } from "next/navigation";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { DatabaseProjectDetailView } from "@/components/projects/LiveProjectDetail/DatabaseProjectDetailView";
import { ClusterProjectDetailView } from "@/components/projects/LiveProjectDetail/ClusterProjectDetailView";
import { ApplicationProjectDetailView } from "@/components/projects/LiveProjectDetail/ApplicationProjectDetailView";
import { useProjectWorkspaceData } from "@/components/projects/workspace/useProjectWorkspaceData";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const router = useRouter();
  
  const {
    kind,
    loading,
    error,
    notFound,
    databaseProject,
    databaseDeployments,
    clusterProject,
    monolithDetail,
    microserviceProject,
    mutate,
  } = useProjectWorkspaceData(projectId);

  if (loading && !databaseProject && !clusterProject && !monolithDetail && !microserviceProject) {
    return <RouteLoader />;
  }

  if (kind === "database" && databaseProject) {
    return (
      <DatabaseProjectDetailView
        project={databaseProject}
        projectId={projectId}
        deployments={databaseDeployments}
      />
    );
  }

  if (kind === "dbcluster" && clusterProject) {
    return <ClusterProjectDetailView project={clusterProject} projectId={projectId} />;
  }

  if (kind === "monolith" && monolithDetail) {
    return (
      <ApplicationProjectDetailView 
        project={monolithDetail.project} 
        releases={monolithDetail.releases} 
        kind="monolith" 
        projectId={projectId} 
        mutate={mutate}
      />
    );
  }

  if (kind === "microservices" && microserviceProject) {
    return (
      <ApplicationProjectDetailView 
        project={microserviceProject} 
        releases={microserviceProject.services} 
        kind="microservices" 
        projectId={projectId} 
        mutate={mutate}
      />
    );
  }

  if (notFound && !loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 gap-4">
        <h2 className="text-xl font-semibold">Project not found</h2>
        <p className="text-muted-foreground">The project you are looking for does not exist or has been removed.</p>
        <button 
          onClick={() => router.push("/dashboard")}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (error && !loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 gap-4">
        <h2 className="text-xl font-semibold text-red-500">Error loading project</h2>
        <p className="text-muted-foreground">{error}</p>
        <button 
          onClick={() => router.push("/dashboard")}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return <RouteLoader />;
}
