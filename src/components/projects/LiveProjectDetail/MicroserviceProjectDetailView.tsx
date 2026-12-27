"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Clock,
  Cpu,
  GitBranch,
  Globe,
  Layers,
  MoreHorizontal,
  Network,
  Rocket,
  RotateCcw,
  Server,
  Trash2,
} from "lucide-react";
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
import { ProjectDeploymentsSection } from "@/components/projects/workspace/ProjectDeploymentsSection";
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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
  const { t } = useDashboardI18n();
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
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!actionsMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        actionsMenuRef.current &&
        !actionsMenuRef.current.contains(event.target as Node)
      ) {
        setActionsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActionsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [actionsMenuOpen]);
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
          translateNow("No previous stable microservice deployment is available to roll back to."),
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
      toast.success(translateNow("Rollback queued"));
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
      toast.error(result.message || translateNow("Rollback failed"));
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
      toast.success(translateNow("Redeploy queued"));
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
      import("swr").then(({ mutate }) => {
        void mutate(
          (key: unknown) => Array.isArray(key) && key[0] === "/api/projects/live",
          undefined,
          { revalidate: true }
        );
      });
      toast.success(translateNow("Project removed successfully."));
      setRemovalModalOpen(false);
      router.replace("/project");
      return;
    }

    toast.error(result.message || translateNow("Could not remove the project."));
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
      <div className="grid gap-5 w-full">
      {activeTab === "overview" ? (
        <MicroserviceProjectOverviewCard
          projectName={project.name}
          status={effectiveProjectStatus}
          branch={project.branch || primaryService?.branch || "master"}
          deployUrl={project.deployUrl || publicEntries[0]?.url || null}
          readinessReady={project.readiness?.ready ?? null}
          updatedAt={project.updatedAt}
          alias={project.alias}
          operatorNote={project.operatorNote}
          framework={primaryService?.framework || null}
          version={serviceSummary}
          metaSummary={`Microservices Workspace · ${serviceSummary}`}
          actions={
            <div ref={actionsMenuRef} className="relative">
              <button
                type="button"
                aria-label={t("Workspace actions")}
                title={t("Workspace actions")}
                onClick={() => setActionsMenuOpen((open) => !open)}
                className="a8s-btn-glass w-9 h-9 inline-flex items-center justify-center cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {actionsMenuOpen && (
                <div
                  className="a8s-pop absolute right-0 top-12 w-76 p-2 rounded-xl border border-(--dashboard-border) shadow-[var(--glass-panel-shadow)] z-50 flex flex-col gap-1"
                  style={{
                    background:
                      "color-mix(in srgb, var(--dashboard-panel) 98%, white 2%)",
                  }}
                >
                  <div className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold text-muted">
                    {t("Workspace Actions")}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      setRedeployConfirmOpen(true);
                    }}
                    disabled={redeploying}
                    className="flex items-start gap-3 px-2.5 py-2.5 rounded-full hover:bg-[var(--glass-tray-bg)] text-left transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
                      <Rocket className="w-3.5 h-3.5" />
                    </span>
                    <div className="grid gap-0.5 min-w-0">
                      <span className="text-xs font-semibold text-[var(--dashboard-text)]">
                        {t("Redeploy Workspace")}
                      </span>
                      <span className="text-[11px] leading-snug text-muted">
                        {t("Rebuild & deploy all saved services from latest commit")}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      handleTabChange("versions");
                    }}
                    className="flex items-start gap-3 px-2.5 py-2.5 rounded-full hover:bg-[var(--glass-tray-bg)] text-left transition-colors cursor-pointer"
                  >
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-500/12 text-slate-600 dark:text-slate-300">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </span>
                    <div className="grid gap-0.5 min-w-0">
                      <span className="text-xs font-semibold text-[var(--dashboard-text)]">
                        {t("Rollback / Versions")}
                      </span>
                      <span className="text-[11px] leading-snug text-muted">
                        {t("View run history, logs, or restore a previous version")}
                      </span>
                    </div>
                  </button>

                  <div className="h-px bg-[var(--app-border)] my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      setRemovalModalOpen(true);
                    }}
                    className="flex items-start gap-3 px-2.5 py-2.5 rounded-full hover:bg-rose-500/10 text-left transition-colors cursor-pointer"
                  >
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300">
                      <Trash2 className="w-3.5 h-3.5" />
                    </span>
                    <div className="grid gap-0.5 min-w-0">
                      <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                        {t("Remove Project")}
                      </span>
                      <span className="text-[11px] leading-snug text-muted">
                        {t("Permanently delete this workspace & configuration")}
                      </span>
                    </div>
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
        <div className="grid gap-5">
          {/* Quick Workspace KPI Strip */}
          <div className="a8s-stagger grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="a8s-glass-card rounded-2xl p-4 grid gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Services</span>
                <Boxes size={14} className="text-sky-700 dark:text-sky-300" />
              </div>
              <div className="text-2xl font-semibold tracking-tight" style={{ color: "var(--dashboard-text)" }}>
                {releases.length}
              </div>
              <div className="text-xs text-muted">
                {releases.filter((s) => s.exposePublic).length}{" "}{t("public ·")}{" "}
                {releases.filter((s) => !s.exposePublic).length}{" "}{t("internal")}
              </div>
            </div>

            <div className="a8s-glass-card rounded-2xl p-4 grid gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>{t("Public Endpoints")}</span>
                <Globe size={14} className="text-emerald-700 dark:text-emerald-300" />
              </div>
              <div className="text-2xl font-semibold tracking-tight" style={{ color: "var(--dashboard-text)" }}>
                {publicEntries.length}
              </div>
              <div
                className="truncate text-xs text-muted"
                title={publicEntries[0]?.url || ""}
              >
                {publicEntries[0]?.url
                  ? publicEntries[0].url.replace(/^https?:\/\//i, "")
                  : t("No public host exposed")}
              </div>
            </div>

            <div className="a8s-glass-card rounded-2xl p-4 grid gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>{t("Source Branch")}</span>
                <GitBranch size={14} className="text-soft" />
              </div>
              <div
                className="truncate font-mono text-lg font-semibold tracking-tight"
                style={{ color: "var(--dashboard-text)" }}
              >
                {project.branch || primaryService?.branch || "master"}
              </div>
              <div className="text-xs text-muted">
                {project.repoProvider || "GitHub"} · {primaryService?.framework || t("Multi-service")}
              </div>
            </div>

            <div className="a8s-glass-card rounded-2xl p-4 grid gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Namespace</span>
                <Network size={14} className="text-amber-700 dark:text-amber-300" />
              </div>
              <div
                className="truncate font-mono text-sm font-semibold tracking-tight pt-1"
                style={{ color: "var(--dashboard-text)" }}
                title={project.workspaceNamespace || t("Default")}
              >
                {project.workspaceNamespace || "ws-default"}
              </div>
              <div className="text-xs text-muted">
                {t("Updated")}{" "}{t(formatDeploymentAge(project.updatedAt))}
              </div>
            </div>
          </div>

          <div
            className="grid gap-5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(340px, 100%), 1fr))",
            }}
          >
            {/* Workspace Services Card */}
            <div className="grid gap-5 content-start">
              <div className="a8s-glass-card rounded-2xl overflow-hidden">
                <div
                  className="flex items-center justify-between gap-3 flex-wrap"
                  style={{
                    padding: "16px 20px",
                    borderBottom: "1px solid var(--app-border)",
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="a8s-glass-elevated inline-flex h-8 w-8 items-center justify-center rounded-xl text-sky-700 dark:text-sky-300">
                      <Layers size={15} />
                    </span>
                    <div className="grid gap-0.5">
                      <h3 className="m-0 text-sm font-semibold" style={{ color: "var(--dashboard-text)" }}>
                        {t("Workspace Services")}
                      </h3>
                      <span className="text-[11px] text-muted">
                        {releases.length}{" "}{t("configured microservice")}{releases.length === 1 ? "" : t("s")}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange("architecture")}
                    className="a8s-btn-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    {t("Architecture")}
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="grid gap-2.5 p-4">
                  {releases.length === 0 ? (
                    <div className="a8s-glass-subcard rounded-xl p-6 text-center text-xs text-muted">
                      {t("No services saved yet. Open the Architecture tab to add services.")}
                    </div>
                  ) : (
                    releases.map((service) => {
                      const isGateway =
                        service.exposePublic ||
                        (service.serviceType || "").toLowerCase() === "gateway";
                      const isInfra = (service.serviceType || "").toLowerCase() === "infrastructure";
                      return (
                        <div
                          key={service.id}
                          className="a8s-glass-subcard flex items-start justify-between gap-3 rounded-xl p-3.5 transition-colors hover:border-[var(--app-border-strong)]"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                                isGateway
                                  ? "border-primary/25 bg-primary/10 text-primary"
                                  : isInfra
                                    ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                    : "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                              }`}
                            >
                              {isGateway ? (
                                <Globe size={15} />
                              ) : isInfra ? (
                                <Layers size={15} />
                              ) : (
                                <Server size={15} />
                              )}
                            </span>

                            <div className="grid gap-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className="text-sm font-semibold truncate"
                                  style={{ color: "var(--dashboard-text)" }}
                                >
                                  {service.name}
                                </span>
                                {service.primaryPublic ? (
                                  <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                    {t("Primary")}
                                  </span>
                                ) : null}
                              </div>

                              <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted">
                                <span className="capitalize font-medium">
                                  {service.serviceType || t("internal")}
                                </span>
                                <span className="opacity-40">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Cpu size={11} />
                                  {service.framework || "Container"}
                                </span>
                                {service.appPort ? (
                                  <>
                                    <span className="opacity-40">·</span>
                                    <span className="font-mono">:{service.appPort}</span>
                                  </>
                                ) : null}
                                {service.branch ? (
                                  <>
                                    <span className="opacity-40">·</span>
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <GitBranch size={10} />
                                      {service.branch}
                                    </span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              service.exposePublic
                                ? "bg-primary/15 text-primary border border-primary/25"
                                : "a8s-glass-tray text-[var(--app-text-muted)]"
                            }`}
                          >
                            {service.exposePublic ? t("Public") : t("Internal")}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Public Endpoints + Deployment Health */}
            <div className="grid gap-5 content-start">
              {publicEntries.length ? (
                <PublicEndpointsCard
                  entries={publicEntries}
                  copiedField={copiedField}
                  onCopy={handleCopy}
                  status={effectiveProjectStatus}
                />
              ) : (
                <div className="a8s-glass-card rounded-2xl overflow-hidden flex flex-col">
                  <div
                    className="flex items-center gap-2.5"
                    style={{ padding: "16px 20px", borderBottom: "1px solid var(--app-border)" }}
                  >
                    <span className="a8s-glass-elevated inline-flex h-8 w-8 items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-300">
                      <Globe size={15} />
                    </span>
                    <h3 className="m-0 text-sm font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {t("Public Endpoints")}
                    </h3>
                  </div>
                  <div className="px-5 py-8 text-center text-xs text-muted">
                    {t("No public endpoints have been exposed for this workspace yet.")}
                  </div>
                </div>
              )}

              <div className="a8s-glass-card rounded-2xl overflow-hidden">
                <div
                  className="flex items-center justify-between gap-3"
                  style={{
                    padding: "16px 20px",
                    borderBottom: "1px solid var(--app-border)",
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="a8s-glass-elevated inline-flex h-8 w-8 items-center justify-center rounded-xl text-primary">
                      <Activity size={15} />
                    </span>
                    <div className="grid gap-0.5">
                      <h3 className="m-0 text-sm font-semibold" style={{ color: "var(--dashboard-text)" }}>
                        {t("Deployment Health")}
                      </h3>
                      <span className="text-[11px] text-muted">
                        {t("Live workspace status & rollout summary")}
                      </span>
                    </div>
                  </div>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      border: `1px solid ${statusPalette.border}`,
                      background: statusPalette.background,
                      color: statusPalette.text,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: statusPalette.text }}
                    />
                    {t(statusPalette.label)}
                  </span>
                </div>

                <div className="grid gap-2.5 p-4">
                  <div className="a8s-glass-subcard flex items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Boxes size={13} />
                      {t("Configured services")}
                    </span>
                    <span className="font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {t(serviceSummary)}
                    </span>
                  </div>

                  <div className="a8s-glass-subcard flex items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Clock size={13} />
                      {t("Last updated")}
                    </span>
                    <span className="font-semibold" style={{ color: "var(--dashboard-text)" }}>
                      {t(formatDeploymentAge(project.updatedAt))}
                    </span>
                  </div>

                  <div className="a8s-glass-subcard flex items-start justify-between gap-4 rounded-xl px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 text-muted shrink-0">
                      <RotateCcw size={13} />
                      {t("Rollback snapshot")}
                    </span>
                    <span
                      className="font-medium text-right"
                      style={{ color: "var(--dashboard-text)", maxWidth: 220 }}
                    >
                      {t(rollbackSummary)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => handleTabChange("versions")}
                      className="a8s-btn-glass flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      {t("Deployment History")}
                      <ArrowUpRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRedeployConfirmOpen(true)}
                      disabled={redeploying}
                      className="a8s-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Rocket size={13} />
                      {redeploying ? t("Redeploying...") : t("Redeploy")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div className="grid gap-5">
          <ProjectDeploymentsSection
            databaseDeployments={[]}
            monolithDetail={null}
            microserviceProject={project}
          />
          <div className="a8s-glass-card rounded-2xl overflow-hidden">
          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{
              padding: "18px 20px 14px",
              borderBottom: "1px solid var(--app-border)",
            }}
          >
            <h3 className="type-body-strong m-0" style={{ fontSize: 14 }}>
              {t("Saved Rollback Targets")}
            </h3>
          </div>
          <div className="grid gap-4 py-1" style={{ padding: "16px 20px" }}>
            <div className="grid gap-2">
              <p className="text-sm font-medium text-[var(--dashboard-text)]">
                {t("Saved rollback targets")}
              </p>
              <p className="text-muted-foreground text-sm">
                {t("Rollback restores the previously saved service image tags in GitOps and lets ArgoCD sync them back into the cluster.")}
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
                    className="a8s-glass-subcard grid gap-2 rounded-xl text-left transition-colors hover:border-[var(--app-border-strong)]"
                    style={{
                      padding: "14px 16px",
                      cursor: "pointer",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <span className="text-sm font-semibold">
                        {formatDetailedDeploymentTimestamp(option.createdAt)}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {option.serviceVersions.length}{" "}{t("services")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {option.serviceVersions.map((service) => (
                        <span
                          key={`${option.snapshotId}-${service.serviceName}`}
                          className="a8s-glass-tray inline-flex items-center rounded-full px-2.5 py-1 text-sm text-[var(--app-text)]"
                        >
                          {service.serviceName}
                          {service.imageTag ? ` · ${service.imageTag}` : ""}
                        </span>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <span className="text-sm font-medium text-primary">
                        {t("Choose this version")}
                      </span>
                    </div>
                  </button>
                ))}
                <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
                  <span className="text-sm text-muted-foreground">
                    {t("Showing")}{" "}{rollbackResultsStart}-{rollbackResultsEnd}{" "}{t("of")}{" "}
                    {project.rollbackOptions.length}{" "}{t("rollback targets")}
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
                      className="a8s-btn-glass px-3 py-2 text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t("Previous")}
                    </button>
                    <span className="text-sm text-muted-foreground">
                      {t("Page")}{" "}{currentVersionsPage}{" "}{t("of")}{" "}{totalRollbackPages}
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
                      className="a8s-btn-glass px-3 py-2 text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t("Next")}
                    </button>
                  </div>
                </div>
                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => handleMicroserviceRollbackClick()}
                    className="a8s-btn-primary px-4 py-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t("Choose rollback target")}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm py-2">
                {t(project.rollbackUnavailableReason) ||
                  t("No previous stable microservice deployment is available to roll back to.")}
              </p>
            )}
          </div>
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
        <MonolithBenchmarkView
          projectId={projectId}
          deployUrl={
            project.publicUrls?.find((u) => u.primary)?.url ||
            project.publicUrls?.[0]?.url ||
            project.deployUrl ||
            null
          }
        />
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
          description={t("This will remove the application from your workspace and stop all running instances.")}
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
