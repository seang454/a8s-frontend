"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  GitBranch, 
  Globe, 
  Rocket, 
  RotateCcw, 
  Server
} from "lucide-react";
import { toast } from "sonner";

import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { MicroserviceRedeployConfirmModal } from "@/components/projects/LiveProjectDetail/MicroserviceRedeployConfirmModal";
import { ProjectLinkMetric } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { WebhookSettingsCard } from "@/components/projects/LiveProjectDetail/WebhookSettingsCard";

import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";

import { 
  getLiveMonolithProjectStatusPalette,
  fetchLiveMonolithWebhook,
  fetchLiveMicroserviceWebhook,
  redeployLiveMicroserviceProject,
  rollbackLiveMonolithRelease,
  syncLiveMonolithProject
} from "@/lib/live-project-client";
import { 
  formatDeploymentAge 
} from "@/lib/database-deployment-ui";
import { parsePositiveInteger, resolveJenkinsJobName } from "@/lib/monolith-deployment";

import type { 
  LiveMonolithProjectRecord, 
  LiveMicroserviceProjectRecord, 
  LiveMonolithProjectReleaseRecord,
  LiveMonolithWebhookRecord,
  LiveMicroserviceProjectServiceRecord
} from "@/types/live-project";

type ApplicationProjectDetailViewProps = {
  project: LiveMonolithProjectRecord | LiveMicroserviceProjectRecord;
  releases: (LiveMonolithProjectReleaseRecord | LiveMicroserviceProjectServiceRecord)[];
  kind: "monolith" | "microservices";
  projectId: string;
};

type ActiveTab = "overview" | "versions" | "webhook" | "domains" | "settings";

import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";

export function ApplicationProjectDetailView({ project, releases, kind, projectId }: ApplicationProjectDetailViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const initialTab = (searchParams.get("tab") as ActiveTab) || "overview";
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);
  
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(null);
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [redeploying, setRedeploying] = useState(false);
  const [redeployConfirmOpen, setRedeployConfirmOpen] = useState(false);

  const fetchWebhook = useCallback(async () => {
    setWebhookLoading(true);
    const result = kind === "monolith" 
      ? await fetchLiveMonolithWebhook(projectId)
      : await fetchLiveMicroserviceWebhook(projectId);
    
    if (result.ok && result.data) {
      setWebhook(result.data);
    }
    setWebhookLoading(false);
  }, [kind, projectId]);

  useEffect(() => {
    if (activeTab === "webhook") {
      void fetchWebhook();
    }
  }, [activeTab, fetchWebhook]);

  // Sync tab state with URL
  useEffect(() => {
    const tab = searchParams.get("tab") as ActiveTab;
    if (tab && tab !== activeTab) {
      setActiveTab(tab);
    }
  }, [searchParams, activeTab]);

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams);
    params.set("tab", tab);
    router.replace(`?${params.toString()}`);
  };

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
    if (kind !== "monolith") return;
    
    setRollbackReleaseId(release.id);
    const result = await rollbackLiveMonolithRelease(projectId, release.id);
    if (result.ok) {
      toast.success("Rollback initiated");
    } else {
      toast.error(result.message || "Rollback failed");
    }
    setRollbackReleaseId(null);
  };

  const handleRedeploy = async () => {
    if (redeploying) {
      return;
    }

    setRedeploying(true);
    const result = kind === "monolith"
      ? await syncLiveMonolithProject(projectId)
      : await redeployLiveMicroserviceProject(projectId);

    if (result.ok) {
      toast.success("Redeploy queued");
      if (kind === "microservices" && result.data?.kind === "microservices") {
        const redeployedProject = result.data.project as LiveMicroserviceProjectRecord;
        const queueItemId = parsePositiveInteger(redeployedProject.queueItemId);
        const jenkinsJobName = resolveJenkinsJobName(redeployedProject.jenkinsJobName);

        if (queueItemId) {
          const nextUrl = new URL("/project/new/deploy", window.location.origin);
          nextUrl.searchParams.set("architecture", "microservices");
          nextUrl.searchParams.set("projectId", redeployedProject.id);
          nextUrl.searchParams.set("projectName", redeployedProject.name);
          nextUrl.searchParams.set("queueItemId", String(queueItemId));
          nextUrl.searchParams.set("jenkinsJobName", jenkinsJobName);
          router.push(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
          setRedeploying(false);
          return;
        }
      }

      router.refresh();
    } else {
      toast.error(result.message || "Redeploy failed");
    }

    setRedeploying(false);
  };

  const handleRedeployClick = () => {
    if (kind === "microservices") {
      setRedeployConfirmOpen(true);
      return;
    }

    void handleRedeploy();
  };

  const statusPalette = getLiveMonolithProjectStatusPalette(project.status);
  const publicEntries = kind === "microservices" 
    ? (project as LiveMicroserviceProjectRecord).publicUrls || [] 
    : (project.deployUrl ? [{ serviceName: project.name, url: project.deployUrl, primary: true, serviceType: "Application" }] : []);

  return (
    <div className="grid gap-6 w-full">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.name}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel="Overview"
      />
      <ProjectHeroHeader
        title={project.name}
        subtitle={kind === "monolith" ? "Monolith Application" : "Microservices Workspace"}
        status={statusPalette}
        logoSrc={null}
        onRemove={() => setRemovalModalOpen(true)}
      />

      <div className="flex items-center gap-6 border-b border-(--dashboard-border) mb-2 overflow-x-auto whitespace-nowrap">
        {(["overview", "versions", "webhook", "domains", "settings"] as ActiveTab[]).map((tab) => (
          <button 
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`pb-3 text-sm font-medium capitalize transition-colors border-b-2 ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {tab}
          </button>
        ))}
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
              value={(project as any).branch || "main"} 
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
                 <h3 className="type-body-strong mb-4">{kind === "monolith" ? "Latest Deployment" : "Workspace Services"}</h3>
                 <div className="grid gap-3">
                    {kind === "monolith" ? (
                      (releases as LiveMonolithProjectReleaseRecord[]).slice(0, 3).map((release) => (
                        <ReleaseRow 
                          key={release.id} 
                          release={release} 
                          currentReleaseId={(project as LiveMonolithProjectRecord).currentReleaseId}
                          rollbackReleaseId={rollbackReleaseId}
                          onRollback={handleRollback}
                        />
                      ))
                    ) : (
                      (releases as LiveMicroserviceProjectServiceRecord[]).map((service) => (
                        <div key={service.id} className="flex items-center justify-between p-3 rounded-lg border border-(--dashboard-border) bg-panel-soft/50">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold">{service.name}</span>
                            <span className="text-xs text-muted-foreground">{service.serviceType || "internal"} · {service.framework || "Ready"}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${service.exposePublic ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                            {service.exposePublic ? "Public" : "Internal"}
                          </span>
                        </div>
                      ))
                    )}
                 </div>
               </div>
               <PublicEndpointsCard 
                 entries={publicEntries} 
                 copiedField={copiedField} 
                 onCopy={handleCopy} 
               />
            </div>

            <div className="grid gap-4 content-start">
               <button 
                 onClick={handleRedeployClick}
                 disabled={redeploying}
                 className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity font-medium"
               >
                 <Rocket className="w-4 h-4" />
                 {redeploying ? "Redeploying..." : "Redeploy"}
               </button>
               <button 
                 onClick={() => handleTabChange("versions")}
                 className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-(--dashboard-border) bg-panel hover:bg-muted/50 transition-colors font-medium"
               >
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
            {kind === "monolith" ? (
              (releases as LiveMonolithProjectReleaseRecord[]).map((release) => (
                <ReleaseRow 
                  key={release.id} 
                  release={release} 
                  currentReleaseId={(project as LiveMonolithProjectRecord).currentReleaseId}
                  rollbackReleaseId={rollbackReleaseId}
                  onRollback={handleRollback}
                />
              ))
            ) : (
              <p className="text-muted-foreground text-sm py-4">Versions are managed per-service in microservices workspaces.</p>
            )}
          </div>
        </div>
      )}

      {activeTab === "webhook" && (
        <div className="grid gap-6">
          <WebhookSettingsCard 
            projectId={projectId}
            projectName={project.name}
            webhook={webhook}
            autoDeployEnabled={project.autoDeployEnabled}
            autoDeployBranch={(project as any).branch || "main"}
            autoDeployTrigger={(project as any).autoDeployTrigger || "BRANCH"}
            releaseTagPattern={(project as any).releaseTagPattern || ""}
            onRefresh={fetchWebhook}
          />
        </div>
      )}

      {activeTab === "domains" && (
        <ProjectDomainsSection 
          projectId={projectId}
          databaseDeployments={[]}
          monolithDetail={kind === "monolith" ? { project: project as LiveMonolithProjectRecord, releases: releases as LiveMonolithProjectReleaseRecord[] } : null}
          microserviceProject={kind === "microservices" ? project as LiveMicroserviceProjectRecord : null}
        />
      )}

      {activeTab === "settings" && (
        <ProjectSettingsSection 
          projectId={projectId}
          projectName={project.name}
          databaseDeployments={[]}
          monolithDetail={kind === "monolith" ? { project: project as LiveMonolithProjectRecord, releases: releases as LiveMonolithProjectReleaseRecord[] } : null}
          microserviceProject={kind === "microservices" ? project as LiveMicroserviceProjectRecord : null}
        />
      )}

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description="This will remove the application from your workspace and stop all running instances."
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={() => {
            setRemovalModalOpen(false);
            // Delete logic would go here
          }}
        />
      )}

      {kind === "microservices" && (
        <MicroserviceRedeployConfirmModal
          open={redeployConfirmOpen}
          projectName={project.name}
          namespace={(project as LiveMicroserviceProjectRecord).workspaceNamespace}
          loading={redeploying}
          onCancel={() => {
            if (!redeploying) {
              setRedeployConfirmOpen(false);
            }
          }}
          onConfirm={() => {
            setRedeployConfirmOpen(false);
            void handleRedeploy();
          }}
        />
      )}
    </div>
  );
}
