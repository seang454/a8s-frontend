"use client";

import { useEffect, useState } from "react";
import { 
  Database, 
  HardDrive, 
  ShieldCheck, 
  Settings2, 
  Globe,
  Archive,
  Rocket
} from "lucide-react";
import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { 
  getDatabaseDeploymentStatusPalette, 
  normalizeDatabaseEngineLabel, 
  resolveDatabaseEngineLogoSrc 
} from "@/lib/database-deployment-ui";
import { buildClusterConnectionArtifacts } from "@/lib/cluster-connection-profile";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type ClusterProjectDetailViewProps = {
  project: any;
  projectId: string;
};

export function ClusterProjectDetailView({ project, projectId }: ClusterProjectDetailViewProps) {
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [quickAccess, setQuickAccess] = useState<any>(null);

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

  const statusPalette = getDatabaseDeploymentStatusPalette("DEPLOYED");
  const publicEntries = project.publicUrls || [];


  return (
    <div className="grid gap-6 w-full">
      <ProjectHeroHeader
        title={project.name}
        subtitle={`${normalizeDatabaseEngineLabel(project.engine)} · Cluster Deployment`}
        status={statusPalette}
        logoSrc={resolveDatabaseEngineLogoSrc(project.engine)}
        onRemove={() => setRemovalModalOpen(true)}
      />


      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <ConnectionMetric 
          label="Engine" 
          value={normalizeDatabaseEngineLabel(project.engine)} 
          icon={<Database className="w-4 h-4" />} 
        />
        <ConnectionMetric 
          label="Release Name" 
          value={project.releaseName || "..."} 
          icon={<Archive className="w-4 h-4" />} 
        />
        <ConnectionMetric 
          label="Namespace" 
          value={project.namespace || "default"} 
          icon={<Globe className="w-4 h-4" />} 
        />
      </div>

      <div className="grid gap-6" style={{ gridTemplateColumns: "1fr 340px" }}>
        <div className="grid gap-6 content-start">
          <DatabaseConnectionProfileCard 
            deployment={null}
            credentials={quickAccess ? {
              serviceHost: "Resolving via ingress...",
              servicePort: 5432, // placeholder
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

          <PublicEndpointsCard 
            entries={publicEntries} 
            copiedField={copiedField} 
            onCopy={handleCopy} 
          />
        </div>

        <div className="grid gap-4 content-start">
           <div className="p-4 rounded-xl border border-(--dashboard-border) bg-panel">
             <h3 className="type-body-strong mb-2 flex items-center gap-2">
               <Settings2 className="w-4 h-4" />
               Cluster Management
             </h3>
             <p className="type-body-xs text-muted-foreground mb-4">
               Database clusters are managed via GitOps. Status updates are reconciled in real-time.
             </p>
             <button className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity">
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
