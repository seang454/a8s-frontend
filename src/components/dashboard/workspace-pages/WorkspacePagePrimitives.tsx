"use client";

import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { borderRadius } from "@/styles/border";

export function workspaceSurfaceStyle(): CSSProperties {
  return {
    borderRadius: borderRadius.xl,
    border: "1px solid color-mix(in srgb, var(--dashboard-border), transparent 20%)",
    background: "color-mix(in srgb, var(--dashboard-panel) 70%, transparent)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    boxShadow:
      "0 12px 40px color-mix(in srgb, var(--dashboard-shadow) 20%, transparent)",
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
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="grid gap-2" style={{ marginTop: "20px" }}>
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
          className="inline-flex items-center justify-center"
          style={{
            width: 34,
            height: 34,
            borderRadius: borderRadius.lg,
            background: "var(--dashboard-panel)",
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
