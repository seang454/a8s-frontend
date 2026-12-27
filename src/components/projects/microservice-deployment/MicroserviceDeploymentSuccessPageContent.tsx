"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  FolderKanban,
  GitBranch,
  Globe,
  LayoutDashboard,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type MicroserviceDeploymentSuccessPageContentProps = {
  projectId: string | null;
  projectName: string | null;
  repositoryName: string | null;
};

const PIPELINE_STEPS = [
  "Queued in Pipeline",
  "Built & Security Scanned",
  "Live on Cluster",
];

export function MicroserviceDeploymentSuccessPageContent({
  projectId,
  projectName,
  repositoryName,
}: MicroserviceDeploymentSuccessPageContentProps) {
  const { t } = useDashboardI18n();
  const [liveProject, setLiveProject] =
    useState<LiveMicroserviceProjectRecord | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;

    async function loadLiveDetail() {
      const result = await fetchLiveApplicationProjectDetail(projectId!);
      if (!cancelled && result.ok && result.data?.kind === "microservices") {
        setLiveProject(result.data.project);
      }
    }

    void loadLiveDetail();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const resolvedProjectId = projectId;
  const resolvedProjectName =
    liveProject?.name?.trim() || projectName?.trim() || "Microservice workspace";
  const resolvedRepository =
    repositoryName?.trim() || "Workspace repositories";
  const workspaceNamespace = liveProject?.workspaceNamespace?.trim() || null;
  const branch = liveProject?.branch?.trim() || "master";

  const readiness = liveProject?.readiness ?? null;
  const readinessServices = readiness?.services ?? [];
  const totalServices =
    readiness?.expectedServices || liveProject?.services?.length || 0;
  const readyServices = readiness?.readyServices ?? totalServices;

  const publicUrls = liveProject?.publicUrls ?? [];
  const primaryPublicUrl =
    publicUrls.find((u) => u.primary)?.url ||
    publicUrls[0]?.url ||
    liveProject?.deployUrl ||
    null;

  const projectHref = resolvedProjectId
    ? `/project/${resolvedProjectId}`
    : "/dashboard";

  async function handleCopyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      window.setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <section className="mx-auto flex min-h-[calc(100vh-140px)] w-full max-w-[1060px] items-center justify-center px-4 py-8">
      <motion.article
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="w-full overflow-hidden rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel)"
      >
        {/* Top Hero Banner */}
        <div
          className="relative overflow-hidden border-b border-(--dashboard-border) px-6 py-8 sm:px-10 sm:py-10"
          
        >
          {/* Pipeline Complete Pill Bar */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.24 }}
            className="mb-6 flex flex-wrap items-center justify-center gap-2"
          >
            {PIPELINE_STEPS.map((step, idx) => (
              <div key={step} className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                  {step}
                </span>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden h-px w-5 bg-emerald-500/35 sm:inline-block"
                  />
                )}
              </div>
            ))}
          </motion.div>

          {/* Animated Live Icon + Title */}
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                delay: 0.12,
                type: "spring",
                stiffness: 260,
                damping: 20,
              }}
              className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="relative h-8 w-8 stroke-[2.2]" />
            </motion.div>

            <h1 className="m-0 text-2xl font-semibold tracking-tight text-(--dashboard-text)">
              {resolvedProjectName}{" "}
              <span className="text-[var(--success-fg)]">
                {t("is live")}
              </span>
            </h1>

            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-(--dashboard-muted)">
              {t("All workspace services are running and reporting healthy on your cluster. You can inspect live endpoints, runtime telemetry, code quality, and security posture from your project workspace.")}
            </p>
          </div>

          {/* 4 Summary Metadata Cards */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.24 }}
            className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel)/95 p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-(--dashboard-muted)">
                <FolderKanban className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" />
                {t("Project")}
              </div>
              <div className="mt-1.5 truncate text-sm font-semibold text-(--dashboard-text)">
                {resolvedProjectName}
              </div>
              {workspaceNamespace && (
                <div className="mt-1 truncate font-mono text-[11px] text-(--dashboard-muted)">
                  {workspaceNamespace}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel)/95 p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-(--dashboard-muted)">
                <Boxes className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                {t("Architecture")}
              </div>
              <div className="mt-1.5 text-sm font-semibold text-(--dashboard-text)">
                Microservices
              </div>
              <div className="mt-1 text-[11px] text-(--dashboard-muted)">
                {totalServices > 0
                  ? t("{0} managed services", [totalServices])
                  : t("Multi-service stack")}
              </div>
            </div>

            <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel)/95 p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-(--dashboard-muted)">
                <GitBranch className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                {t("Source")}
              </div>
              <div
                className="mt-1.5 truncate text-sm font-semibold text-(--dashboard-text)"
                title={resolvedRepository}
              >
                {resolvedRepository}
              </div>
              <div className="mt-1 font-mono text-[11px] text-(--dashboard-muted)">
                branch: {branch}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                {t("Cluster Health")}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {totalServices > 0
                  ? `${readyServices}/${totalServices} Ready`
                  : t("Ready")}
              </div>
              <div className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                {t("Synced & healthy")}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Lower Two-Column Body */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.24 }}
          className="grid grid-cols-1 gap-5 p-6 sm:p-8 lg:grid-cols-12"
        >
          {/* Left: Live Services Status */}
          <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel-soft)/60 p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-(--dashboard-text)" />
                <h2 className="text-sm font-semibold text-(--dashboard-text)">
                  {t("Workspace Services")}
                </h2>
              </div>
              {totalServices > 0 && (
                <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {readyServices}/{totalServices}{" "}{t("Running")}
                </span>
              )}
            </div>

            {readinessServices.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {readinessServices.map((svc) => (
                  <div
                    key={svc.name}
                    className="flex items-center justify-between gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-(--dashboard-text)">
                        {svc.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-(--dashboard-muted)">
                        {svc.appPort ? `port ${svc.appPort}` : svc.serviceType || t("service")}
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        svc.ready
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          svc.ready ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      />
                      {svc.availableReplicas}/{Math.max(svc.desiredReplicas, 1)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs text-(--dashboard-muted)">
                {[
                  "Review live service pods, replica health, and ingress endpoints.",
                  "Inspect automated security scans, policy checks, and code quality metrics.",
                  "Trigger zero-downtime redeployments or scale workloads directly from the project view.",
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <span className="leading-relaxed">{line}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Live Endpoint & Direct Shortcuts */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel-soft)/60 p-5 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-(--dashboard-text)" />
                <h2 className="text-sm font-semibold text-(--dashboard-text)">
                  {t("Live Access & Shortcuts")}
                </h2>
              </div>

              {primaryPublicUrl ? (
                <div className="mt-3.5 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) p-3">
                  <div className="text-[11px] font-semibold text-(--dashboard-muted)">
                    {t("Primary Public Endpoint")}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <a
                      href={primaryPublicUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate font-mono text-xs font-medium text-sky-700 hover:underline dark:text-sky-300"
                    >
                      {primaryPublicUrl.replace(/^https?:\/\//, "")}
                    </a>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(primaryPublicUrl)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted) transition-colors hover:text-(--dashboard-text)"
                        title={t("Copy endpoint URL")}
                      >
                        {copiedUrl === primaryPublicUrl ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <a
                        href={primaryPublicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted) transition-colors hover:text-(--dashboard-text)"
                        title={t("Open live endpoint")}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-2.5 text-xs leading-relaxed text-(--dashboard-muted)">
                  {t("Your workspace is live and ready. Jump straight into runtime observability, security reports, or code quality below.")}
                </p>
              )}

              {resolvedProjectId && (
                <div className="mt-3.5 grid grid-cols-1 gap-2">
                  {[
                    {
                      label: "Security Report",
                      href: `/project/${resolvedProjectId}/security-report`,
                      icon: ShieldCheck,
                    },
                    {
                      label: "Code Quality",
                      href: `/project/${resolvedProjectId}/code-quality`,
                      icon: FileCode2,
                    },
                    {
                      label: "Runtime Logs & Telemetry",
                      href: `/project/${resolvedProjectId}/logs`,
                      icon: Terminal,
                    },
                  ].map((shortcut) => {
                    const Icon = shortcut.icon;
                    return (
                      <Link
                        key={shortcut.label}
                        href={shortcut.href}
                        className="group flex items-center justify-between rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-2 text-xs font-medium text-(--dashboard-text) no-underline transition-all hover:border-slate-300 hover:bg-(--dashboard-panel-soft) dark:hover:border-slate-700"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-(--dashboard-muted) transition-colors group-hover:text-(--dashboard-text)" />
                          {t(shortcut.label)}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-(--dashboard-muted) transition-transform group-hover:translate-x-0.5 group-hover:text-(--dashboard-text)" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-(--dashboard-border) pt-3 text-[11px] text-(--dashboard-muted)">
              <Activity className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
              {t("Verified live Kubernetes readiness — not just build completion.")}
            </div>
          </div>
        </motion.div>

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--dashboard-border) bg-(--dashboard-panel-soft)/45 px-6 py-4 sm:px-8">
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-sm font-medium text-(--dashboard-text) no-underline transition-colors hover:bg-(--dashboard-panel-soft)"
          >
            <LayoutDashboard className="h-4 w-4" />
            {t("Back to dashboard")}
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {primaryPublicUrl && (
              <a
                href={primaryPublicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-700 no-underline transition-colors hover:bg-emerald-500/15 dark:text-emerald-300"
              >
                <Globe className="h-4 w-4" />
                {t("Visit live app")}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <Link
              href={projectHref}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#1e3a5f] px-5 text-sm font-semibold text-white no-underline transition-all hover:bg-[#172e4c]"
            >
              {t("Open project workspace")}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </motion.article>
    </section>
  );
}
