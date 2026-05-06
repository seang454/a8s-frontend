"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Pencil,
  GitBranch, 
  Globe, 
  Rocket, 
  RotateCcw, 
  Server
} from "lucide-react";
import { toast } from "sonner";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { MicroserviceCanvasPageContent } from "@/components/projects/MicroserviceCanvasPageContent";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { MicroserviceRedeployConfirmModal } from "@/components/projects/LiveProjectDetail/MicroserviceRedeployConfirmModal";
import { MicroserviceRollbackModal } from "@/components/projects/LiveProjectDetail/MicroserviceRollbackModal";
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
  rollbackLiveMicroserviceProject,
  rollbackLiveMonolithRelease,
  syncLiveMonolithProject,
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

type ActiveTab = "overview" | "versions" | "architecture" | "webhook" | "domains" | "settings";

import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";

function resolveActiveTab(value: string | null): ActiveTab {
  if (value === "canvas") {
    return "architecture";
  }

  return (
    value === "overview"
    || value === "versions"
    || value === "architecture"
    || value === "webhook"
    || value === "domains"
    || value === "settings"
  )
    ? value
    : "overview";
}

export function ApplicationProjectDetailView({ project, releases, kind, projectId }: ApplicationProjectDetailViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = resolveActiveTab(searchParams.get("tab"));
  
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(null);
  const [redeploying, setRedeploying] = useState(false);
  const [redeployConfirmOpen, setRedeployConfirmOpen] = useState(false);
  const [rollbackModalOpen, setRollbackModalOpen] = useState(false);
  const [selectedRollbackSnapshotId, setSelectedRollbackSnapshotId] = useState<string | null>(null);
  const [rollbacking, setRollbacking] = useState(false);
  const monolithProject = kind === "monolith" ? (project as LiveMonolithProjectRecord) : null;
  const microserviceProject =
    kind === "microservices" ? (project as LiveMicroserviceProjectRecord) : null;

  const fetchWebhook = useCallback(async () => {
    const result = kind === "monolith" 
      ? await fetchLiveMonolithWebhook(projectId)
      : await fetchLiveMicroserviceWebhook(projectId);
    
    if (result.ok && result.data) {
      setWebhook(result.data);
    }
  }, [kind, projectId]);

  useEffect(() => {
    if (activeTab !== "webhook" || webhook) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void fetchWebhook();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [activeTab, fetchWebhook, webhook]);

  // Sync tab state with URL (already handled by resolveActiveTab above, but kept if needed for side effects)
  useEffect(() => {
    // No need to setActiveTab here as it's computed from searchParams in line 82
  }, [searchParams, activeTab]);

  const tabLabels: Record<ActiveTab, string> = {
    overview: "Overview",
    versions: "Versions",
    architecture: "Architecture",
    webhook: "Webhook",
    domains: "Domains",
    settings: "Settings",
  };

  const handleTabChange = (tab: ActiveTab) => {
    if (tab === activeTab) {
      return;
    }

    if (tab === "webhook" && !webhook) {
      void fetchWebhook();
    }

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

  const handleRollback = async (release: LiveMonolithProjectReleaseRecord) => {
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

  const handleMicroserviceRollbackClick = (snapshotId?: string | null) => {
    if (kind !== "microservices") {
      handleTabChange("versions");
      return;
    }

    if (!microserviceProject) {
      return;
    }

    if (!microserviceProject.rollbackAvailable || !microserviceProject.rollbackOptions.length) {
      toast.error(
        microserviceProject.rollbackUnavailableReason ||
          "No previous stable microservice deployment is available to roll back to.",
      );
      return;
    }

    setSelectedRollbackSnapshotId((current) => {
      if (
        current &&
        microserviceProject.rollbackOptions.some((option) => option.snapshotId === current)
      ) {
        if (
          snapshotId &&
          microserviceProject.rollbackOptions.some((option) => option.snapshotId === snapshotId)
        ) {
          return snapshotId;
        }

        return current;
      }
      return microserviceProject.rollbackOptions[0]?.snapshotId ?? null;
    });
    setRollbackModalOpen(true);
  };

  const handleMicroserviceRollbackConfirm = async () => {
    if (kind !== "microservices" || !selectedRollbackSnapshotId || rollbacking) {
      return;
    }

    if (!microserviceProject) {
      return;
    }

    setRollbacking(true);
    const result = await rollbackLiveMicroserviceProject(projectId, selectedRollbackSnapshotId);

    if (result.ok && result.data?.kind === "microservices") {
      toast.success("Rollback queued");
      const rolledBackProject = result.data.project as LiveMicroserviceProjectRecord;
      const queueItemId = parsePositiveInteger(rolledBackProject.queueItemId);
      const jenkinsJobName = resolveJenkinsJobName(rolledBackProject.jenkinsJobName);

      setRollbackModalOpen(false);

      if (queueItemId) {
        const nextUrl = new URL("/project/new/deploy", window.location.origin);
        nextUrl.searchParams.set("architecture", "microservices");
        nextUrl.searchParams.set("projectId", rolledBackProject.id);
        nextUrl.searchParams.set("projectName", rolledBackProject.name);
        nextUrl.searchParams.set("queueItemId", String(queueItemId));
        nextUrl.searchParams.set("jenkinsJobName", jenkinsJobName);
        nextUrl.searchParams.set("mode", "rollback");
        router.push(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
        setRollbacking(false);
        return;
      }

      router.refresh();
    } else {
      toast.error(result.message || "Rollback failed");
    }

    setRollbacking(false);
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
    ? microserviceProject?.publicUrls || [] 
    : (project.deployUrl ? [{ serviceName: project.name, url: project.deployUrl, primary: true, serviceType: "Application" }] : []);

  return (
    <div className="grid gap-6 w-full">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.name}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel={tabLabels[activeTab]}
      />
      <ProjectHeroHeader
        title={project.name}
        subtitle={kind === "monolith" ? "Monolith Application" : "Microservices Workspace"}
        status={statusPalette}
        logoSrc={null}
        onRemove={() => setRemovalModalOpen(true)}
      />

      <div className="flex items-center gap-6 border-b border-(--dashboard-border) mb-2 overflow-x-auto whitespace-nowrap">
        {(["overview", "versions", "architecture", "webhook", "domains", "settings"] as ActiveTab[]).map((tab) => (
          <button 
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`pb-3 text-sm font-medium capitalize transition-colors border-b-2 ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {tabLabels[tab]}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6">
          <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))" }}>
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

          <div className="grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))" }}>
            <div className="grid gap-6 content-start">
               <div
                 className="rounded-xl border overflow-hidden"
                 style={{
                   borderColor: "var(--dashboard-border)",
                   background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                 }}
               >
                 <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--dashboard-border-soft)" }}>
                   <h3 className="type-body-strong m-0" style={{ fontSize: 15 }}>
                     {kind === "monolith" ? "Latest Deployment" : "Workspace Services"}
                   </h3>
                 </div>
                 <div className="grid gap-0">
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
                        <div
                          key={service.id}
                          className="flex items-center justify-between flex-wrap gap-2"
                          style={{
                            padding: "12px 20px",
                            borderBottom: "1px solid var(--dashboard-border-soft)",
                          }}
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-bold" style={{ color: "var(--dashboard-text)" }}>{service.name}</span>
                            <span className="text-xs" style={{ color: "var(--dashboard-muted)" }}>
                              {service.serviceType || "internal"} · {service.framework || "Ready"}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase whitespace-nowrap ${service.exposePublic ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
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
                 className="flex items-center justify-center gap-2.5 px-4 font-semibold disabled:opacity-50"
                 style={{
                   height: 46,
                   borderRadius: "12px",
                   border: "none",
                   background: "linear-gradient(135deg, var(--dashboard-accent) 0%, color-mix(in srgb, var(--dashboard-accent) 85%, #000 15%) 100%)",
                   color: "#ffffff",
                   fontSize: 14,
                   cursor: redeploying ? "wait" : "pointer",
                   boxShadow: "0 2px 8px color-mix(in srgb, var(--dashboard-accent) 25%, transparent)",
                   transition: "transform 200ms ease, box-shadow 200ms ease",
                 }}
               >
                 <Rocket className="w-4 h-4" />
                 {redeploying ? "Redeploying..." : "Redeploy"}
               </button>
               <button 
                 onClick={() => handleMicroserviceRollbackClick()}
                 className="flex items-center justify-center gap-2.5 px-4 font-medium"
                 style={{
                   height: 46,
                   borderRadius: "12px",
                   border: "1px solid var(--dashboard-border)",
                   background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                   color: "var(--dashboard-text)",
                   fontSize: 14,
                   cursor: "pointer",
                   transition: "border-color 180ms ease, background 180ms ease",
                 }}
               >
                 <RotateCcw className="w-4 h-4" />
                 Rollback
               </button>
               {kind === "microservices" && (
                 <button
                   onClick={() => handleTabChange("architecture")}
                   className="flex items-center justify-center gap-2.5 px-4 font-medium"
                   style={{
                     height: 46,
                     borderRadius: "12px",
                     border: "1px solid var(--dashboard-border)",
                     background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                     color: "var(--dashboard-text)",
                     fontSize: 14,
                     cursor: "pointer",
                     transition: "border-color 180ms ease, background 180ms ease",
                   }}
                 >
                   <Pencil className="w-4 h-4" />
                   Edit Architecture
                 </button>
               )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            borderColor: "var(--dashboard-border)",
            background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
          }}
        >
          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--dashboard-border-soft)" }}
          >
            <h3 className="type-body-strong m-0" style={{ fontSize: 15 }}>Deployment History</h3>
            {kind === "monolith" && releases.length > 0 && (
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted)", fontSize: 12 }}
              >
                Select a version below to rollback
              </span>
            )}
          </div>
          <div className="grid gap-0">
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
              <div className="grid gap-4 py-1" style={{ padding: "16px 20px" }}>
                <div className="grid gap-2">
                  <p className="text-sm font-medium text-foreground">Saved rollback targets</p>
                  <p className="text-muted-foreground text-sm">
                    Rollback restores the previously saved service image tags in GitOps and lets ArgoCD sync them back into the cluster.
                  </p>
                </div>

                {microserviceProject?.rollbackOptions.length ? (
                  <div className="grid gap-3">
                    {microserviceProject.rollbackOptions.map((option) => (
                      <button
                        key={option.snapshotId}
                        type="button"
                        onClick={() => handleMicroserviceRollbackClick(option.snapshotId)}
                        className="grid gap-2 rounded-lg border border-(--dashboard-border) bg-panel-soft/50 text-left transition-colors hover:bg-primary/10"
                        style={{
                          padding: "14px 16px",
                          cursor: "pointer",
                        }}
                      >
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <span className="text-sm font-semibold">
                           {formatDetailedDeploymentTimestamp(option.createdAt)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {option.serviceVersions.length} services
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {option.serviceVersions.map((service) => (
                            <span
                              key={`${option.snapshotId}-${service.serviceName}`}
                              className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-1 text-xs"
                            >
                              {service.serviceName}
                              {service.imageTag ? ` · ${service.imageTag}` : ""}
                            </span>
                          ))}
                        </div>
                        <div className="flex justify-end">
                          <span className="text-xs font-medium text-primary">
                            Choose this version
                          </span>
                        </div>
                      </button>
                    ))}
                    <div className="flex justify-start">
                      <button
                        type="button"
                        onClick={() => handleMicroserviceRollbackClick()}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity font-medium"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Choose rollback target
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm py-2">
                    {microserviceProject?.rollbackUnavailableReason ||
                      "No previous stable microservice deployment is available to roll back to."}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "architecture" && kind === "microservices" && microserviceProject && (
        <MicroserviceCanvasPageContent
          embedded
          initialProject={microserviceProject}
          projectIdOverride={projectId}
        />
      )}

      {activeTab === "webhook" && (
        <div style={{ width: "100%" }}>
          <WebhookSettingsCard 
            projectId={projectId}
            projectName={project.name}
            webhook={webhook}
            autoDeployEnabled={project.autoDeployEnabled}
            autoDeployBranch={project.branch || "main"}
            autoDeployTrigger={monolithProject?.autoDeployTrigger || "BRANCH"}
            releaseTagPattern={monolithProject?.releaseTagPattern || ""}
            onRefresh={fetchWebhook}
          />
        </div>
      )}

      {activeTab === "domains" && (
        <ProjectDomainsSection 
          projectId={projectId}
          databaseDeployments={[]}
          monolithDetail={monolithProject ? { project: monolithProject, releases: releases as LiveMonolithProjectReleaseRecord[] } : null}
          microserviceProject={microserviceProject}
        />
      )}

      {activeTab === "settings" && (
        <ProjectSettingsSection 
          projectId={projectId}
          projectName={project.name}
          databaseDeployments={[]}
          monolithDetail={monolithProject ? { project: monolithProject, releases: releases as LiveMonolithProjectReleaseRecord[] } : null}
          microserviceProject={microserviceProject}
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
        <>
          <MicroserviceRedeployConfirmModal
            open={redeployConfirmOpen}
            projectName={project.name}
            namespace={microserviceProject?.workspaceNamespace ?? null}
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

          <MicroserviceRollbackModal
            open={rollbackModalOpen}
            projectName={project.name}
            options={microserviceProject?.rollbackOptions || []}
            selectedSnapshotId={selectedRollbackSnapshotId}
            loading={rollbacking}
            onSelect={setSelectedRollbackSnapshotId}
            onCancel={() => {
              if (!rollbacking) {
                setRollbackModalOpen(false);
              }
            }}
            onConfirm={() => {
              void handleMicroserviceRollbackConfirm();
            }}
          />
        </>
      )}
    </div>
  );
}
