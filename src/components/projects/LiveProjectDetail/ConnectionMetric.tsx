"use client";

import type { ReactNode } from "react";
import { Check, Copy, ExternalLink, Eye, EyeOff } from "lucide-react";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  const displayedValue =
    secret && !revealSecret
      ? "•".repeat(Math.max(12, value.length || 12))
      : value;

  return (
    <div
      className="a8s-glass-subcard rounded-xl grid gap-1.5"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "13px 14px",
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
      >
        {icon}
        {t(label)}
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent text-[var(--app-text-muted)] hover:bg-[var(--glass-tray-bg)] hover:text-[var(--app-text)] transition-colors cursor-pointer shrink-0"
              aria-label={t("Open {0}", [label])}
              title={t("Open {0}", [label])}
            >
              <ExternalLink size={16} />
            </a>
          ) : null}
          {onCopy ? (
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent hover:bg-[var(--glass-tray-bg)] transition-colors cursor-pointer shrink-0"
              style={{
                color: copied
                  ? "var(--dashboard-accent)"
                  : "var(--dashboard-muted)",
              }}
              aria-label={copied ? t("Copied") : t("Copy {0}", [label])}
              title={copied ? t("Copied") : t("Copy {0}", [label])}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          ) : null}
          {secret && onToggleSecret ? (
            <button
              type="button"
              onClick={onToggleSecret}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent text-[var(--app-text-muted)] hover:bg-[var(--glass-tray-bg)] hover:text-[var(--app-text)] transition-colors cursor-pointer shrink-0"
              aria-label={revealSecret ? t("Hide password") : t("Show password")}
            >
              {revealSecret ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
