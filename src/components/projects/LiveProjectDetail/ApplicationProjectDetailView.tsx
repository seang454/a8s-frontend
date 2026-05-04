"use client";

import { useState } from "react";
import { 
  GitBranch, 
  Globe, 
  Boxes, 
  FolderGit2, 
  Rocket, 
  RotateCcw, 
  Settings2,
  Server
} from "lucide-react";
import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { ProjectLinkMetric } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { 
  getLiveMonolithProjectStatusPalette,
} from "@/lib/live-project-client";
import { 
  formatDeploymentAge 
} from "@/lib/database-deployment-ui";


type ApplicationProjectDetailViewProps = {
  project: any;
  releases: any[];
  kind: "monolith" | "microservices";
  projectId: string;
};

export function ApplicationProjectDetailView({ project, releases, kind, projectId }: ApplicationProjectDetailViewProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "versions" | "settings">("overview");
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(null);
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

  const handleRollback = async (release: any) => {
    setRollbackReleaseId(release.id);
    // Rollback logic would go here, calling an API
    setTimeout(() => setRollbackReleaseId(null), 2000);
  };

  const statusPalette = getLiveMonolithProjectStatusPalette(project.status);
  const publicEntries = kind === "microservices" 
    ? (project.publicUrls || []) 
    : (project.deployUrl ? [{ serviceName: project.name, url: project.deployUrl, primary: true, serviceType: "Application" }] : []);

  return (
    <div className="grid gap-6 w-full">
      <ProjectHeroHeader
        title={project.name}
        subtitle={kind === "monolith" ? "Monolith Application" : "Microservices Workspace"}
        status={statusPalette}
        logoSrc={null}
        onRemove={() => setRemovalModalOpen(true)}
      />


      <div className="flex items-center gap-6 border-b border-(--dashboard-border) mb-2">
        <button 
          onClick={() => setActiveTab("overview")}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 ${activeTab === "overview" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          Overview
        </button>
        <button 
          onClick={() => setActiveTab("versions")}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 ${activeTab === "versions" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          Versions
        </button>
        <button 
          onClick={() => setActiveTab("settings")}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 ${activeTab === "settings" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          Settings
        </button>
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6">
          <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
            <ProjectLinkMetric 
              label="Public Endpoint" 
              value={project.deployUrl || "Resolving..."} 
              icon={<Globe className="w-4 h-4" />} 
            />
            <ConnectionMetric 
              label="Source Branch" 
              value={project.branch || "main"} 
              icon={<GitBranch className="w-4 h-4" />} 
            />
            <ConnectionMetric 
              label="Last Updated" 
              value={formatDeploymentAge(project.updatedAt)} 
              icon={<Server className="w-4 h-4" />} 
            />
          </div>

          <div className="grid gap-6" style={{ gridTemplateColumns: "1fr 340px" }}>
            <div className="grid gap-6 content-start">
               <div className="p-5 rounded-xl border border-(--dashboard-border) bg-panel">
                 <h3 className="type-body-strong mb-4">Latest Deployment</h3>
                 <div className="grid gap-3">
                    {releases.slice(0, 3).map((release) => (
                      <ReleaseRow 
                        key={release.id} 
                        release={release} 
                        currentReleaseId={project.currentReleaseId}
                        rollbackReleaseId={rollbackReleaseId}
                        onRollback={handleRollback}
                      />
                    ))}
                 </div>
               </div>
               <PublicEndpointsCard 
                 entries={publicEntries} 
                 copiedField={copiedField} 
                 onCopy={handleCopy} 
               />
            </div>

            <div className="grid gap-4 content-start">
               <button className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity font-medium">
                 <Rocket className="w-4 h-4" />
                 Redeploy
               </button>
               <button className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-(--dashboard-border) bg-panel hover:bg-muted/50 transition-colors font-medium">
                 <RotateCcw className="w-4 h-4" />
                 Rollback
               </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div className="p-5 rounded-xl border border-(--dashboard-border) bg-panel">
          <h3 className="type-body-strong mb-4">Deployment History</h3>
          <div className="grid gap-2">
            {releases.map((release) => (
              <ReleaseRow 
                key={release.id} 
                release={release} 
                currentReleaseId={project.currentReleaseId}
                rollbackReleaseId={rollbackReleaseId}
                onRollback={handleRollback}
              />
            ))}

          </div>
        </div>
      )}

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description="This will remove the application from your workspace and stop all running instances."
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={() => {
            setRemovalModalOpen(false);
          }}
        />
      )}

    </div>
  );
}
