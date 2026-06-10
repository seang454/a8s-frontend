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
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { normalizeWebTarget } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";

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
  return (
    <div
      className={`flex flex-col gap-1 p-3 transition-all hover:bg-white/4 relative group/metric ${className || ""}`}
      style={{
        borderRadius: borderRadius.lg,
        border: "1px solid rgba(255, 255, 255, 0.05)",
        background: "rgba(255, 255, 255, 0.03)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-1.5 opacity-60"
          style={{ ...typography.caption, fontSize: 16 }}
        >
          {icon}
          <span>{label}</span>
        </div>
        {actionButtons ? (
          <div className="flex items-center gap-1 opacity-0 group-hover/metric:opacity-100 transition-opacity">
            {actionButtons}
          </div>
        ) : null}
      </div>
      <div
        style={{
          ...typography.bodySm,
          fontWeight: 500,
          color: "var(--dashboard-text)",
          fontSize: 16,
          minHeight: 20,
        }}
        className="truncate"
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
    <div
      className="p-5 flex flex-col gap-5 shadow-md"
      style={{
        borderRadius: borderRadius.xl,
        border: "1px solid rgba(255, 255, 255, 0.08)",
        background:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div
              className="flex items-center justify-center overflow-hidden w-14 h-14 relative"
              style={{
                borderRadius: borderRadius.lg,
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--dashboard-border)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frameworkLogo || "/logo/a8s-logo.png"}
                alt="Project Logo"
                className="w-8 h-8 object-contain"
                loading="lazy"
              />
            </div>

            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1
                  className="m-0 truncate"
                  style={{ ...typography.title, fontSize: 22, fontWeight: 700 }}
                >
                  {projectName}
                  {alias ? (
                    <span className="ml-3 text-lg font-medium text-muted-foreground opacity-70">
                      ({alias})
                    </span>
                  ) : null}
                </h1>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="px-2 py-0.5 rounded-full type-caption weight-bold"
                    style={{
                      background: statusPalette.background,
                      color: statusPalette.text,
                      border: `1px solid ${statusPalette.border}`,
                      fontSize: 16,
                    }}
                  >
                    {statusPalette.label}
                  </span>
                </div>
              </div>
              <div
                style={{
                  ...typography.bodySm,
                  opacity: 0.6,
                  fontSize: 16,
                  marginTop: 2,
                }}
              >
                {metaSummary || `Microservices Workspace · Version ${version || "N/A"}`}
              </div>
            </div>
          </div>
          {actions}
        </div>

        {operatorNote ? (
          <div className="text-base text-foreground/80 bg-black/20 p-3 rounded-lg border border-white/5">
            <span className="font-semibold text-white/50 mr-2">Operator Note:</span>
            {operatorNote}
          </div>
        ) : null}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-5 lg:grid-cols-6 gap-2.5 w-full">
            <MetricBox
              className="sm:col-span-3 lg:col-span-4"
              label="Public Endpoint"
              value={
                <div className="grid gap-1">
                  <div className="flex items-center gap-2 min-w-0">
                  
                    {endpointState.tone === "ready" && deployUrl ? (
                      <a
                        href={formattedDeployUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline transition-colors truncate"
                      >
                        {deployUrl}
                      </a>
                    ) : (
                      <span
                        className="truncate"
                      >
                        {endpointState.summary}
                      </span>
                    )}
                  </div>
                </div>
              }
              icon={<Globe size={14} />}
              actionButtons={
                endpointState.tone === "ready" && deployUrl ? (
                  <>
                    <a
                      href={formattedDeployUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-5 w-5 items-center justify-center border-0 text-muted hover:text-white transition-colors"
                      title="Open external link"
                    >
                      <ExternalLink size={12} />
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEndpoint}
                      className="inline-flex h-5 w-5 items-center justify-center border-0 text-muted hover:text-white transition-colors"
                      title={copiedEndpoint ? "Copied" : "Copy URL"}
                    >
                      {copiedEndpoint ? (
                        <Check size={12} className="text-(--dashboard-accent)" />
                      ) : (
                        <Copy size={12} />
                      )}
                    </button>
                  </>
                ) : undefined
              }
            />
            <MetricBox
              className="sm:col-span-1 lg:col-span-1"
              label="Source Branch"
              value={branch}
              icon={<GitBranch size={14} />}
            />
            <MetricBox
              className="sm:col-span-1 lg:col-span-1"
              label="Last Updated"
              value={updatedAt ? formatDeploymentAge(updatedAt) : "Unknown"}
              icon={<Clock size={14} />}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
