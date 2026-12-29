"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Activity,
  AlertTriangle,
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
  LoaderCircle,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  selectProjectSetupMonolithBranch,
  selectProjectSetupMonolithDeploymentResponse,
  selectProjectSetupMonolithRootDirectory,
  selectProjectSetupTargetClusterDomain,
  selectProjectSetupTargetClusterId,
} from "@/store/selectors/project-setup-selectors";
import { readCachedWorkspaceNamespace } from "@/lib/workspace-namespace-client";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import type { LiveMonolithProjectRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { useAppRuntime } from "@/lib/app-runtime";
import { ProblemBox } from "@/components/projects/workspace/ProblemBox";
import { useDiagnosis } from "@/lib/diagnosis";

const PIPELINE_STEPS = [
  "Queued in Pipeline",
  "Built & Security Scanned",
  "Live on Cluster",
];

/** A build that worked does not mean that the app runs, so the page says what the cluster says. */
const HEALTH = {
  online: {
    title: "is live",
    text: "Your monolithic application has been built, scanned, and synced to your cluster. You can inspect live endpoints, runtime telemetry, code quality, and security posture from your project workspace.",
    label: "Ready",
    note: "Synced & healthy",
    icon: CheckCircle2,
    tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  starting: {
    title: "is built and starts now",
    text: "The build worked. The app is online as soon as it answers in your cluster, usually after one or two minutes.",
    label: "Starting",
    note: "Waiting until the app answers",
    icon: LoaderCircle,
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  down: {
    title: "is built, but does not run",
    text: "The build worked, but the app does not start in your cluster. The box above says what went wrong and how to fix it.",
    label: "Not running",
    note: "See above what went wrong",
    icon: AlertTriangle,
    tone: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  unknown: {
    title: "is built",
    text: "The build worked. A8S cannot see whether the app runs, because your cluster is not connected right now.",
    label: "Unknown",
    note: "The cluster does not answer",
    icon: CheckCircle2,
    tone: "border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted)",
    dot: "bg-slate-400",
  },
} as const;

export function MonolithDeploymentSuccessPageContent({
  projectId,
  projectName,
  repositoryName,
}: {
  projectId: string | null;
  projectName: string | null;
  repositoryName: string | null;
}) {
  const { t } = useDashboardI18n();
  const deploymentResponse = useAppSelector(
    selectProjectSetupMonolithDeploymentResponse,
  );
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
  const monolithRootDirectory = useAppSelector(
    selectProjectSetupMonolithRootDirectory,
  );
  const targetClusterId = useAppSelector(selectProjectSetupTargetClusterId);
  const targetClusterDomain = useAppSelector(selectProjectSetupTargetClusterDomain);
  const workspaceNamespace = useAppSelector((state) => state.workspace.namespace) || readCachedWorkspaceNamespace();
  const [liveProject, setLiveProject] =
    useState<LiveMonolithProjectRecord | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const resolvedProjectId = deploymentResponse?.projectId || projectId;
  const { data: runtime } = useAppRuntime(resolvedProjectId ?? "", Boolean(resolvedProjectId));
  const online = runtime?.state === "RUNNING";
  const diagnosis = useDiagnosis(resolvedProjectId ?? "", Boolean(resolvedProjectId) && Boolean(runtime) && !online);
  const health = HEALTH[online ? "online" : diagnosis ? "down" : runtime?.state === "UNKNOWN" ? "unknown" : "starting"];
  const HealthIcon = health.icon;
  const copies = runtime?.pods.length ? `${runtime.pods.filter((pod) => pod.ready).length}/${runtime.pods.length}` : "0/1";

  useEffect(() => {
    if (!resolvedProjectId) return;
    let cancelled = false;

    async function loadLiveDetail() {
      const result = await fetchLiveApplicationProjectDetail(
        resolvedProjectId!,
      );
      if (!cancelled && result.ok && result.data?.kind === "monolith") {
        setLiveProject(result.data.project);
      }
    }

    void loadLiveDetail();
    return () => {
      cancelled = true;
    };
  }, [resolvedProjectId]);

  const resolvedProjectName =
    liveProject?.name?.trim() ||
    deploymentResponse?.name ||
    projectName ||
    "Monolith project";
  const resolvedRepository =
    liveProject?.repoFullName?.trim() ||
    selectedRepository?.fullName ||
    selectedRepository?.name ||
    repositoryName ||
    "Imported repository";
  const resolvedBranch =
    liveProject?.branch?.trim() ||
    monolithBranch.trim() ||
    selectedRepository?.defaultBranch?.trim() ||
    "main";
  const resolvedFramework = liveProject?.framework?.trim() || "Monolith app";
  const resolvedPort = liveProject?.appPort || 3000;
  const normalizedRootDir = monolithRootDirectory.trim();
  const computedFallbackUrl = (() => {
    const slug = (value: string) =>
      value
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .replace(/-{2,}/g, "-");
    const safeProject = slug(resolvedProjectName);
    const safeNs = workspaceNamespace ? slug(workspaceNamespace) : "";
    if (!safeProject || !safeNs) return null;
    const baseDomain = targetClusterDomain?.trim() || "seang.shop";
    const clusterShort = targetClusterId
      ? targetClusterId.replace(/^cluster-/, "").replace(/-/g, "").slice(0, 8)
      : "";
    const effectiveDomain =
      clusterShort.length === 8 && !baseDomain.toLowerCase().startsWith("c-")
        ? `c-${clusterShort}.${baseDomain}`
        : baseDomain;
    const label = `${safeProject}-${safeNs}`.slice(0, 63).replace(/-+$/, "");
    return `https://${label}.${effectiveDomain}`;
  })();
  const primaryPublicUrl =
    liveProject?.deployUrl?.trim() ||
    (liveProject?.customDomain?.trim()
      ? `https://${liveProject.customDomain.trim()}`
      : null) ||
    computedFallbackUrl;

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
    <section className="mx-auto flex min-h-[calc(100vh-140px)] w-full max-w-[1060px] flex-col items-center justify-center gap-5 px-4 py-8">
      {diagnosis && resolvedProjectId ? (
        <div className="w-full">
          <ProblemBox projectId={resolvedProjectId} diagnosis={diagnosis} />
        </div>
      ) : null}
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
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                    idx < PIPELINE_STEPS.length - 1 ? HEALTH.online.tone : health.tone
                  }`}
                >
                  {idx < PIPELINE_STEPS.length - 1 ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <HealthIcon className={`h-3.5 w-3.5 ${HealthIcon === LoaderCircle ? "animate-spin" : ""}`} />
                  )}
                  {t(step)}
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
              className={`relative mb-5 flex h-16 w-16 items-center justify-center rounded-full border ${health.tone}`}
            >
              <HealthIcon className={`relative h-8 w-8 stroke-[2.2] ${HealthIcon === LoaderCircle ? "animate-spin" : ""}`} />
            </motion.div>

            <h1 className="m-0 text-2xl font-semibold tracking-tight text-(--dashboard-text)">
              {resolvedProjectName}{" "}
              <span className={online ? "text-[var(--success-fg)]" : undefined}>{t(health.title)}</span>
            </h1>

            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-(--dashboard-muted)">
              {t(health.text)}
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
              {normalizedRootDir && normalizedRootDir !== "." ? (
                <div className="mt-1 truncate font-mono text-[11px] text-(--dashboard-muted)">
                  dir: {normalizedRootDir}
                </div>
              ) : (
                <div className="mt-1 truncate font-mono text-[11px] text-(--dashboard-muted)">
                  {resolvedPort ? `port :${resolvedPort}` : t("managed runtime")}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel)/95 p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-(--dashboard-muted)">
                <Boxes className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                {t("Architecture")}
              </div>
              <div className="mt-1.5 text-sm font-semibold text-(--dashboard-text)">
                Monolith
              </div>
              <div className="mt-1 truncate text-[11px] text-(--dashboard-muted)">
                {resolvedFramework}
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
                branch: {resolvedBranch}
              </div>
            </div>

            <div className={`rounded-2xl border p-4 ${health.tone}`}>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t("Cluster Health")}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold">
                <span className={`h-2 w-2 rounded-full ${health.dot}`} />
                {t(health.label)}
              </div>
              <div className="mt-1 text-[11px]">
                {t(health.note)}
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
          {/* Left: Application Summary */}
          <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel-soft)/60 p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-(--dashboard-text)" />
                <h2 className="text-sm font-semibold text-(--dashboard-text)">
                  {t("Application Service")}
                </h2>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${health.tone}`}>
                {t(health.label)}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3.5 py-3">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-(--dashboard-text)">
                  {resolvedProjectName}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-(--dashboard-muted)">
                  {resolvedFramework} · port {resolvedPort}
                  {normalizedRootDir && normalizedRootDir !== "." ? ` · ${normalizedRootDir}` : ""}
                </div>
              </div>
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${health.tone}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${health.dot}`} />
                {copies}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-xs text-(--dashboard-muted)">
              {[
                "Review live application pods, replica health, and HTTPS ingress routing.",
                "Inspect automated container vulnerability scans, image signing, and code quality metrics.",
                "Configure environment variables, custom domains, or trigger zero-downtime redeployments anytime.",
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                  <span className="leading-relaxed">{line}</span>
                </div>
              ))}
            </div>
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
                  {t("Your application is live and synced. Jump straight into runtime observability, security reports, or code quality below.")}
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

            {online ? (
              <div className="flex items-center gap-2 border-t border-(--dashboard-border) pt-3 text-[11px] text-(--dashboard-muted)">
                <Activity className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                {t("GitOps synced & signed — ready for live cluster traffic.")}
              </div>
            ) : null}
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
            {primaryPublicUrl && online && (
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
