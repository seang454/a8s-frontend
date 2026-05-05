"use client";

import { useEffect, useState } from "react";
import { 
  Database, 
  HardDrive, 
  ShieldCheck, 
  Settings2, 
  Globe, 
  Archive, 
  Rocket, 
  Trash2,
  MoreHorizontal,
  RotateCcw
} from "lucide-react";
import { toast } from "sonner";
import { DatabaseProjectOverviewCard } from "@/components/projects/LiveProjectDetail/DatabaseProjectOverviewCard";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { typography } from "@/styles/typography";

import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { updateClusterDeployment } from "@/lib/cluster-deployment-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { loadClusterDeployment } from "@/store/slices/cluster-deployments-slice";

type ClusterProjectDetailViewProps = {
  project: any;
  projectId: string;
};

export function ClusterProjectDetailView({ project, projectId }: ClusterProjectDetailViewProps) {
  const dispatch = useAppDispatch();
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [quickAccess, setQuickAccess] = useState<any>(null);
  const [redeploying, setRedeploying] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);

  useEffect(() => {
    const raw = window.sessionStorage.getItem(`a8s-dbcluster-success:${project.clusterId}`);
    if (raw) {
      try {
        setQuickAccess(JSON.parse(raw));
      } catch (e) {
        console.error("Failed to parse cluster success info", e);
      }
    }
  }, [project.clusterId]);

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };
  const handleRedeploy = async () => {
    if (redeploying) return;
    setRedeploying(true);
    
    const toastId = toast.loading("Initiating cluster redeploy...");
    
    const result = await updateClusterDeployment(
      project.namespace || "default",
      project.clusterId,
      {}
    );
    
    if (result.ok) {
      toast.success("Cluster redeploy initiated.", { id: toastId });
      dispatch(loadClusterDeployment(project.clusterId, { force: true }, project.namespace || "default"));
    } else {
      toast.error(result.message || "Could not redeploy cluster.", { id: toastId });
    }

    setRedeploying(false);
  };

  return (
    <div className="flex flex-col gap-8 w-full max-w-[1200px]">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.name}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel="Overview"
      />
      <DatabaseProjectOverviewCard
        projectName={project.name}
        engine={project.engine}
        status={project.status || "Unknown"}
        deploymentMode="Cluster"
        version={project.version}
        storage={project.storage}
        storageType={project.storageType}
        deployTime={project.createdAt}
        actions={
          <div className="relative">
            <button 
              onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
              className="flex items-center justify-center w-10 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {actionsMenuOpen && (
              <div 
                className="absolute right-0 top-12 w-64 p-1.5 rounded-xl border border-white/10 bg-[#0f0f0f] shadow-2xl z-50 flex flex-col gap-0.5"
                style={{ backdropFilter: "blur(20px)" }}
              >
                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    handleRedeploy();
                  }}
                  disabled={redeploying}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Rocket className="w-4 h-4" />
                  <span>Redeploy Cluster</span>
                </button>

                <div className="h-px bg-white/10 my-1" />

                <button
                  onClick={() => {
                    setActionsMenuOpen(false);
                    setRemovalModalOpen(true);
                  }}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors text-left"
                  style={{ ...typography.bodySm }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove Cluster</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-8">
          <DatabaseConnectionProfileCard 
            deployment={null}
            credentials={quickAccess ? {
              serviceHost: "Resolving via ingress...",
              servicePort: 5432, 
              databaseName: quickAccess.databaseName,
              username: quickAccess.username,
              password: quickAccess.password,
              engine: project.engine,
              releaseName: project.releaseName || "",
              namespace: project.namespace || "",
              serviceName: null,
              connectionServiceName: null,
              connectionTlsEnabled: false,
              authSecretName: null
            } : null} 
            credentialsLoading={false} 
          />
        </div>

        <div className="flex flex-col gap-8">
          <PublicEndpointsCard 
            entries={project.publicUrls || []} 
            copiedField={copiedField} 
            onCopy={handleCopy} 
          />

          <div className="p-5 rounded-xl border border-white/10 bg-white/5">
            <h3 className="m-0 mb-3 flex items-center gap-2" style={{ ...typography.bodyStrong, fontSize: 16 }}>
              <Settings2 className="w-4 h-4" />
              Cluster Management
            </h3>
            <p className="m-0 mb-5 opacity-60" style={{ ...typography.bodySm }}>

              Database clusters are managed via GitOps. Status updates are reconciled in real-time.
            </p>
            <button 
              onClick={handleRedeploy}
              disabled={redeploying}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Rocket className="w-4 h-4" />
              <span className="text-sm font-medium">Push Config Sync</span>
            </button>
          </div>
        </div>
      </div>

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description="This will permanently delete your database cluster. This action cannot be undone."
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={() => {
            setRemovalModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
