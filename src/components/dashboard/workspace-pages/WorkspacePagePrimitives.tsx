"use client";

import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { PageHeader } from "@/components/ui/page-header";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function workspaceSurfaceStyle(): CSSProperties {
  return {
    borderRadius: 16,
    border: "1px solid var(--glass-card-border)",
    background: "var(--glass-card-bg)",
    boxShadow: "var(--glass-card-shadow)",
  };
}

export function workspacePageTitleStyle(): CSSProperties {
  return {
    color: "var(--dashboard-text)",
    fontSize: 20,
    fontWeight: "var(--font-weight-bold)",
    lineHeight: 1.3,
    letterSpacing: "-0.01em",
  };
}

export function WorkspacePageHeader({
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
    <PageHeader title={t(title)} description={t(description)} actions={actions} />
  );
}

export function WorkspaceMetricCard({
  label,
  value,
  tone,
  icon: Icon,
  compact = false,
}: {
  label: string;
  value: ReactNode;
  tone: string;
  icon?: LucideIcon;
  compact?: boolean;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="grid grid-cols-1 gap-2"
      style={{
        ...workspaceSurfaceStyle(),
        padding: compact ? "12px 14px" : "16px 18px",
      }}
    >
      <span
        className="type-caption flex items-center justify-between gap-2"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: 0,
        }}
      >
        {t(label)}
        {Icon ? <Icon size={14} aria-hidden="true" /> : null}
      </span>
      <span
        className="type-title"
        style={{
          color: tone,
          fontSize: compact ? 20 : 26,
          lineHeight: 1.1,
          fontVariantNumeric: "tabular-nums",
          letterSpacing: 0,
        }}
      >
        {value}
      </span>
    </div>
  );
}

export function WorkspaceSurface({
  children,
  padding = "16px",
  className = "grid gap-4",
}: {
  children: ReactNode;
  padding?: CSSProperties["padding"];
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        ...workspaceSurfaceStyle(),
        padding,
      }}
    >
      {children}
    </div>
  );
}
