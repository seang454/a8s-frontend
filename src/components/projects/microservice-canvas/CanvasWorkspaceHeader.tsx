"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Boxes, Plus, Rocket, ShieldCheck } from "lucide-react";
import { TargetClusterSelector } from "@/components/projects/TargetClusterSelector";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type CanvasWorkspaceHeaderProps = {
  description?: string;
  onAddServices: () => void;
  canDeploy: boolean;
  deployLabel: string;
  isDeploying: boolean;
  onDeploy: () => void;
  enableCodeQualityScan?: boolean;
  onToggleCodeQualityScan?: (next: boolean) => void;
  enableSecurityReport?: boolean;
  onToggleSecurityReport?: (next: boolean) => void;
  title?: string;
  variant?: "standalone" | "embedded";
};

function SecurityQualityMenu({
  enableCodeQualityScan,
  onToggleCodeQualityScan,
  enableSecurityReport,
  onToggleSecurityReport,
}: {
  enableCodeQualityScan: boolean;
  onToggleCodeQualityScan?: (next: boolean) => void;
  enableSecurityReport: boolean;
  onToggleSecurityReport?: (next: boolean) => void;
}) {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const enabledCount =
    (enableSecurityReport ? 1 : 0) + (enableCodeQualityScan ? 1 : 0);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  if (!onToggleCodeQualityScan && !onToggleSecurityReport) {
    return null;
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="a8s-btn-glass h-9 px-3 text-xs font-semibold"
        aria-expanded={open}
      >
        <ShieldCheck size={14} className="text-emerald-700 dark:text-emerald-300" />
        <span>{t("Checks")}</span>
        <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-[11px] font-semibold text-primary">
          {enabledCount}/2
        </span>
      </button>

      {open ? (
        <div
          className="a8s-pop absolute right-0 top-[calc(100%+8px)] z-[90] w-80 rounded-xl border border-[var(--app-border)] bg-white p-3.5 shadow-[var(--glass-panel-shadow)] dark:bg-[#0f172a]"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--app-border)] pb-2">
            <div>
              <p className="m-0 text-xs font-semibold text-content">
                {t("Security & Quality Checks")}
              </p>
              <p className="m-0 text-[11px] text-muted">
                {t("Choose automated checks to run during this deploy.")}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5">
            {onToggleSecurityReport ? (
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--app-border)] p-2.5 transition hover:border-primary/40">
                <div className="grid gap-0.5">
                  <span className="text-xs font-semibold text-content">
                    {t("Container Vulnerability Scan & Report")}
                  </span>
                  <span className="text-[11px] leading-snug text-muted">
                    {t("Scan built container images for CVEs and archive findings in Security Hub.")}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={enableSecurityReport}
                  onChange={(e) => onToggleSecurityReport(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
                />
              </label>
            ) : null}

            {onToggleCodeQualityScan ? (
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--app-border)] p-2.5 transition hover:border-primary/40">
                <div className="grid gap-0.5">
                  <span className="text-xs font-semibold text-content">
                    {t("Code Quality & Static Analysis")}
                  </span>
                  <span className="text-[11px] leading-snug text-muted">
                    {t("Analyze source code for bugs, code smells, and quality gates before rollout.")}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={enableCodeQualityScan}
                  onChange={(e) => onToggleCodeQualityScan(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
                />
              </label>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CanvasWorkspaceHeader({
  description,
  onAddServices,
  canDeploy,
  deployLabel,
  isDeploying,
  onDeploy,
  enableCodeQualityScan = false,
  onToggleCodeQualityScan,
  enableSecurityReport = true,
  onToggleSecurityReport,
  title = "Service Architecture",
  variant = "standalone",
}: CanvasWorkspaceHeaderProps) {
  const { t } = useDashboardI18n();
  if (variant === "embedded") {
    return (
      <div className="a8s-glass-card flex flex-col gap-3 rounded-2xl px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary">
              {t("Architecture")}
            </span>
          </div>
          <p className="m-0 max-w-2xl text-xs leading-relaxed text-muted">
            {t(description) || t("Update services and relationships here, then redeploy when ready.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TargetClusterSelector variant="compact" workloadKind="microservice" />
          <SecurityQualityMenu
            enableCodeQualityScan={enableCodeQualityScan}
            onToggleCodeQualityScan={onToggleCodeQualityScan}
            enableSecurityReport={enableSecurityReport}
            onToggleSecurityReport={onToggleSecurityReport}
          />
          <button
            type="button"
            onClick={onAddServices}
            className="a8s-btn-glass h-9 px-3.5 text-xs font-semibold cursor-pointer"
          >
            <Plus size={14} className="text-primary" />
            {t("Add Services")}
          </button>

          <button
            type="button"
            onClick={onDeploy}
            disabled={!canDeploy || isDeploying}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all ${
              canDeploy && !isDeploying
                ? "a8s-btn-primary cursor-pointer"
                : "border border-[var(--app-border)] bg-[var(--app-surface-strong)] text-muted opacity-70 cursor-not-allowed"
            }`}
          >
            <Rocket size={14} />
            {t(deployLabel)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <header className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href="/project/new/import"
          className="a8s-btn-glass h-9 w-9 shrink-0 no-underline"
          aria-label={t("Back to repository scan")}
        >
          <ArrowLeft size={15} />
        </Link>

        <div className="grid min-w-0 gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="m-0 text-sm font-semibold tracking-[-0.03em] text-content">
              {t(title)}
            </h1>
            <span className="inline-flex h-5.5 items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary">
              <Boxes size={10} />
              {t("Step 4 of 4")}
            </span>
          </div>
          <p className="m-0 truncate text-xs text-muted">
            {t(description) || t("Arrange services, connect dependencies, inspect settings, and deploy.")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TargetClusterSelector variant="compact" workloadKind="microservice" />
        <SecurityQualityMenu
          enableCodeQualityScan={enableCodeQualityScan}
          onToggleCodeQualityScan={onToggleCodeQualityScan}
          enableSecurityReport={enableSecurityReport}
          onToggleSecurityReport={onToggleSecurityReport}
        />
        <button
          type="button"
          onClick={onAddServices}
          className="a8s-btn-glass h-9 px-3.5 text-xs font-semibold"
        >
          <Plus size={14} className="text-primary" />
          {t("Add Services")}
        </button>

        <button
          type="button"
          onClick={onDeploy}
          disabled={!canDeploy || isDeploying}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all ${
            canDeploy && !isDeploying
              ? "a8s-btn-primary cursor-pointer"
              : "border border-[var(--app-border)] bg-[var(--app-surface-strong)] text-muted opacity-70 cursor-not-allowed"
          }`}
        >
          <Rocket size={14} />
          {t(deployLabel)}
        </button>
      </div>
    </header>
  );
}
