"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import { formatDeploymentAge } from "@/lib/database-deployment-ui";
import { normalizeWebTarget } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  runtime?: string | null;
  autoDeploy?: boolean;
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
  runtime,
  autoDeploy,
}: MonolithProjectOverviewCardProps) {
  const { t } = useDashboardI18n();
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
      return "/logo/a8s-cloud-logo.png";
    }

    if (usePlatformFallback) {
      return "/logo/a8s-cloud-logo.png";
    }

    if (useFrameworkFallback) {
      if (frameworkLogo) return frameworkLogo;
      return "/logo/a8s-cloud-logo.png";
    }

    if (candidateIndex < candidates.length) {
      return candidates[candidateIndex];
    }

    if (frameworkLogo) return frameworkLogo;
    return "/logo/a8s-cloud-logo.png";
  }, [deployUrl, candidateIndex, candidates, frameworkLogo, useFrameworkFallback, usePlatformFallback]);

  const handleLogoError = () => {
    if (currentLogoSrc === "/logo/a8s-cloud-logo.png") {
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


  const facts = [
    { label: "Branch", value: branch },
    { label: t("Version"), value: version || t("No builds yet") },
    ...(runtime ? [{ label: "Runtime", value: runtime }] : []),
    ...(autoDeploy === undefined
      ? []
      : [{ label: t("Auto Deploy"), value: autoDeploy ? t("Enabled") : t("Manual") }]),
    { label: t("Last Updated"), value: t(updatedAt ? formatDeploymentAge(updatedAt) : "Unknown") },
  ];

  return (
    <section className="a8s-glass-card rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 sm:p-6">
        <div className="flex min-w-0 flex-[1_1_320px] items-center gap-4">
          <span className="inline-flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-(--app-surface-strong)">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentLogoSrc}
              alt=""
              className="size-8 object-contain"
              onError={handleLogoError}
              loading="lazy"
            />
          </span>
          <div className="grid min-w-0 grid-cols-1 gap-1">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
              <h2 className="m-0 truncate text-xl font-semibold tracking-[-0.01em] text-content">
                {projectName}
                {alias ? <span className="font-normal text-muted"> ({alias})</span> : null}
              </h2>
              <span
                className="inline-flex items-center gap-1.5 text-[13px] font-medium"
                style={{ color: statusPalette.text }}
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                {t(statusPalette.label)}
              </span>
            </div>
            {deployUrl ? (
              <div className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
                <a
                  href={formattedDeployUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-primary hover:underline"
                >
                  {deployUrl.replace(/^https?:\/\//i, "")}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEndpoint}
                  className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted transition-colors hover:bg-(--app-surface-strong) hover:text-content"
                  aria-label={copiedEndpoint ? t("Copied") : t("Copy URL")}
                  title={copiedEndpoint ? t("Copied") : t("Copy URL")}
                >
                  {copiedEndpoint ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </div>
            ) : (
              <span className="text-[13.5px] text-muted">{t("Preparing HTTPS host")}</span>
            )}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>

      <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-(--app-border) px-5 py-4 sm:grid-cols-3 sm:px-6 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
        {facts.map((fact) => (
          <div key={fact.label} className="min-w-0">
            <dt className="text-xs text-muted">{fact.label}</dt>
            <dd className="m-0 mt-0.5 truncate text-[13px] font-medium tabular-nums text-content">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      {operatorNote ? (
        <p className="m-0 border-t border-(--app-border) px-5 py-4 text-[13px] text-soft sm:px-6">
          <span className="font-medium text-content">{t("Operator Note:")}</span> {t(operatorNote)}
        </p>
      ) : null}
    </section>
  );
}
