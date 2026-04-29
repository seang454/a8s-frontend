"use client";

import type { ReactNode } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

function normalizeWebTarget(value: string | null | undefined) {
  const normalized = (value || "").trim();
  if (!normalized) {
    return null;
  }

  if (/^https?:\/\//i.test(normalized)) {
    return normalized;
  }

  return `https://${normalized}`;
}

export function ProjectLinkMetric({
  label,
  value,
  icon,
  fullWidth = false,
  monospace = false,
  onCopy,
  copied = false,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  monospace?: boolean;
  onCopy?: () => void;
  copied?: boolean;
}) {
  const href = normalizeWebTarget(value);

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
        {href ? (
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
            {value}
          </a>
        ) : (
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              overflowWrap: "anywhere",
              fontFamily: monospace
                ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                : undefined,
              fontSize: monospace ? 13 : undefined,
              lineHeight: monospace ? 1.6 : undefined,
            }}
          >
            {value}
          </span>
        )}
        <div className="flex items-center gap-1">
          {href ? (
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
        </div>
      </div>
    </div>
  );
}

export { normalizeWebTarget };
