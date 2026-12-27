"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { RefreshCw, ServerCrash } from "lucide-react";
import {
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

export const sectionLabels = {
  deployments: "Deployments",
  logs: "Logs",
  analytics: "Analytics",
  codeQuality: "Code Quality",
  securityReport: "Security Report",
  environmentVariables: "Environment Variables",
  domains: "Domains",
  settings: "Settings",
} as const;

/** One label and value. Lay several out in a grid inside a single surface. */
export function DetailField({
  label,
  value,
  fullWidth = false,
  monospace = false,
  action,
}: {
  label: string;
  value: string;
  fullWidth?: boolean;
  monospace?: boolean;
  action?: ReactNode;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className={cn("grid min-w-0 content-start gap-0.5", fullWidth && "col-span-full")}>
      <span className="text-xs text-muted">{t(label)}</span>
      <div className="flex min-w-0 items-start justify-between gap-3">
        <span
          className={cn(
            "min-w-0 text-[13px] font-medium tabular-nums text-content [overflow-wrap:anywhere]",
            monospace && "font-mono font-normal",
          )}
        >
          {t(value)}
        </span>
        {action ? <span className="shrink-0">{action}</span> : null}
      </div>
    </div>
  );
}

export function WorkspaceStat({
  label,
  value,
  description,
}: {
  label: string;
  value: ReactNode;
  description?: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="grid min-w-0 content-start gap-0.5">
      <span className="text-xs text-muted">{t(label)}</span>
      <strong className="text-base font-semibold tabular-nums text-content">
        {typeof value === "string" ? t(value) : value}
      </strong>
      {description ? (
        <span className="text-[13px] text-muted">{t(description)}</span>
      ) : null}
    </div>
  );
}

export function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: { text: string; border: string; background: string };
}) {
  const { t } = useDashboardI18n();
  return (
    <span
      className="inline-flex items-center justify-center"
      style={{
        minHeight: 26,
        padding: "0 10px",
        borderRadius: 9999,
        border: `1px solid ${tone.border}`,
        background: tone.background,
        color: tone.text,
        fontSize: 14,
      }}
    >
      {t(label)}
    </span>
  );
}

export function EmptySection({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <EmptyState framed title={t(title)} description={t(body)} />
  );
}

export function WorkspaceLoadingState({
  label = "Loading workspace...",
}: {
  label?: string;
} = {}) {
  const { t } = useDashboardI18n();
  return (
    <div role="status" className="grid w-full grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid grid-cols-1 gap-2.5">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </div>
        <span className="text-[13px] text-muted">{t(label)}</span>
      </div>
      <div className="a8s-glass-card grid gap-6 rounded-2xl p-6">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="grid grid-cols-1 gap-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function WorkspaceErrorState({
  title = "Could not load project",
  message,
  onRetry,
  reconnecting = false,
  autoRetryTransient = true,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  reconnecting?: boolean;
  autoRetryTransient?: boolean;
}) {
  const { t } = useDashboardI18n();
  const [autoAttempts, setAutoAttempts] = useState(0);
  const isTransient = Boolean(
    message &&
      /service unavailable|bad gateway|gateway timeout|503|502|504|failed to fetch|network|econnrefused/i.test(
        message,
      ),
  );
  const isAutoRetrying =
    !reconnecting && autoRetryTransient && Boolean(onRetry) && isTransient && autoAttempts < 5;

  useEffect(() => {
    if (!isAutoRetrying || !onRetry) return;
    const timer = window.setTimeout(() => {
      setAutoAttempts((prev) => prev + 1);
      onRetry();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [isAutoRetrying, autoAttempts, onRetry]);

  if (reconnecting || isAutoRetrying) {
    return (
      <WorkspaceLoadingState label={t("Service is restarting — reconnecting automatically...")} />
    );
  }

  return (
    <EmptyState
      framed
      tone="danger"
      icon={ServerCrash}
      title={t(title)}
      description={t(message)}
      action={
        onRetry ? (
          <button
            type="button"
            onClick={() => {
              setAutoAttempts(0);
              onRetry();
            }}
            className="a8s-btn-glass h-9 px-4 text-[13px]"
          >
            <RefreshCw size={14} />
            {t("Retry")}
          </button>
        ) : null
      }
    />
  );
}

export function WorkspaceNotFoundState() {
  const { t } = useDashboardI18n();
  return (
    <EmptyState
      framed
      title={t("Project not found")}
      description={t("This project route does not match a current database, monolith, or microservice workspace item.")}
      action={
        <Link href="/dashboard" className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
          {t("Back to projects")}
        </Link>
      }
    />
  );
}

export function WorkspacePageHeader({
  projectId: _projectId,
  projectName: _projectName,
  sectionLabel: _sectionLabel,
}: {
  projectId: string;
  projectName: string;
  sectionLabel: string;
}) {
  // Breadcrumb (Projects / <projectName>) is now integrated directly into the top DashboardShell banner.
  return null;
}

export function WorkspaceSectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <div className="grid min-w-0 flex-[1_1_320px] gap-0.5">
        <h3 className="m-0 text-[15px] font-semibold text-content">{t(title)}</h3>
        <p className="m-0 max-w-[72ch] text-[13px] leading-relaxed text-muted">{t(description)}</p>
      </div>
      {actions}
    </div>
  );
}

export { WorkspaceSurface };

export function actionButtonStyle(
  emphasis: "default" | "accent" = "default",
): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    whiteSpace: "nowrap",
    verticalAlign: "middle",
    flexShrink: 0,
    minHeight: 36,
    padding: "0 14px",
    borderRadius: 9999,
    border:
      emphasis === "accent"
        ? "1px solid transparent"
        : "1px solid var(--app-border-strong)",
    background:
      emphasis === "accent"
        ? "var(--primary-fill)"
        : "var(--glass-elevated-bg)",
    color:
      emphasis === "accent"
        ? "#ffffff"
        : "var(--dashboard-text)",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
  };
}
