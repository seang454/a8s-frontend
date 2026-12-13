"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Clock,
  GitBranch,
  History,
  Layers,
  LoaderCircle,
  RefreshCw,
  Terminal,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  normalizeDatabaseEngineLabel,
} from "@/lib/database-deployment-ui";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import {
  EmptySection,
  StatusPill,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

function DeploymentCard({
  title,
  subtitle,
  meta,
  status,
  detail,
}: {
  title: string;
  subtitle: string;
  meta: string;
  status: { label: string; text: string; border: string; background: string };
  detail: string;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel-soft)",
      }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <strong style={{ color: "var(--dashboard-text)", fontSize: 16 }}>{title}</strong>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
            {subtitle}
          </span>
        </div>
        <StatusPill label={status.label} tone={status} />
      </div>
      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
        {detail}
      </span>
      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
        {meta}
      </span>
    </div>
  );
}

export function ProjectDeploymentsSection({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  if (databaseDeployments.length > 0) {
    const readyCount = databaseDeployments.filter(
      (deployment) => deployment.status.toUpperCase() === "DEPLOYED",
    ).length;
    const latestDeployment = databaseDeployments[0];

    return (
      <div className="grid gap-4">
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          }}
        >
          <WorkspaceStat label="Versions" value={databaseDeployments.length} description="Recorded deployment revisions" />
          <WorkspaceStat label="Ready" value={readyCount} description="Healthy instances right now" />
          <WorkspaceStat label="Engine" value={normalizeDatabaseEngineLabel(latestDeployment.engine)} description={`Namespace ${latestDeployment.namespace}`} />
          <WorkspaceStat label="Current service" value={latestDeployment.connectionServiceName || latestDeployment.serviceName || "Pending"} description={latestDeployment.databaseName} />
        </div>

        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="Deployment history"
            description="All database deployment versions recorded for this project."
          />
          <div className="grid gap-3">
            {databaseDeployments.map((deployment) => (
              <DeploymentCard
                key={deployment.id}
                title={deployment.releaseName}
                subtitle={`${deployment.version} · ${deployment.storageSize} · ${deployment.deploymentMode}`}
                detail={deployment.statusMessage || `Database ${deployment.databaseName} · User ${deployment.username}`}
                meta={`${formatDeploymentTimestamp(deployment.updatedAt)} · ${formatDeploymentAge(deployment.updatedAt)} · ${deployment.id}`}
                status={getDatabaseDeploymentStatusPalette(deployment.status)}
              />
            ))}
          </div>
        </WorkspaceSurface>
      </div>
    );
  }

  if (monolithDetail) {
    const releases = monolithDetail.releases;
    const deployedCount = releases.filter(
      (release) => release.status.trim().toUpperCase() === "DEPLOYED",
    ).length;
    const latestRelease = releases[0] || null;

    return (
      <div className="grid gap-4">
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          }}
        >
          <WorkspaceStat label="Releases" value={releases.length} description="Version history for this app" />
          <WorkspaceStat label="Deployed" value={deployedCount} description="Successful rollouts" />
          <WorkspaceStat label="Framework" value={monolithDetail.project.framework || "Pending"} description={`Branch ${monolithDetail.project.branch || "main"}`} />
          <WorkspaceStat label="Current" value={latestRelease?.versionTag || latestRelease?.versionName || latestRelease?.appName || "Pending"} description={monolithDetail.project.deployUrl || "Deploy URL pending"} />
        </div>

        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="Release history"
            description="Every deployment version and rollout state for this monolith project."
          />
          <div className="grid gap-3">
            {releases.length > 0 ? (
              releases.map((release) => (
                <DeploymentCard
                  key={release.id}
                  title={release.versionTag || release.versionName || release.appName}
                  subtitle={`${release.branch || "No branch"} · ${release.framework || "Framework pending"}${release.buildNumber ? ` · Build #${release.buildNumber}` : ""}`}
                  detail={release.statusMessage || `Port ${release.appPort || "Pending"} · Trigger ${release.triggerType || "manual"}`}
                  meta={`${formatDeploymentTimestamp(release.deployedAt || release.createdAt)} · ${formatDeploymentAge(release.deployedAt || release.createdAt)} · ${release.id}`}
                  status={getLiveMonolithProjectStatusPalette(release.status)}
                />
              ))
            ) : (
              <EmptySection
                title="No release history yet"
                body="The first deployment run will appear here automatically."
              />
            )}
          </div>
        </WorkspaceSurface>
      </div>
    );
  }

  if (microserviceProject) {
    return <MicroserviceProjectDeploymentsView microserviceProject={microserviceProject} />;
  }

  return (
    <EmptySection
      title="No deployments available"
      body="This project does not have deployment history yet."
    />
  );
}

type PipelineRunItem = {
  pipelineId: string;
  projectId: string;
  jenkinsJobName?: string | null;
  queueItemId?: number | null;
  buildNumber?: number | null;
  branch?: string | null;
  status: string;
  errorMessage?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

type PipelineRunsPayload = {
  projectId: string;
  summary: {
    total: number;
    success: number;
    failed: number;
    running: number;
  };
  runs: PipelineRunItem[];
};

function getPipelineStatusPalette(status: string) {
  const normalized = (status || "").trim().toUpperCase();
  if (normalized === "SUCCESS" || normalized === "DEPLOYED") {
    return {
      label: "Success",
      text: "#10b981",
      border: "rgba(16, 185, 129, 0.28)",
      background: "rgba(16, 185, 129, 0.10)",
    };
  }
  if (normalized === "FAILED" || normalized === "FAILURE" || normalized === "CANCELED") {
    return {
      label: normalized === "CANCELED" ? "Canceled" : "Failed",
      text: "#ef4444",
      border: "rgba(239, 68, 68, 0.28)",
      background: "rgba(239, 68, 68, 0.10)",
    };
  }
  return {
    label: normalized === "PENDING" ? "Queued" : "Running",
    text: "var(--dashboard-accent)",
    border: "color-mix(in srgb, var(--dashboard-accent) 28%, transparent)",
    background: "var(--dashboard-accent-soft)",
  };
}

function buildRunConsoleHref(
  project: LiveMicroserviceProjectRecord,
  run: PipelineRunItem,
) {
  const params = new URLSearchParams();
  params.set("architecture", "microservices");
  params.set("projectId", project.id);
  if (project.name) {
    params.set("projectName", project.name);
  }
  params.set("jenkinsJobName", run.jenkinsJobName || "deploy-microservices");
  if (typeof run.buildNumber === "number" && run.buildNumber > 0) {
    params.set("buildNumber", String(run.buildNumber));
  }
  if (typeof run.queueItemId === "number" && run.queueItemId > 0) {
    params.set("queueItemId", String(run.queueItemId));
  }
  if (run.pipelineId) {
    params.set("pipelineId", run.pipelineId);
  }
  const primaryRepo = project.services.find((s) => s.repoFullName)?.repoFullName;
  if (primaryRepo) {
    params.set("repository", primaryRepo);
  }
  params.set("mode", "history");
  return `/project/new/deploy?${params.toString()}`;
}

function MicroserviceProjectDeploymentsView({
  microserviceProject,
}: {
  microserviceProject: LiveMicroserviceProjectRecord;
}) {
  const [history, setHistory] = useState<PipelineRunsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "failed" | "running">("all");
  const [refreshTick, setRefreshTick] = useState(0);
  const [deletingRunId, setDeletingRunId] = useState<string | null>(null);
  const [clearingFailed, setClearingFailed] = useState(false);

  const recomputeSummary = (nextRuns: PipelineRunItem[]) => {
    let success = 0;
    let failed = 0;
    let running = 0;
    for (const r of nextRuns) {
      const st = (r.status || "").trim().toUpperCase();
      if (st === "SUCCESS" || st === "DEPLOYED") success += 1;
      else if (st === "FAILED" || st === "FAILURE" || st === "CANCELED") failed += 1;
      else running += 1;
    }
    return { total: nextRuns.length, success, failed, running };
  };

  const handleDeleteRun = async (pipelineId: string) => {
    if (deletingRunId) return;
    setDeletingRunId(pipelineId);
    try {
      const res = await fetch(
        `/api/projects/live/${encodeURIComponent(microserviceProject.id)}/deployments?pipelineId=${encodeURIComponent(pipelineId)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        setHistory((prev) => {
          if (!prev) return prev;
          const nextRuns = prev.runs.filter((r) => r.pipelineId !== pipelineId);
          return { ...prev, runs: nextRuns, summary: recomputeSummary(nextRuns) };
        });
      }
    } catch {
      // Ignore transient errors.
    } finally {
      setDeletingRunId(null);
    }
  };

  const handleClearFailed = async () => {
    if (clearingFailed || summary.failed === 0) return;
    setClearingFailed(true);
    try {
      const res = await fetch(
        `/api/projects/live/${encodeURIComponent(microserviceProject.id)}/deployments?scope=failed`,
        { method: "DELETE" },
      );
      if (res.ok) {
        setHistory((prev) => {
          if (!prev) return prev;
          const nextRuns = prev.runs.filter((r) => {
            const st = (r.status || "").trim().toUpperCase();
            return st !== "FAILED" && st !== "FAILURE" && st !== "CANCELED";
          });
          return { ...prev, runs: nextRuns, summary: recomputeSummary(nextRuns) };
        });
      }
    } catch {
      // Ignore transient errors.
    } finally {
      setClearingFailed(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadRuns = async () => {
      try {
        const res = await fetch(
          `/api/projects/live/${encodeURIComponent(microserviceProject.id)}/deployments`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as PipelineRunsPayload;
        if (active) {
          setHistory(data);
        }
      } catch {
        // Ignore transient network errors.
      } finally {
        if (active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    };

    void loadRuns();
    const interval = window.setInterval(() => {
      void loadRuns();
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [microserviceProject.id, refreshTick]);

  const readiness = microserviceProject.readiness;
  const runs = history?.runs ?? [];
  const summary = history?.summary ?? { total: 0, success: 0, failed: 0, running: 0 };

  const filteredRuns = useMemo(() => {
    if (statusFilter === "all") return runs;
    return runs.filter((run) => {
      const st = (run.status || "").trim().toUpperCase();
      if (statusFilter === "success") return st === "SUCCESS" || st === "DEPLOYED";
      if (statusFilter === "failed") return st === "FAILED" || st === "FAILURE" || st === "CANCELED";
      return st === "RUNNING" || st === "PENDING";
    });
  }, [runs, statusFilter]);

  return (
    <div className="grid gap-5">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="a8s-glass-card flex items-start justify-between gap-3 rounded-[20px] p-4">
          <div className="grid gap-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              Total Triggers
            </span>
            <strong className="text-2xl font-extrabold tracking-tight text-content">
              {summary.total}
            </strong>
            <span className="text-[11px] text-muted">All deployment runs</span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Activity size={17} />
          </span>
        </div>

        <div className="a8s-glass-card flex items-start justify-between gap-3 rounded-[20px] p-4">
          <div className="grid gap-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              Succeeded
            </span>
            <strong className="text-2xl font-extrabold tracking-tight text-emerald-500">
              {summary.success}
            </strong>
            <span className="text-[11px] text-muted">Completed rollouts</span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 size={17} />
          </span>
        </div>

        <div className="a8s-glass-card flex items-start justify-between gap-3 rounded-[20px] p-4">
          <div className="grid gap-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              Failed
            </span>
            <strong className="text-2xl font-extrabold tracking-tight text-rose-500">
              {summary.failed}
            </strong>
            <span className="text-[11px] text-muted">Failed or canceled</span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500">
            <XCircle size={17} />
          </span>
        </div>

        <div className="a8s-glass-card flex items-start justify-between gap-3 rounded-[20px] p-4">
          <div className="grid gap-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              In Progress
            </span>
            <strong className="text-2xl font-extrabold tracking-tight text-sky-500">
              {summary.running}
            </strong>
            <span className="text-[11px] text-muted">Running / queued now</span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-500">
            <LoaderCircle size={17} className={summary.running > 0 ? "animate-spin" : ""} />
          </span>
        </div>
      </div>

      {/* Deployment Run History */}
      <div className="a8s-glass-card overflow-hidden rounded-[24px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <History size={15} />
            </span>
            <div>
              <h3 className="m-0 text-sm font-bold text-content">
                Deployment Run History
              </h3>
              <p className="m-0 text-xs text-muted">
                Inspect every triggered run and reopen live or historical build logs anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-0.5">
              {(
                [
                  { key: "all", label: "All", count: summary.total },
                  { key: "running", label: "Running", count: summary.running },
                  { key: "success", label: "Success", count: summary.success },
                  { key: "failed", label: "Failed", count: summary.failed },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition ${
                    statusFilter === tab.key
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted hover:text-content"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10px] opacity-80">{tab.count}</span>
                </button>
              ))}
            </div>

            {summary.failed > 0 ? (
              <button
                type="button"
                onClick={() => void handleClearFailed()}
                disabled={clearingFailed}
                className="a8s-btn-glass h-8 px-3 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/25 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={12} />
                {clearingFailed ? "Clearing..." : `Clear Failed (${summary.failed})`}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setIsRefreshing(true);
                setRefreshTick((t) => t + 1);
              }}
              className="a8s-btn-glass h-8 px-3 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        <div className="p-5">
          <div className="grid max-h-[420px] gap-3 overflow-y-auto pr-1.5">
          {loading && runs.length === 0 ? (
            <div className="a8s-glass-subcard flex items-center justify-center gap-2.5 rounded-2xl px-5 py-8 text-xs text-muted">
              <LoaderCircle size={15} className="animate-spin text-primary" />
              <span>Loading deployment history...</span>
            </div>
          ) : filteredRuns.length > 0 ? (
            filteredRuns.map((run, index) => {
              const palette = getPipelineStatusPalette(run.status);
              const normalized = (run.status || "").trim().toUpperCase();
              const isRunning = normalized === "RUNNING" || normalized === "PENDING";
              const isFailed = normalized === "FAILED" || normalized === "FAILURE" || normalized === "CANCELED";
              const canOpenLogs =
                (typeof run.buildNumber === "number" && run.buildNumber > 0) ||
                (typeof run.queueItemId === "number" && run.queueItemId > 0);
              const title =
                typeof run.buildNumber === "number" && run.buildNumber > 0
                  ? `Build #${run.buildNumber}`
                  : typeof run.queueItemId === "number" && run.queueItemId > 0
                    ? `Deployment Run #${filteredRuns.length - index} · Queue #${run.queueItemId}`
                    : `Deployment Run #${filteredRuns.length - index}`;

              return (
                <div
                  key={run.pipelineId}
                  className="a8s-glass-subcard flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3.5 transition hover:border-primary/35"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        color: palette.text,
                        borderColor: palette.border,
                        background: palette.background,
                      }}
                    >
                      {isRunning ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : isFailed ? (
                        <XCircle size={15} />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                    </span>

                    <div className="grid min-w-0 gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-bold text-content">
                          {title}
                        </strong>
                        <StatusPill label={palette.label} tone={palette} />
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--app-border)] px-2 py-0.5 text-[11px] text-muted">
                          <GitBranch size={10} />
                          {run.branch || microserviceProject.branch || "master"}
                        </span>
                      </div>

                      {run.errorMessage ? (
                        <p className="m-0 line-clamp-1 text-xs text-rose-500">
                          {run.errorMessage}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} />
                          {run.createdAt
                            ? `${formatDeploymentTimestamp(run.createdAt)} (${formatDeploymentAge(run.createdAt)})`
                            : "Timestamp pending"}
                        </span>
                        <span>·</span>
                        <span>{microserviceProject.services.length} services</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canOpenLogs ? (
                      <Link
                        href={buildRunConsoleHref(microserviceProject, run)}
                        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold no-underline transition ${
                          isRunning ? "a8s-btn-primary" : "a8s-btn-glass"
                        }`}
                      >
                        <Terminal size={13} />
                        {isRunning ? "View Live Logs" : "View Build Logs"}
                      </Link>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => void handleDeleteRun(run.pipelineId)}
                      disabled={deletingRunId === run.pipelineId}
                      title="Delete this deployment run"
                      aria-label={`Delete ${title}`}
                      className="a8s-btn-glass inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer disabled:opacity-40"
                    >
                      {deletingRunId === run.pipelineId ? (
                        <LoaderCircle size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="a8s-glass-subcard rounded-2xl px-5 py-8 text-center">
              <p className="m-0 text-sm font-semibold text-content">
                {runs.length === 0
                  ? "No deployment runs recorded yet"
                  : `No ${statusFilter} runs found`}
              </p>
              <p className="mt-1 mb-0 text-xs text-muted">
                {runs.length === 0
                  ? "Trigger a deploy or redeploy to start recording build history and reopenable logs."
                  : "Switch the filter above to view other deployment runs."}
              </p>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Service Rollout List */}
      <div className="a8s-glass-card overflow-hidden rounded-[24px]">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Layers size={15} />
            </span>
            <div>
              <h3 className="m-0 text-sm font-bold text-content">
                Service Rollout Status
              </h3>
              <p className="m-0 text-xs text-muted">
                Live runtime state for each microservice in {microserviceProject.name}.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--app-border)] px-2.5 py-1 text-[11px] font-semibold text-muted">
            {microserviceProject.services.length} services
          </span>
        </div>

        <div className="grid gap-3 p-5 sm:grid-cols-2">
          {microserviceProject.services.length > 0 ? (
            microserviceProject.services.map((service) => {
              const serviceReadiness =
                readiness?.services.find((item) => item.name === service.name) || null;
              const ready = Boolean(serviceReadiness?.ready);
              const status = ready
                ? {
                    label: "Ready",
                    text: "#10b981",
                    border: "rgba(16, 185, 129, 0.25)",
                    background: "rgba(16, 185, 129, 0.10)",
                  }
                : {
                    label: "Pending",
                    text: "var(--dashboard-accent)",
                    border:
                      "color-mix(in srgb, var(--dashboard-accent) 25%, transparent)",
                    background: "var(--dashboard-accent-soft)",
                  };

              return (
                <div
                  key={service.id}
                  className="a8s-glass-subcard grid gap-2 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="truncate text-sm font-bold text-content">
                      {service.name}
                    </strong>
                    <StatusPill label={status.label} tone={status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                    <span className="rounded-full border border-[var(--app-border)] px-2 py-0.5">
                      {service.framework || "Microservice"}
                    </span>
                    <span className="rounded-full border border-[var(--app-border)] px-2 py-0.5 font-mono">
                      :{serviceReadiness?.appPort || service.appPort || 8080}
                    </span>
                    <span className="rounded-full border border-[var(--app-border)] px-2 py-0.5">
                      {service.branch || microserviceProject.branch || "master"}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted">
                    {serviceReadiness
                      ? `${serviceReadiness.availableReplicas}/${serviceReadiness.desiredReplicas} replicas ready`
                      : "Waiting for cluster rollout"}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="a8s-glass-subcard col-span-full rounded-2xl px-5 py-6 text-center text-xs text-muted">
              No saved services yet. Trigger a deploy from the Canvas to populate your service list.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
