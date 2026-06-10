"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { MoreHorizontal, Rocket, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { MicroserviceCanvasPageContent } from "@/components/projects/MicroserviceCanvasPageContent";
import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { MicroserviceProjectOverviewCard } from "@/components/projects/LiveProjectDetail/MicroserviceProjectOverviewCard";
import { MicroserviceRedeployConfirmModal } from "@/components/projects/LiveProjectDetail/MicroserviceRedeployConfirmModal";
import { MicroserviceRollbackModal } from "@/components/projects/LiveProjectDetail/MicroserviceRollbackModal";
import { MicroserviceWebhookSettingsCard } from "@/components/projects/LiveProjectDetail/MicroserviceWebhookSettingsCard";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { MonolithBenchmarkView } from "@/components/projects/LiveProjectDetail/MonolithBenchmarkView";
import { MicroserviceJenkinsStatusBridge } from "@/components/projects/MicroserviceJenkinsStatusBridge";
import { 
  getLiveMonolithProjectStatusPalette,
  fetchLiveMicroserviceWebhook,
  deleteLiveApplicationProject,
  redeployLiveMicroserviceProject,
  rollbackLiveMicroserviceProject,
} from "@/lib/live-project-client";
import { formatDeploymentAge } from "@/lib/database-deployment-ui";
import {
  parsePositiveInteger,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";
import {
  resolveStoredMicroserviceDisplayStatus,
  subscribeMicroserviceStatusChanges,
  storeMicroserviceJenkinsContext,
} from "@/lib/microservice-jenkins-context";

import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithWebhookRecord,
  LiveMicroserviceProjectServiceRecord,
} from "@/types/live-project";

type MicroserviceProjectDetailViewProps = {
  project: LiveMicroserviceProjectRecord;
  releases: LiveMicroserviceProjectServiceRecord[];
  projectId: string;
  mutate?: () => void;
};

const ROLLBACK_TARGETS_PER_PAGE = 6;

type ActiveTab =
  | "overview"
  | "versions"
  | "architecture"
  | "webhook"
  | "domains"
  | "settings"
  | "benchmark";

function resolveActiveTab(value: string | null): ActiveTab {
  if (value === "canvas") {
    return "architecture";
  }

  return value === "overview" ||
    value === "versions" ||
    value === "architecture" ||
    value === "webhook" ||
    value === "domains" ||
    value === "settings" ||
    value === "benchmark"
    ? value
    : "overview";
}
const PENDING_STATUSES = new Set([
  "BUILDING", "DEPLOYING", "INITIALIZING", "STARTING", "PENDING", "WAITING",
]);

export function MicroserviceProjectDetailView({
  project,
  releases,
  projectId,
  mutate
}: MicroserviceProjectDetailViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = resolveActiveTab(searchParams.get("tab"));
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(
    null,
  );
  const [redeploying, setRedeploying] = useState(false);
  const [redeployConfirmOpen, setRedeployConfirmOpen] = useState(false);
  const [rollbackModalOpen, setRollbackModalOpen] = useState(false);
  const [selectedRollbackSnapshotId, setSelectedRollbackSnapshotId] = useState<
    string | null
  >(null);
  const [rollbacking, setRollbacking] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [, setStatusChangeVersion] = useState(0);
  const [versionsPagination, setVersionsPagination] = useState({
    projectId,
    page: 1,
  });

  useEffect(() => {
    return subscribeMicroserviceStatusChanges(project.id, () => {
      setStatusChangeVersion((current) => current + 1);
    });
  }, [project.id]);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);



useEffect(() => {
  const isPending = PENDING_STATUSES.has(
    (project.status || "").trim().toUpperCase()
  );

  if (!isPending) {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    return;
  }

  if (pollTimerRef.current) return; // already polling

  pollTimerRef.current = setInterval(() => {
    if (mutate) {
      mutate();
    } else {
      router.refresh();
    }
  }, 5_000);

  return () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };
}, [project.id, project.status, mutate, router]);

  const fetchWebhook = useCallback(async () => {
    const result = await fetchLiveMicroserviceWebhook(projectId);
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
    architecture: "Architecture",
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

  const handleMicroserviceRollbackClick = (snapshotId?: string | null) => {
    if (!project.rollbackAvailable || !project.rollbackOptions.length) {
      toast.error(
        project.rollbackUnavailableReason ||
          "No previous stable microservice deployment is available to roll back to.",
      );
      return;
    }

    setSelectedRollbackSnapshotId((current) => {
      if (
        current &&
        project.rollbackOptions.some((option) => option.snapshotId === current)
      ) {
        if (
          snapshotId &&
          project.rollbackOptions.some(
            (option) => option.snapshotId === snapshotId,
          )
        ) {
          return snapshotId;
        }

        return current;
      }
      return project.rollbackOptions[0]?.snapshotId ?? null;
    });
    setRollbackModalOpen(true);
  };

  const handleMicroserviceRollbackConfirm = async () => {
    if (!selectedRollbackSnapshotId || rollbacking) {
      return;
    }

    setRollbacking(true);
    const result = await rollbackLiveMicroserviceProject(
      projectId,
      selectedRollbackSnapshotId,
    );

    if (result.ok && result.data?.kind === "microservices") {
      toast.success("Rollback queued");
      const rolledBackProject = result.data
        .project as LiveMicroserviceProjectRecord;
      const queueItemId = parsePositiveInteger(rolledBackProject.queueItemId);
      const jenkinsJobName = resolveJenkinsJobName(
        rolledBackProject.jenkinsJobName,
      );

      setRollbackModalOpen(false);

      if (mutate) {
        mutate();
      }

      if (queueItemId) {
        storeMicroserviceJenkinsContext({
          projectId: rolledBackProject.id,
          jenkinsJobName,
          queueItemId,
        });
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
    const result = await redeployLiveMicroserviceProject(projectId);

    if (result.ok) {
      toast.success("Redeploy queued");
      if (result.data?.kind === "microservices") {
        const redeployedProject = result.data
          .project as LiveMicroserviceProjectRecord;
        const queueItemId = parsePositiveInteger(redeployedProject.queueItemId);
        const jenkinsJobName = resolveJenkinsJobName(
          redeployedProject.jenkinsJobName,
        );

        if (mutate) {
          mutate();
        }

        if (queueItemId) {
          storeMicroserviceJenkinsContext({
            projectId: redeployedProject.id,
            jenkinsJobName,
            queueItemId,
          });
          const nextUrl = new URL(
            "/project/new/deploy",
            window.location.origin,
          );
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

      if (mutate) {
        mutate();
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
      import("swr").then(({ mutate }) => {
        void mutate(
          (key: unknown) => Array.isArray(key) && key[0] === "/api/projects/live",
          undefined,
          { revalidate: true }
        );
      });
      toast.success("Project removed successfully.");
      setRemovalModalOpen(false);
      router.replace("/project");
      return;
    }

    toast.error(result.message || "Could not remove the project.");
    setRemovingProject(false);
  };

  const effectiveProjectStatus = resolveStoredMicroserviceDisplayStatus({
    projectId: project.id,
    status: project.status,
    deployUrl: project.deployUrl,
    readinessReady: project.readiness?.ready,
  });
  const statusPalette = getLiveMonolithProjectStatusPalette(effectiveProjectStatus);
  const publicEntries = project.publicUrls || [];
  const primaryService =
    releases.find((service) => service.primaryPublic) ??
    releases.find((service) => service.exposePublic) ??
    releases[0] ??
    null;
  const serviceSummary = project.readiness
    ? `${project.readiness.readyServices}/${project.readiness.expectedServices} services ready`
    : `${releases.length} services`;
  const rollbackSummary = project.rollbackOptions.length
    ? `Saved snapshot from ${formatDetailedDeploymentTimestamp(project.rollbackOptions[0].createdAt)}`
    : project.rollbackUnavailableReason ||
      "No stable rollback snapshot is available yet.";
  const storedVersionsPage =
    versionsPagination.projectId === project.id ? versionsPagination.page : 1;
  const totalRollbackPages = Math.max(
    1,
    Math.ceil(project.rollbackOptions.length / ROLLBACK_TARGETS_PER_PAGE),
  );
  const currentVersionsPage = Math.min(storedVersionsPage, totalRollbackPages);
  const rollbackPageStart = (currentVersionsPage - 1) * ROLLBACK_TARGETS_PER_PAGE;
  const rollbackPageEnd = rollbackPageStart + ROLLBACK_TARGETS_PER_PAGE;
  const paginatedRollbackOptions = project.rollbackOptions.slice(
    rollbackPageStart,
    rollbackPageEnd,
  );
  const rollbackResultsStart = project.rollbackOptions.length
    ? rollbackPageStart + 1
    : 0;
  const rollbackResultsEnd = Math.min(
    rollbackPageEnd,
    project.rollbackOptions.length,
  );
  const handleJenkinsTerminalState = useCallback(() => {
    if (mutate) {
      mutate();
      return;
    }

    router.refresh();
  }, [mutate, router]);

  return (
    <>
      <MicroserviceJenkinsStatusBridge
        projectId={project.id}
        status={project.status}
        queueItemId={project.queueItemId}
        jenkinsJobName={project.jenkinsJobName}
        onTerminalState={handleJenkinsTerminalState}
      />
      <div className="grid gap-6 w-full">
        <ProjectDetailHeader
          projectId={projectId}
          projectName={project.name}
          showActionButton={false}
          showBreadcrumbChevron={false}
          sectionLabel={tabLabels[activeTab]}
        />

      {activeTab === "overview" ? (
        <MicroserviceProjectOverviewCard
          projectName={project.name}
          status={effectiveProjectStatus}
          branch={project.branch || primaryService?.branch || "main"}
          deployUrl={project.deployUrl}
          readinessReady={project.readiness?.ready ?? null}
          updatedAt={project.updatedAt}
          alias={project.alias}
          operatorNote={project.operatorNote}
          framework={primaryService?.framework || null}
          version={serviceSummary}
          metaSummary={`Microservices Workspace · ${serviceSummary}`}
          actions={
            <div className="relative">
              <button
                onClick={() => setActionsMenuOpen((open) => !open)}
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
                      setRedeployConfirmOpen(true);
                    }}
                    disabled={redeploying}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>Redeploy Workspace</span>
                  </button>

                  <button
                    onClick={() => {
                      setActionsMenuOpen(false);
                      handleTabChange("versions");
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Rollback / Versions</span>
                  </button>

                  <div className="h-px bg-white/10 my-1" />

                  <button
                    onClick={() => {
                      setActionsMenuOpen(false);
                      setRemovalModalOpen(true);
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors text-left"
                  >
                    <span>Remove Project</span>
                  </button>
                </div>
              )}
            </div>
          }
        />
      ) : (
        <ProjectHeroHeader
          title={project.name}
          subtitle="Microservices Workspace"
          status={statusPalette}
          logoSrc={null}
          onRemove={() => setRemovalModalOpen(true)}
          alias={project.alias}
          operatorNote={project.operatorNote}
          maintenanceMode={project.maintenanceMode}
        />
      )}

      {activeTab === "overview" && (
        <div className="grid gap-6">
          <div
            className="grid gap-6"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",
            }}
          >
            <div className="grid gap-6 content-start">
              <div
                className="rounded-xl border overflow-hidden"
                style={{
                  borderColor: "var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                }}
              >
                <div
                  style={{
                    padding: "18px 20px 14px",
                    borderBottom: "1px solid var(--dashboard-border-soft)",
                  }}
                >
                  <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
                    Workspace Services
                  </h3>
                </div>
                <div className="grid gap-0">
                  {releases.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between flex-wrap gap-2"
                      style={{
                        padding: "12px 20px",
                        borderBottom: "1px solid var(--dashboard-border-soft)",
                      }}
                    >
                      <div className="flex flex-col min-w-0">
                        <span
                          className="text-base font-bold"
                          style={{ color: "var(--dashboard-text)" }}
                        >
                          {service.name}
                        </span>
                        <span
                          className="text-base"
                          style={{ color: "var(--dashboard-muted)" }}
                        >
                          {service.serviceType || "internal"} ·{" "}
                          {service.framework || "Ready"}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-base font-bold uppercase whitespace-nowrap ${service.exposePublic ? "bg-primary/10 text-primary" : "bg-muted text-white"}`}
                      >
                        {service.exposePublic ? "Public" : "Internal"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-6 content-start">
              {publicEntries.length ? (
                <PublicEndpointsCard
                  entries={publicEntries}
                  copiedField={copiedField}
                  onCopy={handleCopy}
                  status={effectiveProjectStatus}
                />
              ) : (
                <div
                  className="rounded-xl border overflow-hidden flex flex-col"
                  style={{
                    borderColor: "var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                  }}
                >
                  <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--dashboard-border-soft)" }}>
                    <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
                      Public Endpoints
                    </h3>
                  </div>
                  <div className="px-5 py-8 text-center" style={{ color: "var(--dashboard-muted)", fontSize: 16 }}>
                    No public endpoints have been exposed for this workspace yet.
                  </div>
                </div>
              )}

              <div
                className="rounded-xl border overflow-hidden"
                style={{
                  borderColor: "var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                }}
              >
                <div
                  style={{
                    padding: "18px 20px 14px",
                    borderBottom: "1px solid var(--dashboard-border-soft)",
                  }}
                >
                  <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
                    Deployment Health
                  </h3>
                </div>
                <div className="grid gap-4" style={{ padding: "18px 20px" }}>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-base" style={{ color: "var(--dashboard-muted)" }}>
                      Workspace status
                    </span>
                    <span className="text-base font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {statusPalette.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-base" style={{ color: "var(--dashboard-muted)" }}>
                      Ready services
                    </span>
                    <span className="text-base font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {serviceSummary}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-base" style={{ color: "var(--dashboard-muted)" }}>
                      Last updated
                    </span>
                    <span className="text-base font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {formatDeploymentAge(project.updatedAt)}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-base" style={{ color: "var(--dashboard-muted)" }}>
                      Rollback
                    </span>
                    <span
                      className="text-base font-medium text-right"
                      style={{ color: "var(--dashboard-text)", maxWidth: 260 }}
                    >
                      {rollbackSummary}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            borderColor: "var(--dashboard-border)",
            background:
              "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
          }}
        >
          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{
              padding: "18px 20px 14px",
              borderBottom: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
              Saved Rollback Targets
            </h3>
          </div>
          <div className="grid gap-4 py-1" style={{ padding: "16px 20px" }}>
            <div className="grid gap-2">
              <p className="text-base font-medium text-[--dashboard-text]">
                Saved rollback targets
              </p>
              <p className="text-muted-foreground text-base">
                Rollback restores the previously saved service image tags in
                GitOps and lets ArgoCD sync them back into the cluster.
              </p>
            </div>

            {project.rollbackOptions.length ? (
              <div className="grid gap-3">
                {paginatedRollbackOptions.map((option) => (
                  <button
                    key={option.snapshotId}
                    type="button"
                    onClick={() =>
                      handleMicroserviceRollbackClick(option.snapshotId)
                    }
                    className="grid gap-2 rounded-lg border border-(--dashboard-border) bg-panel-soft/50 text-left transition-colors hover:bg-primary/10"
                    style={{
                      padding: "14px 16px",
                      cursor: "pointer",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <span className="text-base font-semibold">
                        {formatDetailedDeploymentTimestamp(option.createdAt)}
                      </span>
                      <span className="text-base text-muted-foreground">
                        {option.serviceVersions.length} services
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {option.serviceVersions.map((service) => (
                        <span
                          key={`${option.snapshotId}-${service.serviceName}`}
                          className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-1 text-base"
                        >
                          {service.serviceName}
                          {service.imageTag ? ` · ${service.imageTag}` : ""}
                        </span>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <span className="text-base font-medium text-primary">
                        Choose this version
                      </span>
                    </div>
                  </button>
                ))}
                <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
                  <span className="text-base text-muted-foreground">
                    Showing {rollbackResultsStart}-{rollbackResultsEnd} of{" "}
                    {project.rollbackOptions.length} rollback targets
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setVersionsPagination((current) => ({
                          projectId,
                          page:
                            current.projectId === project.id
                              ? Math.max(1, current.page - 1)
                              : 1,
                        }))
                      }
                      disabled={currentVersionsPage === 1}
                      className="rounded-lg border border-(--dashboard-border) px-3 py-2 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="text-base text-muted-foreground">
                      Page {currentVersionsPage} of {totalRollbackPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setVersionsPagination((current) => ({
                          projectId,
                          page:
                            current.projectId === project.id
                              ? Math.min(totalRollbackPages, current.page + 1)
                              : Math.min(totalRollbackPages, 2),
                        }))
                      }
                      disabled={currentVersionsPage === totalRollbackPages}
                      className="rounded-lg border border-(--dashboard-border) px-3 py-2 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => handleMicroserviceRollbackClick()}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity font-medium"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Choose rollback target
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-base py-2">
                {project.rollbackUnavailableReason ||
                  "No previous stable microservice deployment is available to roll back to."}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === "architecture" && (
        <MicroserviceCanvasPageContent
          embedded
          initialProject={project}
          projectIdOverride={projectId}
        />
      )}

      {activeTab === "webhook" && (
        <div style={{ width: "100%" }}>
          <MicroserviceWebhookSettingsCard
            key={[
              projectId,
              webhook?.autoDeployTrigger || "BRANCH",
              webhook?.branch || project.branch || "main",
              webhook?.releaseTagPattern || "",
              webhook?.releaseTriggerMode || "BOTH",
              String(webhook?.autoDeployEnabled ?? project.autoDeployEnabled),
            ].join(":")}
            projectId={projectId}
            projectName={project.name}
            webhook={webhook}
            autoDeployEnabled={project.autoDeployEnabled}
            autoDeployBranch={project.branch || "main"}
            onRefresh={fetchWebhook}
          />
        </div>
      )}

      {activeTab === "domains" && (
        <ProjectDomainsSection
          projectId={projectId}
          databaseDeployments={[]}
          monolithDetail={null}
          microserviceProject={project}
        />
      )}

      {activeTab === "benchmark" && (
        <MonolithBenchmarkView projectId={projectId} />
      )}

      {activeTab === "settings" && (
        <ProjectSettingsSection
          projectId={projectId}
          projectName={project.name}
          databaseDeployments={[]}
          clusterProject={null}
          monolithDetail={null}
          microserviceProject={project}
          onSettingsSaved={mutate}
        />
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

      <MicroserviceRedeployConfirmModal
        open={redeployConfirmOpen}
        projectName={project.name}
        namespace={project.workspaceNamespace ?? null}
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
        options={project.rollbackOptions || []}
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
      </div>
    </>
  );
}
