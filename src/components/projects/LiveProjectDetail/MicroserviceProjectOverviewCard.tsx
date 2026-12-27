"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
} from "lucide-react";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import { formatDeploymentAge } from "@/lib/database-deployment-ui";
import { typography } from "@/styles/typography";
import { normalizeWebTarget } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type MetricBoxProps = {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  actionButtons?: React.ReactNode;
  className?: string;
};

function MetricBox({
  label,
  value,
  icon,
  actionButtons,
  className,
}: MetricBoxProps) {
  const { t } = useDashboardI18n();
  return (
    <div
      className={`a8s-glass-subcard rounded-xl flex flex-col justify-between gap-1.5 px-4 py-3 transition-colors hover:border-[var(--app-border-strong)] relative ${className || ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          {icon}
          <span>{t(label)}</span>
        </div>
        {actionButtons ? (
          <div className="flex items-center gap-1">{actionButtons}</div>
        ) : null}
      </div>
      <div
        className="truncate text-sm font-semibold"
        style={{
          color: "var(--dashboard-text)",
          minHeight: 20,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function getFrameworkLogoPath(framework: string | null | undefined): string | null {
  if (!framework) return null;
  const fw = framework.trim().toLowerCase();
  if (fw.includes("next")) return "/deploy_icon/Next-js.svg";
  if (fw.includes("react")) return "/deploy_icon/React_light_dark/React_dark.svg";
  if (fw.includes("node")) return "/deploy_icon/Node.js.svg";
  if (fw.includes("express")) return "/deploy_icon/Express.js_light_dark/Express.js_dark.svg";
  if (fw.includes("nest")) return "/deploy_icon/nestjs.svg";
  if (fw.includes("angular")) return "/deploy_icon/angular.svg";
  if (fw.includes("laravel")) return "/deploy_icon/laravel.svg";
  if (fw.includes("spring")) return "/deploy_icon/spring.svg";
  if (fw.includes("fastapi")) return "/deploy_icon/fastapi.svg";
  if (fw.includes("flask")) return "/deploy_icon/flask_api.png";
  return null;
}

function resolveEndpointState(
  status: string,
  readinessReady: boolean | null,
  deployUrl?: string | null,
) {
  const normalizedStatus = status.trim().toUpperCase();

  if (
    normalizedStatus === "FAILED" ||
    normalizedStatus === "ERROR" ||
    normalizedStatus === "UNHEALTHY"
  ) {
    return {
      tone: "failed" as const,
      badge: "Failed",
      summary: "No public endpoint published",
      detail: "The last deployment did not finish successfully.",
    };
  }

  if (readinessReady && deployUrl) {
    return {
      tone: "ready" as const,
      badge: "Live",
      summary: deployUrl,
      detail: "Public endpoint is available.",
    };
  }

  return {
    tone: "pending" as const,
    badge: "Pending",
    summary: "Public endpoint is still being prepared",
    detail: "We will show the deploy URL here after the workspace becomes ready.",
  };
}

type MicroserviceProjectOverviewCardProps = {
  projectName: string;
  status: string;
  branch?: string;
  deployUrl?: string | null;
  updatedAt?: string;
  alias?: string | null;
  operatorNote?: string | null;
  actions?: React.ReactNode;
  version?: string | null;
  framework?: string | null;
  metaSummary?: string | null;
  readinessReady?: boolean | null;
};

export function MicroserviceProjectOverviewCard({
  projectName,
  status,
  branch = "main",
  deployUrl,
  updatedAt,
  alias,
  operatorNote,
  actions,
  version,
  framework,
  metaSummary,
  readinessReady = null,
}: MicroserviceProjectOverviewCardProps) {
  const { t } = useDashboardI18n();
  const statusPalette = getLiveMonolithProjectStatusPalette(status);
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const frameworkLogo = useMemo(() => getFrameworkLogoPath(framework), [framework]);
  const endpointState = useMemo(
    () => resolveEndpointState(status, readinessReady, deployUrl),
    [deployUrl, readinessReady, status],
  );
  const formattedDeployUrl = useMemo(() => {
    if (!deployUrl) return "";
    return normalizeWebTarget(deployUrl) || deployUrl;
  }, [deployUrl]);

  const handleCopyEndpoint = async () => {
    if (!deployUrl) return;
    try {
      await navigator.clipboard.writeText(deployUrl);
      setCopiedEndpoint(true);
      setTimeout(() => setCopiedEndpoint(false), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  return (
    <div className="a8s-glass-card relative rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="a8s-glass-elevated rounded-xl flex items-center justify-center overflow-hidden w-12 h-12 shrink-0 relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={frameworkLogo || "/logo/a8s-cloud-logo.png"}
              alt="Project Logo"
              className="w-7 h-7 object-contain"
              loading="lazy"
            />
          </div>

          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="m-0 truncate tracking-tight"
                style={{ ...typography.title, fontSize: 20, fontWeight: 600, lineHeight: 1.2 }}
              >
                {projectName}
                {alias ? (
                  <span className="ml-2 text-sm font-medium text-muted-foreground opacity-70">
                    ({alias})
                  </span>
                ) : null}
              </h1>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  background: statusPalette.background,
                  color: statusPalette.text,
                  border: `1px solid ${statusPalette.border}`,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: statusPalette.text }}
                />
                {t(statusPalette.label)}
              </span>
              <span className="inline-flex items-center rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                Microservices
              </span>
            </div>

            <div className="text-xs text-muted">
              {t(metaSummary) || t("Microservices Workspace · Version {0}", [version || "N/A"])}
            </div>
          </div>
        </div>

        {actions}
      </div>

      {operatorNote ? (
        <div className="a8s-glass-tray text-xs text-[var(--app-text)] px-3.5 py-2.5 rounded-xl">
          <span className="font-semibold text-[var(--app-text-muted)] mr-2">{t("Operator Note:")}</span>
          {t(operatorNote)}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 w-full">
        <MetricBox
          className="sm:col-span-4"
          label={t("Public Endpoint")}
          value={
            <div className="flex items-center gap-2 min-w-0">
              {endpointState.tone === "ready" && deployUrl ? (
                <a
                  href={formattedDeployUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline text-primary transition-colors truncate font-mono text-xs"
                >
                  {deployUrl}
                </a>
              ) : deployUrl ? (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate font-mono text-xs opacity-80">
                    {deployUrl}
                  </span>
                  <span className="shrink-0 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-2 py-0.2 text-[11px] font-medium text-muted">
                    {endpointState.tone === "failed" ? t("Not live") : t("Preparing")}
                  </span>
                </div>
              ) : (
                <span className="truncate text-xs font-medium text-muted">
                  {t(endpointState.summary)}
                </span>
              )}
            </div>
          }
          icon={<Globe size={12} className="text-emerald-700 dark:text-emerald-300" />}
          actionButtons={
            deployUrl ? (
              <>
                <button
                  type="button"
                  onClick={handleCopyEndpoint}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-[var(--glass-tray-bg)] text-[var(--app-text-muted)] hover:text-[var(--app-text)] transition-colors cursor-pointer"
                  title={copiedEndpoint ? t("Copied") : t("Copy URL")}
                >
                  {copiedEndpoint ? (
                    <Check size={12} className="text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <Copy size={12} />
                  )}
                </button>
                {endpointState.tone === "ready" ? (
                  <a
                    href={formattedDeployUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-[var(--glass-tray-bg)] text-[var(--app-text-muted)] hover:text-[var(--app-text)] transition-colors"
                    title={t("Open public endpoint")}
                  >
                    <ExternalLink size={12} />
                  </a>
                ) : null}
              </>
            ) : undefined
          }
        />
        <MetricBox
          className="sm:col-span-1"
          label={t("Source Branch")}
          value={<span className="font-mono text-xs">{branch}</span>}
          icon={<GitBranch size={12} className="text-soft" />}
        />
        <MetricBox
          className="sm:col-span-1"
          label={t("Last Updated")}
          value={<span className="text-xs">{updatedAt ? t(formatDeploymentAge(updatedAt)) : t("Unknown")}</span>}
          icon={<Clock size={12} className="text-sky-700 dark:text-sky-300" />}
        />
      </div>
    </div>
  );
}
