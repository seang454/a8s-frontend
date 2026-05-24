"use client";

import { useMemo, useState } from "react";
import { 
  Globe, 
  GitBranch, 
  Clock, 
  Copy, 
  Check, 
  ExternalLink 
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

function MetricBox({ label, value, icon, actionButtons, className }: MetricBoxProps) {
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
        <div className="flex items-center gap-1.5 opacity-60" style={{ ...typography.caption, fontSize: 11 }}>
          {icon}
          <span>{label}</span>
        </div>
        {actionButtons && (
          <div className="flex items-center gap-1 opacity-0 group-hover/metric:opacity-100 transition-opacity">
            {actionButtons}
          </div>
        )}
      </div>
      <div style={{ ...typography.bodySm, fontWeight: 500, color: "var(--dashboard-text)", fontSize: 13, minHeight: 20 }} className="truncate">
        {value}
      </div>
    </div>
  );
}

function getFrameworkLogoPath(framework: string | null | undefined): string | null {
  if (!framework) return null;
  const fw = framework.trim().toLowerCase();
  if (fw.includes("next")) {
    return "/deploy_icon/Next-js.svg";
  }
  if (fw.includes("react")) {
    return "/deploy_icon/React_light_dark/React_dark.svg";
  }
  if (fw.includes("node")) {
    return "/deploy_icon/Node.js.svg";
  }
  if (fw.includes("express")) {
    return "/deploy_icon/Express.js_light_dark/Express.js_dark.svg";
  }
  if (fw.includes("nest")) {
    return "/deploy_icon/nestjs.svg";
  }
  if (fw.includes("angular")) {
    return "/deploy_icon/angular.svg";
  }
  if (fw.includes("laravel")) {
    return "/deploy_icon/laravel.svg";
  }
  if (fw.includes("spring")) {
    return "/deploy_icon/spring.svg";
  }
  if (fw.includes("fastapi")) {
    return "/deploy_icon/fastapi.svg";
  }
  if (fw.includes("flask")) {
    return "/deploy_icon/flask_api.png";
  }
  return null;
}

type MonolithProjectOverviewCardProps = {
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
};

export function MonolithProjectOverviewCard({
  projectName,
  status,
  branch = "master",
  deployUrl,
  updatedAt,
  alias,
  operatorNote,
  actions,
  version,
  framework,
  metaSummary,
}: MonolithProjectOverviewCardProps) {
  const statusPalette = getLiveMonolithProjectStatusPalette(status);
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const frameworkLogo = useMemo(() => getFrameworkLogoPath(framework), [framework]);

  const formattedDeployUrl = useMemo(() => {
    if (!deployUrl) return "Resolving...";
    return normalizeWebTarget(deployUrl) || deployUrl;
  }, [deployUrl]);

  const formattedDeployUrlClean = useMemo(() => {
    if (!deployUrl) return "";
    let url = deployUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }
    return url.replace(/\/$/, "");
  }, [deployUrl]);

  const candidates = useMemo(() => {
    if (!formattedDeployUrlClean) return [];
    return [
      `${formattedDeployUrlClean}/favicon.ico`,
      `${formattedDeployUrlClean}/favicon.png`,
      `${formattedDeployUrlClean}/logo.png`,
      `${formattedDeployUrlClean}/logo.svg`,
      `${formattedDeployUrlClean}/logo.jpg`,
      `https://api.microlink.io/?url=${encodeURIComponent(formattedDeployUrlClean)}&embed=logo.url`
    ];
  }, [formattedDeployUrlClean]);

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [useFrameworkFallback, setUseFrameworkFallback] = useState(false);
  const [usePlatformFallback, setUsePlatformFallback] = useState(false);
  const [prevDeployUrl, setPrevDeployUrl] = useState(deployUrl);

  if (deployUrl !== prevDeployUrl) {
    setPrevDeployUrl(deployUrl);
    setCandidateIndex(0);
    setUseFrameworkFallback(false);
    setUsePlatformFallback(false);
  }

  const currentLogoSrc = useMemo(() => {
    if (!deployUrl) {
      if (frameworkLogo && !usePlatformFallback) return frameworkLogo;
      return "/logo/a8s-logo.png";
    }

    if (usePlatformFallback) {
      return "/logo/a8s-logo.png";
    }

    if (useFrameworkFallback) {
      if (frameworkLogo) return frameworkLogo;
      return "/logo/a8s-logo.png";
    }

    if (candidateIndex < candidates.length) {
      return candidates[candidateIndex];
    }

    if (frameworkLogo) return frameworkLogo;
    return "/logo/a8s-logo.png";
  }, [deployUrl, candidateIndex, candidates, frameworkLogo, useFrameworkFallback, usePlatformFallback]);

  const handleLogoError = () => {
    if (currentLogoSrc === "/logo/a8s-logo.png") {
      return;
    }

    if (!useFrameworkFallback && !usePlatformFallback && candidateIndex < candidates.length) {
      if (candidateIndex + 1 < candidates.length) {
        setCandidateIndex(prev => prev + 1);
      } else {
        setUseFrameworkFallback(true);
      }
    } else if (useFrameworkFallback) {
      setUsePlatformFallback(true);
    }
  };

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
        background: "linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%)",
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
                src={currentLogoSrc}
                alt="Project Logo"
                className="w-8 h-8 object-contain"
                onError={handleLogoError}
                loading="lazy"
              />
            </div>
            
            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="m-0 truncate" style={{ ...typography.title, fontSize: 22, fontWeight: 700 }}>
                  {projectName}
                  {alias && (
                    <span className="ml-3 text-lg font-medium text-muted-foreground opacity-70">
                      ({alias})
                    </span>
                  )}
                </h1>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span 
                    className="px-2 py-0.5 rounded-full type-caption weight-bold"
                    style={{
                      background: statusPalette.background,
                      color: statusPalette.text,
                      border: `1px solid ${statusPalette.border}`,
                      fontSize: 10,
                    }}
                  >
                    {statusPalette.label}
                  </span>
                </div>
              </div>
              <div style={{ ...typography.bodySm, opacity: 0.6, fontSize: 13, marginTop: 2 }}>
                {metaSummary || `Monolith Application · Version ${version || "N/A"}`}
              </div>
            </div>
          </div>
          {actions}
        </div>
        
        {operatorNote && (
          <div className="text-sm text-foreground/80 bg-black/20 p-3 rounded-lg border border-white/5">
            <span className="font-semibold text-white/50 mr-2">Operator Note:</span>
            {operatorNote}
          </div>
        )}
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-5 lg:grid-cols-6 gap-2.5 w-full">
            <MetricBox 
              className="sm:col-span-3 lg:col-span-4"
              label="Public Endpoint" 
              value={
                deployUrl ? (
                  <a 
                    href={formattedDeployUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="hover:underline text-[var(--dashboard-accent)] transition-colors"
                  >
                    {deployUrl}
                  </a>
                ) : (
                  "Resolving..."
                )
              } 
              icon={<Globe size={14} />} 
              actionButtons={
                deployUrl ? (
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
                      {copiedEndpoint ? <Check size={12} className="text-[var(--dashboard-accent)]" /> : <Copy size={12} />}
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
