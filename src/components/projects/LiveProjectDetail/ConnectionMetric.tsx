"use client";

import type { ReactNode } from "react";
import { Check, Copy, ExternalLink, Eye, EyeOff } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export function ConnectionMetric({
  label,
  value,
  icon,
  secret = false,
  revealSecret = false,
  fullWidth = false,
  monospace = false,
  onToggleSecret,
  href,
  onCopy,
  copied = false,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  secret?: boolean;
  revealSecret?: boolean;
  fullWidth?: boolean;
  monospace?: boolean;
  onToggleSecret?: () => void;
  href?: string | null;
  onCopy?: () => void;
  copied?: boolean;
}) {
  const displayedValue =
    secret && !revealSecret
      ? "•".repeat(Math.max(12, value.length || 12))
      : value;

  return (
    <div
      className="grid gap-1.5 rounded-4"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "13px 14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
      >
        {icon}
        {label}
      </span>
      <div className="flex items-center justify-between gap-2">
        {href && !secret ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              overflowWrap: "anywhere",
              textDecoration: "none",
              fontFamily: monospace
                ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                : undefined,
              fontSize: monospace ? 13 : undefined,
              lineHeight: monospace ? 1.6 : undefined,
            }}
          >
            {displayedValue}
          </a>
        ) : (
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              overflowWrap: "anywhere",
              fontFamily:
                !secret && monospace
                  ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                  : undefined,
              fontSize: !secret && monospace ? 13 : undefined,
              lineHeight: !secret && monospace ? 1.6 : undefined,
            }}
          >
            {displayedValue}
          </span>
        )}
        <div className="flex items-center gap-1">
          {href && !secret ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center border-0"
              style={{
                borderRadius: borderRadius.lg,
                background: "transparent",
                color: "var(--dashboard-muted)",
                cursor: "pointer",
                flexShrink: 0,
              }}
              aria-label={`Open ${label}`}
              title={`Open ${label}`}
            >
              <ExternalLink size={16} />
            </a>
          ) : null}
          {onCopy ? (
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex h-8 w-8 items-center justify-center border-0"
              style={{
                borderRadius: borderRadius.lg,
                background: "transparent",
                color: copied
                  ? "var(--dashboard-accent)"
                  : "var(--dashboard-muted)",
                cursor: "pointer",
                flexShrink: 0,
              }}
              aria-label={copied ? "Copied" : `Copy ${label}`}
              title={copied ? "Copied" : `Copy ${label}`}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          ) : null}
          {secret && onToggleSecret ? (
            <button
              type="button"
              onClick={onToggleSecret}
              className="inline-flex h-8 w-8 items-center justify-center border-0"
              style={{
                borderRadius: borderRadius.lg,
                background: "transparent",
                color: "var(--dashboard-muted)",
                cursor: "pointer",
                flexShrink: 0,
              }}
              aria-label={revealSecret ? "Hide password" : "Show password"}
            >
              {revealSecret ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
