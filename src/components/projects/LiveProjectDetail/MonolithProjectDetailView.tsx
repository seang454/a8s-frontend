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
import { ProjectLinkMetric } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { WebhookSettingsCard } from "@/components/projects/LiveProjectDetail/WebhookSettingsCard";
import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { MonolithBenchmarkView } from "@/components/projects/LiveProjectDetail/MonolithBenchmarkView";
import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";

import { 
  getLiveMonolithProjectStatusPalette,
  fetchLiveMonolithWebhook,
  deleteLiveApplicationProject,
  redeployLiveMonolithProject,
  rollbackLiveMonolithRelease,
} from "@/lib/live-project-client";
import { 
  formatDeploymentAge 
} from "@/lib/database-deployment-ui";
import {
  parsePositiveInteger,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";

import type { 
  LiveMonolithProjectRecord, 
  LiveMonolithProjectReleaseRecord,
  LiveMonolithWebhookRecord,
} from "@/types/live-project";

type MonolithProjectDetailViewProps = {
  project: LiveMonolithProjectRecord;
  releases: LiveMonolithProjectReleaseRecord[];
  projectId: string;
};

type ActiveTab = "overview" | "versions" | "webhook" | "domains" | "settings" | "benchmark";

function resolveActiveTab(value: string | null): ActiveTab {
  return (
    value === "overview"
    || value === "versions"
    || value === "webhook"
    || value === "domains"
    || value === "settings"
    || value === "benchmark"
  )
    ? value
    : "overview";
}

export function MonolithProjectDetailView({ 
  project, 
  releases, 
  projectId 
}: MonolithProjectDetailViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = resolveActiveTab(searchParams.get("tab"));
  
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(null);
  const [redeploying, setRedeploying] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);

  useWebSocketNotifications((notification) => {
    if (
      notification.type === "DEPLOYMENT_READY" || 
      notification.type === "DEPLOYMENT_FAILED"
    ) {
      const data = notification.data || {};
      if (
        data.projectId === projectId || 
        data.projectName === project.name || 
        data.deploymentId === projectId
      ) {
        router.refresh();
      }
    }
  });

  const fetchWebhook = useCallback(async () => {
    const result = await fetchLiveMonolithWebhook(projectId);
    if (result.ok && result.data) {
      setWebhook(result.data);
    }
  }, [projectId]);

  useEffect(() => {
    if (activeTab !== "webhook" || webhook) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void fetchWebhook();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [activeTab, fetchWebhook, webhook]);

  const tabLabels: Record<ActiveTab, string> = {
    overview: "Overview",
    versions: "Versions",
    webhook: "Webhook",
    domains: "Domains",
    settings: "Settings",
    benchmark: "Testing Kit",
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
    setRollbackReleaseId(release.id);
    const result = await rollbackLiveMonolithRelease(projectId, release.id);
    if (result.ok) {
      const queueItemId = parsePositiveInteger(result.data?.queueItemId);
      const jenkinsJobName = resolveJenkinsJobName(
        typeof result.data?.jenkinsJobName === "string"
          ? result.data.jenkinsJobName
          : null,
      );
      const queueText = queueItemId ? ` Queue #${queueItemId} on ${jenkinsJobName}.` : "";
      toast.success(`Rollback queued.${queueText}`);
      router.refresh();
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
    const result = await redeployLiveMonolithProject(projectId);

    if (result.ok) {
      const queueItemId = parsePositiveInteger(result.data?.queueItemId);
      const jenkinsJobName = resolveJenkinsJobName(
        typeof result.data?.jenkinsJobName === "string"
          ? result.data.jenkinsJobName
          : null,
      );
      const queueText = queueItemId ? ` Queue #${queueItemId} on ${jenkinsJobName}.` : "";
      toast.success(`Redeploy queued.${queueText}`);

      if (queueItemId) {
        router.push(`/project/${projectId}/logs`);
        setRedeploying(false);
        return;
      }

      router.refresh();
    } else {
      toast.error(result.message || "Redeploy failed");
    }

    setRedeploying(false);
  };

  const handleRemoveProject = async () => {
    if (removingProject) {
      return;
    }

    setRemovingProject(true);
    const result = await deleteLiveApplicationProject(projectId);

    if (result.ok) {
      toast.success("Project removed.");
      setRemovalModalOpen(false);
      router.replace("/project");
      return;
    }

    toast.error(result.message || "Could not remove the project.");
    setRemovingProject(false);
  };

  const statusPalette = getLiveMonolithProjectStatusPalette(project.status);
  const publicEntries = project.deployUrl 
    ? [{ serviceName: project.name, url: project.deployUrl, primary: true, serviceType: "Application" }] 
    : [];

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
        subtitle="Monolith Application"
        status={statusPalette}
        logoSrc={null}
        onRemove={() => setRemovalModalOpen(true)}
        alias={project.alias}
        operatorNote={project.operatorNote}
        maintenanceMode={project.maintenanceMode}
      />

      {/* Tab Navigation Bar */}
      <div className="flex items-center gap-2 border-b border-(--dashboard-border) pb-px overflow-x-auto">
        {(Object.keys(tabLabels) as ActiveTab[]).map((tabKey) => (
          <button
            key={tabKey}
            onClick={() => handleTabChange(tabKey)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tabKey
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-(--dashboard-border)"
            }`}
            style={{ background: "transparent", borderTop: "none", borderLeft: "none", borderRight: "none" }}
          >
            {tabLabels[tabKey]}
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
                     Latest Deployment
                   </h3>
                 </div>
                 <div className="grid gap-0">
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
                 status={project.status}
               />
            </div>

            <div className="grid gap-4 content-start">
               <button 
                 onClick={handleRedeploy}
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
                 onClick={() => handleTabChange("versions")}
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
            {releases.length > 0 && (
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted)", fontSize: 12 }}
              >
                Select a version below to rollback
              </span>
            )}
          </div>
          <div className="grid gap-0">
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

      {activeTab === "webhook" && (
        <div style={{ width: "100%" }}>
          <WebhookSettingsCard 
            key={[
              projectId,
              webhook?.autoDeployTrigger || project.autoDeployTrigger || "BRANCH",
              webhook?.branch || project.branch || "main",
              webhook?.releaseTagPattern || project.releaseTagPattern || "",
              String(webhook?.autoDeployEnabled ?? project.autoDeployEnabled),
            ].join(":")}
            kind="monolith"
            projectId={projectId}
            projectName={project.name}
            webhook={webhook}
            autoDeployEnabled={project.autoDeployEnabled}
            autoDeployBranch={project.branch || "main"}
            autoDeployTrigger={project.autoDeployTrigger || "BRANCH"}
            releaseTagPattern={project.releaseTagPattern || ""}
            onRefresh={fetchWebhook}
          />
        </div>
      )}

      {activeTab === "domains" && (
        <ProjectDomainsSection 
          projectId={projectId}
          databaseDeployments={[]}
          monolithDetail={{ project, releases }}
          microserviceProject={null}
        />
      )}

      {activeTab === "settings" && (
        <ProjectSettingsSection 
          projectId={projectId}
          projectName={project.name}
          databaseDeployments={[]}
          monolithDetail={{ project, releases }}
          microserviceProject={null}
        />
      )}

      {activeTab === "benchmark" && (
        <MonolithBenchmarkView projectId={projectId} />
      )}

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description="This will remove the application from your workspace and stop all running instances."
          loading={removingProject}
          protectFromDelete={project.protectFromDelete}
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={handleRemoveProject}
        />
      )}
    </div>
  );
}
