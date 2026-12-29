"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ExternalLink, Globe, Rocket, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MonolithProjectOverviewCard } from "@/components/projects/LiveProjectDetail/MonolithProjectOverviewCard";
import { ActionMenu } from "@/components/ui/action-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { WebhookSettingsCard } from "@/components/projects/LiveProjectDetail/WebhookSettingsCard";
import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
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
import { resolveAppStatus, useAppRuntime } from "@/lib/app-runtime";
import { MonolithRollbackConfirmModal } from "@/components/projects/LiveProjectDetail/MonolithRollbackConfirmModal";
import { AppProblemNotice } from "@/components/projects/workspace/AppProblemNotice";
import { ProblemBox } from "@/components/projects/workspace/ProblemBox";
import { useDiagnosis } from "@/lib/diagnosis";
import {
  getOnlineBuild,
  parsePositiveInteger,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";

import type { 
  LiveMonolithProjectRecord, 
  LiveMonolithProjectReleaseRecord,
  LiveMonolithWebhookRecord,
} from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type MonolithProjectDetailViewProps = {
  project: LiveMonolithProjectRecord;
  releases: LiveMonolithProjectReleaseRecord[];
  projectId: string;
  mutate?: () => void;
};

type ActiveTab = "overview" | "versions" | "webhook" | "settings" | "benchmark";

function resolveActiveTab(value: string | null): ActiveTab {
  return (
    value === "overview"
    || value === "versions"
    || value === "webhook"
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
  const { t } = useDashboardI18n();
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = resolveActiveTab(searchParams.get("tab"));
  
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(null);
  const [rollbackTarget, setRollbackTarget] = useState<LiveMonolithProjectReleaseRecord | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(null);
  const [redeploying, setRedeploying] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);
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

  const closeRollback = useCallback(() => setRollbackTarget(null), []);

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
      toast.success(translateNow("Rollback queued.{0}", [queueText]));
      setRollbackTarget(null);
      if (mutate) {
        mutate();
      }
      router.push(`/project/${projectId}/logs`);
    } else {
      toast.error(result.message || translateNow("Rollback failed"));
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
      toast.success(translateNow("Redeploy queued.{0}", [queueText]));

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
      toast.error(result.message || translateNow("Redeploy failed"));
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
      router.replace("/project");
      return;
    }

    toast.error(result.message || translateNow("Could not remove the project."));
    setRemovingProject(false);
  };
  const currentRelease =
    releases.find((r) => r.id === project.currentReleaseId) ??
    releases.find((r) => r.status?.toLowerCase() === "deployed") ??
    releases.find((r) => r.triggerType?.toUpperCase() !== "ROLLBACK" && r.url && r.url === project.deployUrl) ??
    releases[0] ??
    null;
  const resolvedCurrentReleaseId = currentRelease?.id ?? project.currentReleaseId ?? null;
  const onlineBuild =
    currentRelease && currentRelease.status?.toUpperCase() === "DEPLOYED" ? getOnlineBuild(currentRelease) : null;
  const historicalReleases = releases.filter((release) => release.id !== resolvedCurrentReleaseId);
  const versionLabel = formatReleaseVersionLabel(currentRelease);
  const { data: runtime } = useAppRuntime(projectId);
  const diagnosis = useDiagnosis(
    projectId,
    releases[0]?.status?.toUpperCase() === "FAILED" ||
      runtime?.state === "CRASHING" ||
      runtime?.state === "UPDATE_FAILING" ||
      runtime?.state === "STARTING",
  );
  const appStatus = resolveAppStatus(project.status, runtime?.state, project.updatedAt);

  const normalizedPreviewUrl = project.deployUrl ? (normalizeWebTarget(project.deployUrl) || project.deployUrl) : "";

  return (
    <div className="grid gap-6 w-full">
      {project.maintenanceMode && (
        <div className="p-3.5 rounded-xl border border-sky-500/25 bg-sky-500/10 text-sm text-sky-700 dark:text-sky-300 flex items-center gap-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-sky-500" style={{ flexShrink: 0 }} />
          <span className="text-sm">
            <strong className="mr-2 opacity-80">{t("Maintenance Mode Active:")}</strong>
            {t("This project is under active maintenance. Some operations may be suspended.")}
          </span>
        </div>
      )}

      {activeTab === "overview" && (
        <>
          {diagnosis ? (
            <ProblemBox projectId={projectId} diagnosis={diagnosis} />
          ) : (
            <AppProblemNotice projectId={projectId} runtime={runtime} linkToLog />
          )}
          <MonolithProjectOverviewCard
            projectName={project.name}
            status={appStatus}
            branch={project.branch || "master"}
            deployUrl={project.deployUrl}
            updatedAt={project.updatedAt}
            alias={project.alias}
            operatorNote={project.operatorNote}
            version={versionLabel}
            framework={project.framework}
            runtime={`${project.framework || "Monolith"} · :${project.appPort || 3000}`}
            autoDeploy={project.autoDeployEnabled}
            actions={
              <>
                {normalizedPreviewUrl ? (
                  <a
                    href={normalizedPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="a8s-btn-glass h-9 px-4 text-[13px] no-underline"
                  >
                    {t("Open Live")}
                    <ExternalLink size={13} />
                  </a>
                ) : null}
                <button
                  type="button"
                  disabled={redeploying}
                  onClick={() => void handleRedeploy()}
                  className="a8s-btn-primary h-9 px-4 text-[13px]"
                  title={t("Rebuild & deploy from the latest repository commit")}
                >
                  {redeploying ? t("Deploying...") : t("Redeploy")}
                </button>
                <ActionMenu
                  label={t("Application Actions")}
                  items={[
                    {
                      key: "versions",
                      label: t("Rollback / Versions"),
                      icon: RotateCcw,
                      onSelect: () => handleTabChange("versions"),
                    },
                    { key: "divider", separator: true },
                    {
                      key: "remove",
                      label: t("Remove Project"),
                      icon: Trash2,
                      tone: "danger",
                      onSelect: () => setRemovalModalOpen(true),
                    },
                  ]}
                />
              </>
            }
          />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <section className="a8s-glass-card overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-(--app-border) px-5 py-4">
                <h3 className="m-0 flex items-baseline gap-2 text-[15px] font-semibold text-content">
                  {t("Recent Deployments")}
                  <span className="text-[13px] font-medium tabular-nums text-muted">
                    {releases.length}
                  </span>
                </h3>
                {releases.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleTabChange("versions")}
                    className="a8s-btn-glass h-9 px-4 text-[13px]"
                  >
                    {t("View all")}
                  </button>
                ) : null}
              </div>
              {releases.length > 0 ? (
                <div className="divide-y divide-(--app-border)">
                  {releases.slice(0, 5).map((release) => (
                    <ReleaseRow
                      key={release.id}
                      release={release}
                      currentReleaseId={resolvedCurrentReleaseId}
                      rollbackReleaseId={rollbackReleaseId}
                      onRollback={setRollbackTarget}
                      minimal
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  compact
                  icon={Rocket}
                  title={t("No builds yet")}
                  description={t("No deployments yet. Click Redeploy above to build and publish your application.")}
                />
              )}
            </section>

            <section className="a8s-glass-card overflow-hidden rounded-2xl">
              <div className="aspect-[16/10] w-full border-b border-(--app-border) bg-(--app-surface-strong)">
                {project.deployUrl && project.status !== "FAILED" && !previewError ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`https://api.microlink.io/?url=${encodeURIComponent(normalizedPreviewUrl)}&screenshot=true&embed=screenshot.url&waitForTimeout=1000&waitUntil=networkidle2&viewport.width=1280&viewport.height=800`}
                    alt={t("Live Preview")}
                    className="block size-full object-cover object-top"
                    onError={() => setPreviewError(true)}
                    loading="lazy"
                  />
                ) : (
                  <EmptyState
                    className="h-full"
                    compact
                    icon={Globe}
                    title={
                      project.status === "DEPLOYING"
                        ? t("Preview will appear once deployment completes.")
                        : t("No live preview available yet.")
                    }
                    description={
                      previewError ? t("Click Open Live to view your deployed app") : undefined
                    }
                  />
                )}
              </div>
              <dl className="m-0 px-5 py-1.5 text-[13px]">
                {[
                  { label: "Repository", value: project.repoFullName || project.repoUrl || t("Managed source") },
                  ...(project.customDomain ? [{ label: t("Custom Domain"), value: project.customDomain }] : []),
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-6 border-b border-(--app-border) py-3 last:border-b-0"
                  >
                    <dt className="shrink-0 text-muted">{row.label}</dt>
                    <dd className="m-0 truncate font-medium text-content" title={row.value}>
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}

      {activeTab === "versions" && (
        <>
          <PageHeader
            title={t("Deployment History")}
            description={
              historicalReleases.length > 0
                ? t("Select a previous version below to roll back")
                : undefined
            }
            actions={
              <button
                type="button"
                disabled={redeploying}
                onClick={() => void handleRedeploy()}
                className="a8s-btn-primary h-9 px-4 text-[13px]"
              >
                {redeploying ? t("Deploying...") : t("Redeploy")}
              </button>
            }
          />
          <section className="a8s-glass-card overflow-hidden rounded-2xl">
            {releases.length > 0 ? (
              <div className="divide-y divide-(--app-border)">
                {releases.map((release) => (
                  <ReleaseRow
                    key={release.id}
                    release={release}
                    currentReleaseId={resolvedCurrentReleaseId}
                    onlineBuild={onlineBuild}
                    rollbackReleaseId={rollbackReleaseId}
                    onRollback={setRollbackTarget}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Rocket}
                title={t("No deployment versions recorded yet.")}
                description={t("Every deployment is kept here so you can roll back to it.")}
              />
            )}
          </section>
        </>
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

      <MonolithRollbackConfirmModal
        release={rollbackTarget}
        projectName={project.name}
        loading={rollbackReleaseId !== null}
        onCancel={closeRollback}
        onConfirm={(release) => void handleRollback(release)}
      />

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description={t("This will remove the application from your workspace and stop all running instances.")}
          loading={removingProject}
          protectFromDelete={project.protectFromDelete}
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={handleRemoveProject}
        />
      )}
    </div>
  );
}
