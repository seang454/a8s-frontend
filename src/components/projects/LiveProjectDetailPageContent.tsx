"use client";

import { useRouter } from "next/navigation";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { DatabaseProjectDetailView } from "@/components/projects/LiveProjectDetail/DatabaseProjectDetailView";
import { ClusterProjectDetailView } from "@/components/projects/LiveProjectDetail/ClusterProjectDetailView";
import { ApplicationProjectDetailView } from "@/components/projects/LiveProjectDetail/ApplicationProjectDetailView";
import { useProjectWorkspaceData } from "@/components/projects/workspace/useProjectWorkspaceData";
import { AlertCircle, FileQuestion, ArrowLeft } from "lucide-react";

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
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        <div className="max-w-md w-full p-8 rounded-2xl border border-border bg-card shadow-sm flex flex-col items-center text-center gap-6">
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
            <FileQuestion className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight">Project not found</h2>
            <p className="text-base text-muted-foreground">The project you are looking for does not exist or has been removed.</p>
          </div>
          <button 
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium transition-colors hover:bg-primary/90 mt-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (error && !loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        <div className="max-w-md w-full p-8 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/10 flex flex-col items-center text-center gap-6">
          <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-red-700 dark:text-red-400">Error loading project</h2>
            <p className="text-base text-red-600/80 dark:text-red-400/80">{error}</p>
          </div>
          <button 
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 text-white font-medium transition-colors hover:bg-red-700 mt-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return <RouteLoader />;
}
