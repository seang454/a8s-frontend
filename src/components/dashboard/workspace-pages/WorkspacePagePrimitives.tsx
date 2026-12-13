"use client";

import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { borderRadius } from "@/styles/border";

export function workspaceSurfaceStyle(): CSSProperties {
  return {
    borderRadius: 24,
    border: "1px solid var(--glass-card-border)",
    background: "var(--glass-card-bg)",
    boxShadow: "var(--glass-card-shadow)",
    backdropFilter: "blur(14px) saturate(150%)",
    WebkitBackdropFilter: "blur(14px) saturate(150%)",
  };
}

export function workspacePageTitleStyle(): CSSProperties {
  return {
    color: "var(--dashboard-text)",
    fontSize: 22,
    fontWeight: "var(--font-weight-bold)",
    lineHeight: 1.45,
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
  return (
    <div
      className="a8s-glass-card flex flex-wrap items-center justify-between gap-4 rounded-[24px]"
      style={{ marginTop: "20px", padding: "20px 24px" }}
    >
      <div className="grid gap-2 min-w-0" style={{ flex: "1 1 320px" }}>
        <h2 className="type-body-strong m-0" style={workspacePageTitleStyle()}>
          {title}
        </h2>
        <p
          className="type-body m-0"
          style={{
            color: "var(--dashboard-muted)",
            maxWidth: 760,
          }}
        >
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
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
  return (
    <div
      className="grid gap-2"
      style={{
        ...workspaceSurfaceStyle(),
        padding: compact ? "12px 14px" : "16px 18px",
      }}
    >
      {Icon ? (
        <span
          className="inline-flex items-center justify-center a8s-glass-elevated"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            color: tone,
          }}
        >
          <Icon size={compact ? 14 : 16} />
        </span>
      ) : null}
      <span
        className="type-caption uppercase"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <span
        className="type-title"
        style={{
          color: tone,
          fontSize: compact ? 22 : 34,
          lineHeight: 1,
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
