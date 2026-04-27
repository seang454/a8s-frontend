"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FolderKanban,
  Rocket,
  Server,
} from "lucide-react";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import {
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export const sectionLabels = {
  deployments: "Deployments",
  logs: "Logs",
  analytics: "Analytics",
  domains: "Domains",
  settings: "Settings",
} as const;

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
  return (
    <div
      className="grid gap-1.5"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <span
        className="type-caption uppercase"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <div className="flex items-start justify-between gap-3">
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-text)",
            overflowWrap: "anywhere",
            fontFamily: monospace
              ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
              : undefined,
          }}
        >
          {value}
        </span>
        {action ? <span style={{ flexShrink: 0 }}>{action}</span> : null}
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
  return (
    <div
      className="grid gap-1.5"
      style={{
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <span
        className="type-caption uppercase"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <strong
        style={{
          color: "var(--dashboard-text)",
          fontSize: 20,
          lineHeight: 1.15,
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </strong>
      {description ? (
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
          {description}
        </span>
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
  return (
    <span
      className="inline-flex items-center justify-center"
      style={{
        minHeight: 26,
        padding: "0 10px",
        borderRadius: borderRadius.md,
        border: `1px solid ${tone.border}`,
        background: tone.background,
        color: tone.text,
        fontSize: 12,
      }}
    >
      {label}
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
  return (
    <WorkspaceSurface className="grid place-items-center text-center" padding="24px">
      <div className="grid gap-2">
        <strong style={{ color: "var(--dashboard-text)" }}>{title}</strong>
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
          {body}
        </span>
      </div>
    </WorkspaceSurface>
  );
}

export function WorkspaceLoadingState() {
  return (
    <div
      className="inline-flex items-center gap-2"
      style={{ color: "var(--dashboard-muted)" }}
    >
      <Server size={16} className="animate-pulse" />
      Loading project details...
    </div>
  );
}

export function WorkspaceErrorState({ message }: { message: string }) {
  return (
    <div
      className="rounded-xl border border-(--dashboard-border)"
      style={{
        padding: "18px",
        background:
          "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
        color: "var(--dashboard-text)",
      }}
    >
      <strong style={{ display: "block", marginBottom: 6 }}>
        Could not load project
      </strong>
      <span style={{ color: "var(--dashboard-muted)" }}>{message}</span>
    </div>
  );
}

export function WorkspaceNotFoundState() {
  return (
    <WorkspaceSurface className="grid gap-3" padding="20px">
      <strong style={{ color: "var(--dashboard-text)" }}>Project not found</strong>
      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
        This project route does not match a current database, monolith, or microservice workspace item.
      </span>
    </WorkspaceSurface>
  );
}

export function WorkspacePageHeader({
  projectId,
  projectName,
  sectionLabel,
}: {
  projectId: string;
  projectName: string;
  sectionLabel: string;
}) {
  return (
    <ProjectDetailHeader
      projectId={projectId}
      projectName={projectName}
      showActionButton={false}
      showBreadcrumbChevron={false}
      sectionLabel={sectionLabel}
    />
  );
}

export function WorkspaceQuickLinks({ projectId }: { projectId: string }) {
  const links = [
    {
      href: `/project/${projectId}`,
      label: "Overview",
      icon: FolderKanban,
    },
    {
      href: `/project/${projectId}/deployments`,
      label: "Deployments",
      icon: Rocket,
    },
    {
      href: `/project/${projectId}/console`,
      label: "Console",
      icon: ExternalLink,
    },
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className="inline-flex min-h-9 items-center gap-2 no-underline"
            style={{
              padding: "0 11px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
              color: "var(--dashboard-text)",
              ...typography.caption,
            }}
          >
            <Icon size={14} />
            {link.label}
          </Link>
        );
      })}
    </div>
  );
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
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <div className="grid gap-1">
        <span
          className="type-body-strong"
          style={{ color: "var(--dashboard-text)", fontSize: 16 }}
        >
          {title}
        </span>
        <span
          className="type-body-sm"
          style={{ color: "var(--dashboard-muted)" }}
        >
          {description}
        </span>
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
    padding: "0 12px",
    borderRadius: borderRadius.lg,
    border:
      emphasis === "accent"
        ? "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
        : "1px solid var(--dashboard-border)",
    background:
      emphasis === "accent"
        ? "var(--dashboard-accent)"
        : "var(--dashboard-panel)",
    color:
      emphasis === "accent"
        ? "var(--dashboard-on-accent, #08111f)"
        : "var(--dashboard-text)",
    cursor: "pointer",
    ...typography.bodySm,
  };
}
