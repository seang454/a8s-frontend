"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Globe, 
  Rocket, 
  RotateCcw,
  MoreHorizontal,
  Trash2,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { MonolithProjectOverviewCard } from "@/components/projects/LiveProjectDetail/MonolithProjectOverviewCard";
import { typography } from "@/styles/typography";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { WebhookSettingsCard } from "@/components/projects/LiveProjectDetail/WebhookSettingsCard";
import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { MonolithBenchmarkView } from "@/components/projects/LiveProjectDetail/MonolithBenchmarkView";
import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";
import { removeProjectFromCachedProjects } from "@/hooks/use-projects";
import { normalizeWebTarget } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";

import { 
  fetchLiveMonolithWebhook,
  deleteLiveApplicationProject,
  redeployLiveMonolithProject,
  rollbackLiveMonolithRelease,
} from "@/lib/live-project-client";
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
  mutate?: () => void;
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

function formatReleaseVersionLabel(
  release: LiveMonolithProjectReleaseRecord | null | undefined,
) {
  if (!release) {
    return null;
  }

  if (release.versionTag) {
    return release.versionTag;
  }

  if (release.versionName) {
    return release.versionName;
  }

  if (typeof release.versionNumber === "number") {
    return `v1.0.${release.versionNumber}`;
  }

  return release.appName;
}

export function MonolithProjectDetailView({ 
  project, 
  releases, 
  projectId,
  mutate
}: MonolithProjectDetailViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = resolveActiveTab(searchParams.get("tab"));
  
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(null);
  const [redeploying, setRedeploying] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [previewError, setPreviewError] = useState(false);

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
        if (mutate) {
          mutate();
        }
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

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setTimeout(() => {}, 2000);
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
      if (mutate) {
        mutate();
      }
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

      if (mutate) {
        mutate();
      }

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
      removeProjectFromCachedProjects(projectId);
      const queueText = result.data?.queueItemId
        ? ` Queue #${result.data.queueItemId}${result.data.jenkinsJobName ? ` on ${result.data.jenkinsJobName}` : ""}.`
        : "";
      toast.success(`${result.data?.message || "Project removal queued."}${queueText}`);
      setRemovalModalOpen(false);
      router.refresh();
      return;
    }

    toast.error(result.message || "Could not remove the project.");
    setRemovingProject(false);
  };
  const currentRelease =
    releases.find((r) => r.id === project.currentReleaseId) ??
    releases.find((r) => r.status?.toLowerCase() === "deployed") ??
    releases.find((r) => r.triggerType?.toUpperCase() !== "ROLLBACK" && r.url && r.url === project.deployUrl) ??
    releases[0] ??
    null;
  const resolvedCurrentReleaseId = currentRelease?.id ?? project.currentReleaseId ?? null;
  const historicalReleases = releases.filter((release) => release.id !== resolvedCurrentReleaseId);
  const versionLabel = formatReleaseVersionLabel(currentRelease);

  const normalizedPreviewUrl = project.deployUrl ? (normalizeWebTarget(project.deployUrl) || project.deployUrl) : "";

  return (
    <div className="grid gap-6 w-full">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.name}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel={tabLabels[activeTab]}
      />

      {project.maintenanceMode && (
        <div className="p-3 rounded-lg border border-sky-500/20 bg-sky-500/5 text-base text-sky-700 dark:text-sky-400 flex items-center gap-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-sky-500" style={{ flexShrink: 0 }} />
          <span className="text-base">
            <strong className="mr-2 opacity-80">Maintenance Mode Active:</strong>
            This project is under active maintenance. Some operations may be suspended.
          </span>
        </div>
      )}

      {activeTab !== "webhook" && (
        <MonolithProjectOverviewCard
          projectName={project.name}
          status={project.status}
          branch={project.branch || "master"}
          deployUrl={project.deployUrl}
          updatedAt={project.updatedAt}
          alias={project.alias}
          operatorNote={project.operatorNote}
          version={versionLabel}
          framework={project.framework}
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
                  className="absolute right-0 top-12 w-64 p-1.5 rounded-xl border border-white/10 bg-background shadow-2xl z-50 flex flex-col gap-0.5"
                  style={{ backdropFilter: "blur(20px)" }}
                >
                  <button
                    onClick={() => {
                      setActionsMenuOpen(false);
                      void handleRedeploy();
                    }}
                    disabled={redeploying}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
                    style={{ ...typography.bodySm }}
                  >
                    <Rocket className="w-4 h-4" />
                    <span>Redeploy Application</span>
                  </button>

                  {activeTab === "overview" && (
                    <>
                      <button
                        onClick={() => {
                          setActionsMenuOpen(false);
                          handleTabChange("versions");
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
                        style={{ ...typography.bodySm }}
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Rollback / Versions</span>
                      </button>

                      <div className="h-px bg-white/10 my-1" />
                    </>
                  )}

                  <button
                    onClick={() => {
                      setActionsMenuOpen(false);
                      setRemovalModalOpen(true);
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors text-left"
                    style={{ ...typography.bodySm }}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove Project</span>
                  </button>
                </div>
              )}
            </div>
          }
        />
      )}

      {activeTab === "overview" && (
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div
              className="rounded-xl border overflow-hidden flex flex-col"
              style={{
                borderColor: "var(--dashboard-border)",
                background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                height: "100%",
              }}
            >
              <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--dashboard-border-soft)" }}>
                <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
                  Latest Deployment
                </h3>
              </div>
              <div
                className="flex-grow overflow-y-auto overflow-x-hidden"
                style={{ maxHeight: "260px" }}
              >
                 {releases.length > 0 ? (
                   releases.slice(0, 5).map((release) => (
                     <ReleaseRow
                       key={release.id}
                       release={release}
                       currentReleaseId={resolvedCurrentReleaseId}
                       rollbackReleaseId={rollbackReleaseId}
                       onRollback={handleRollback}
                       statusOverride={release.id === resolvedCurrentReleaseId ? project.status : null}
                       minimal
                     />
                   ))
                 ) : (
                   <div className="flex flex-col items-center justify-center text-center p-8 h-full" style={{ minHeight: "160px" }}>
                     <Rocket className="w-7 h-7 opacity-30 mb-3 text-muted-foreground animate-bounce" />
                     <p style={{ ...typography.bodySm, color: "var(--dashboard-muted)", margin: 0 }}>
                       No deployments yet. Trigger a redeploy to build and deploy your project.
                     </p>
                   </div>
                 )}
              </div>
            </div>

            {/* Vercel-like Deployment Preview Card */}
            <div
              className="rounded-xl border overflow-hidden flex flex-col"
              style={{
                borderColor: "var(--dashboard-border)",
                background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                height: "100%",
              }}
            >
              <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--dashboard-border-soft)" }}>
                <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
                  Deployment Preview
                </h3>
              </div>
              <div className="p-5 flex-grow flex flex-col items-center justify-center" style={{ minHeight: "220px" }}>
                {project.deployUrl && project.status !== "FAILED" ? (
                  <div className="w-full flex flex-col gap-3">
                    {/* Mock Browser Frame */}
                    <div 
                      className="w-full rounded-lg overflow-hidden border border-white/10 shadow-lg bg-black/40 flex flex-col"
                      style={{ aspectRatio: "16/10" }}
                    >
                      {/* Browser Header */}
                      <div className="flex items-center gap-2 px-3 py-2 bg-white/5 border-b border-white/5">
                        <div className="flex gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                          <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                          <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                        </div>
                        <div 
                          className="flex-grow mx-8 px-2 py-0.5 rounded bg-white/5 text-base text-white/50 text-center truncate select-all cursor-pointer hover:bg-white/10 hover:text-white transition-colors"
                          onClick={() => handleCopy(normalizedPreviewUrl)}
                        >
                          {project.deployUrl}
                        </div>
                      </div>
                      {/* Browser Content */}
                      <div className="relative flex-grow w-full bg-zinc-950 group overflow-hidden flex items-center justify-center" style={{ minHeight: "200px" }}>
                        {!previewError ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img 
                              src={`https://api.microlink.io/?url=${encodeURIComponent(normalizedPreviewUrl)}&screenshot=true&embed=screenshot.url&waitForTimeout=1000&waitUntil=networkidle2&viewport.width=1280&viewport.height=800`}
                              alt="Web Preview"
                              className="w-full h-full object-cover object-top"
                              onError={() => setPreviewError(true)}
                              loading="lazy"
                            />
                          </>
                        ) : (
                          <div 
                            className="w-full h-full flex flex-col items-center justify-center p-6 gap-3 text-center"
                            style={{
                              background: "linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%)",
                            }}
                          >
                            <div className="p-4 rounded-full bg-white/5 border border-white/10 text-[var(--dashboard-accent)] animate-pulse">
                              <Globe size={32} />
                            </div>
                            <div className="flex flex-col gap-1">
                              <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                                {project.name}
                              </span>
                              <span style={{ ...typography.caption, color: "var(--dashboard-muted)", fontSize: 16 }}>
                                Live Preview Active
                              </span>
                            </div>
                          </div>
                        )}
                        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <a
                            href={normalizedPreviewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-black/80 hover:bg-black text-white text-base font-semibold flex items-center gap-1.5 transition-colors shadow-md border border-white/10"
                          >
                            <span>Open Live</span>
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                    <Globe className="w-8 h-8 opacity-40 mb-3" />
                    <p style={{ ...typography.bodySm, color: "var(--dashboard-muted)", margin: 0 }}>
                      {project.status === "DEPLOYING" ? "Preview will be available once deployment succeeds." : "No preview available."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div
          className="rounded-xl border overflow-hidden flex flex-col"
          style={{
            borderColor: "var(--dashboard-border)",
            background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
            minHeight: "calc(100vh - 260px)",
            maxHeight: "calc(100vh - 180px)",
          }}
        >
          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--dashboard-border-soft)" }}
          >
            <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>Deployment History</h3>
            {historicalReleases.length > 0 && (
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted)", fontSize: 16 }}
              >
                Select a previous version below to roll back
              </span>
            )}
          </div>
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {historicalReleases.length > 0 ? (
              historicalReleases.map((release) => (
                <ReleaseRow
                  key={release.id}
                  release={release}
                  currentReleaseId={resolvedCurrentReleaseId}
                  rollbackReleaseId={rollbackReleaseId}
                  onRollback={handleRollback}
                  statusOverride={release.id === resolvedCurrentReleaseId ? project.status : null}
                />
              ))
            ) : (
              <div className="px-5 py-8 text-center" style={{ color: "var(--dashboard-muted)", fontSize: 16 }}>
                No previous versions yet.
              </div>
            )}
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
          clusterProject={null}
          monolithDetail={{ project, releases }}
          microserviceProject={null}
          onSettingsSaved={mutate}
        />
      )}

      {activeTab === "benchmark" && (
        <MonolithBenchmarkView projectId={projectId} deployUrl={project.deployUrl} />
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
