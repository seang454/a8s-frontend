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
        <div className="a8s-glass-card rounded-[24px] max-w-md w-full p-8 flex flex-col items-center text-center gap-6">
          <div className="a8s-glass-tray h-16 w-16 rounded-full flex items-center justify-center text-[var(--app-text-muted)]">
            <FileQuestion className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--app-text)]">Project not found</h2>
            <p className="text-base text-[var(--app-text-muted)]">The project you are looking for does not exist or has been removed.</p>
          </div>
          <button 
            onClick={() => router.push("/dashboard")}
            className="a8s-btn-primary flex items-center gap-2 px-6 py-2.5 mt-2"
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
        <div className="a8s-glass-card rounded-[24px] max-w-md w-full p-8 flex flex-col items-center text-center gap-6" style={{ borderColor: "rgb(239 68 68 / 0.28)" }}>
          <div className="h-16 w-16 rounded-full bg-red-500/12 border border-red-500/25 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-red-700 dark:text-red-400">Error loading project</h2>
            <p className="text-base text-red-600/85 dark:text-red-400/85">{error}</p>
          </div>
          <button 
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 px-6 py-2.5 rounded-[14px] bg-gradient-to-b from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold shadow-sm transition-all mt-2 cursor-pointer"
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
