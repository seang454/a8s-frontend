"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Globe, Trash2 } from "lucide-react";
import { actionButtonStyle } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DomainEndpointRecord } from "@/components/projects/workspace/ProjectDomains/DomainTypes";

function normalizeWebTarget(value: string) {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue;
  }

  if (
    /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmedValue) ||
    /^[a-z0-9.-]+\.[a-z]{2,}\/.+$/i.test(trimmedValue)
  ) {
    return `https://${trimmedValue}`;
  }

  return null;
}

function Pill({
  children,
  accent = false,
}: {
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center"
      style={{
        minHeight: 24,
        padding: "0 10px",
        borderRadius: 999,
        border: accent
          ? "1px solid color-mix(in srgb, var(--dashboard-accent) 32%, var(--dashboard-border) 68%)"
          : "1px solid var(--dashboard-border)",
        background: accent
          ? "color-mix(in srgb, var(--dashboard-accent) 10%, var(--dashboard-panel) 90%)"
          : "var(--dashboard-panel-soft)",
        color: accent ? "var(--dashboard-accent)" : "var(--dashboard-muted-strong)",
        ...typography.caption,
      }}
    >
      {children}
    </span>
  );
}

function brandIconButtonStyle(copied = false) {
  return {
    ...actionButtonStyle(),
    width: 30,
    height: 30,
    minHeight: 30,
    padding: 0,
    borderRadius: 999,
    transition: "transform 160ms ease, border-color 160ms ease, background-color 160ms ease, color 160ms ease",
    transform: copied ? "translateY(-1px) scale(1.05)" : "translateY(0) scale(1)",
    border: copied
      ? "1px solid color-mix(in srgb, var(--primary) 38%, var(--dashboard-border) 62%)"
      : "1px solid var(--dashboard-border)",
    background: copied
      ? "color-mix(in srgb, var(--primary) 10%, var(--dashboard-panel) 90%)"
      : "var(--dashboard-panel)",
    color: copied ? "var(--primary)" : "var(--dashboard-text)",
  } as const;
}

export function DomainEndpointList({
  domains,
  projectId,
  isDatabaseProject,
  copiedField,
  onCopy,
  onRemoveDomain,
}: {
  domains: DomainEndpointRecord[];
  projectId: string;
  isDatabaseProject: boolean;
  copiedField: string | null;
  onCopy: (value: string, key: string) => void;
  onRemoveDomain?: (domainId: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {domains.map((domain) => {
        const openTarget = normalizeWebTarget(domain.target) || normalizeWebTarget(domain.host);
        const canOpenInBrowser = Boolean(openTarget);
        const canOpenInConsole = isDatabaseProject && domain.source === "database";
        const copyKey = `endpoint:${domain.id}`;

        return (
          <div
            key={domain.id}
            className="flex items-center justify-between gap-3 flex-wrap"
            style={{
              padding: "14px 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <div className="grid gap-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="inline-flex items-center gap-2"
                  style={{ color: "var(--dashboard-text)", ...typography.bodyStrong }}
                >
                  <Globe size={15} />
                  {domain.host}
                </span>
                {domain.primary ? <Pill accent>Primary</Pill> : null}
                {domain.source === "custom" ? <Pill>Custom</Pill> : null}
              </div>
              <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                {domain.target}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto sm:justify-end">
              {canOpenInConsole ? (
                <Link
                  href={`/project/${projectId}/console`}
                  className="inline-flex items-center gap-2 no-underline"
                  style={actionButtonStyle()}
                >
                  <ExternalLink size={14} />
                  Open Console
                </Link>
              ) : null}
              {canOpenInBrowser && openTarget ? (
                <a
                  href={openTarget}
                  target="_blank"
                  rel="noreferrer"
                  className="no-underline"
                  style={brandIconButtonStyle()}
                  aria-label={`Open ${domain.host}`}
                  title={`Open ${domain.host}`}
                >
                  <ExternalLink size={14} />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => onCopy(domain.target, copyKey)}
                style={brandIconButtonStyle(copiedField === copyKey)}
                aria-label={copiedField === copyKey ? "Copied" : `Copy ${domain.host}`}
                title={copiedField === copyKey ? "Copied" : `Copy ${domain.host}`}
              >
                {copiedField === copyKey ? <Check size={14} /> : <Copy size={14} />}
              </button>
              {domain.source === "custom" && onRemoveDomain ? (
                <button
                  type="button"
                  onClick={() => onRemoveDomain(domain.id)}
                  style={actionButtonStyle()}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
